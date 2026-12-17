"""The setup check: one list of "is everything in place for the app to look after you?" Each line is
{id, label, status: ok | warn | bad | off, detail}. Nothing here changes anything."""

from __future__ import annotations

import re
import shutil
import socket
from datetime import datetime, timedelta

import automation
import config

TASKS = [
    (automation.TASK_DAILY, "Evening check"),
    (automation.TASK_LOGON, "Check after sign-in"),
    (automation.TASK_HOURLY, "Hourly reminder"),
]


def parse_task(text: str) -> dict:
    """Fields of `schtasks /Query /FO LIST /V` output (English Windows): status, last run, last result, next run."""

    def field(name):
        m = re.search(rf"^{name}:\s*(.*)$", text or "", re.M | re.I)
        return m.group(1).strip() if m else ""

    return {
        "status": field("Status"),
        "last_run": field("Last Run Time"),
        "last_result": field("Last Result"),
        "next_run": field("Next Run Time"),
    }


def _task_line(name: str, label: str) -> dict:
    try:
        r = automation._run(["schtasks", "/Query", "/TN", name, "/FO", "LIST", "/V"], timeout=20)
    except Exception:
        return {"id": name, "label": label, "status": "warn", "detail": "Could not ask Windows about it."}
    if r.returncode != 0:
        return {"id": name, "label": label, "status": "bad", "detail": "Not set up. Turn on automatic checks in Settings."}
    t = parse_task(r.stdout)
    if t["status"].lower() == "disabled":
        return {"id": name, "label": label, "status": "bad", "detail": "Switched off in Windows Task Scheduler."}
    result = t["last_result"]
    ran = t["last_run"] and not t["last_run"].startswith("N/A") and not t["last_run"].startswith("11/30/1999")
    if ran and result not in ("0", ""):
        return {"id": name, "label": label, "status": "warn", "detail": f"Last run {t['last_run']} ended with code {result}."}
    when = f"Last ran {t['last_run']}" if ran else "Has not run yet"
    nxt = f". Next: {t['next_run']}" if t["next_run"] and not t["next_run"].startswith("N/A") else ""
    return {"id": name, "label": label, "status": "ok", "detail": when + nxt}


def _portal_line(timeout: float = 4.0) -> dict:
    host = config.CMS_BASE_URL.split("//", 1)[-1]
    try:
        socket.create_connection((host, 443), timeout=timeout).close()
        return {"id": "portal", "label": "Bahria portal", "status": "ok", "detail": f"{host} answers."}
    except OSError:
        return {
            "id": "portal",
            "label": "Bahria portal",
            "status": "warn",
            "detail": f"{host} did not answer. Check your internet connection or try again later.",
        }


def _log_problem(now: datetime) -> dict:
    try:
        lines = config.LOG_PATH.read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        return {"id": "log", "label": "Recent problems", "status": "ok", "detail": "Nothing recorded yet."}
    cutoff = now - timedelta(days=3)
    bad = []
    for line in lines:
        m = re.match(r"(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)\s+(WARNING|ERROR|CRITICAL)\s+(.*)", line)
        if m and datetime.fromisoformat(m.group(1)) >= cutoff:
            bad.append((m.group(1), m.group(3)[:140]))
    if not bad:
        return {"id": "log", "label": "Recent problems", "status": "ok", "detail": "No warnings or errors in the last 3 days."}
    when, text = bad[-1]
    return {
        "id": "log",
        "label": "Recent problems",
        "status": "warn",
        "detail": f"{len(bad)} in the last 3 days. Latest ({when[5:16]}): {text}",
    }


def build(now: datetime = None, check_portal: bool = True) -> dict:
    now = now or datetime.now()
    env = config.load_env()
    meta = config.load_meta()
    checks = []
    if config.FROZEN or automation.installed_owner():
        checks += [_task_line(n, label) for n, label in TASKS]
    else:
        checks.append(
            {"id": "tasks", "label": "Automatic checks", "status": "off", "detail": "Running from source, not the installed app."}
        )
    have_login = bool(env.get("ENROLLMENT") and env.get("PASSWORD"))
    checks.append(
        {
            "id": "login",
            "label": "Portal sign-in",
            "status": "ok" if have_login else "bad",
            "detail": "Saved on this PC." if have_login else "Not saved yet. Add it under Profile.",
        }
    )
    last = meta.get("last_sync")
    if last:
        try:
            hours = (now - datetime.fromisoformat(last)).total_seconds() / 3600
            stale = hours > 36
            checks.append(
                {
                    "id": "sync",
                    "label": "Last check",
                    "status": "warn" if stale else "ok",
                    "detail": f"{last[:16].replace('T', ' ')} ({'under an hour ago' if hours < 1 else f'{int(hours)} h ago'})"
                    + (". Longer than a day and a half: check that the PC is on at 7 PM or after sign-in." if stale else ""),
                }
            )
        except ValueError:
            pass
    else:
        checks.append({"id": "sync", "label": "Last check", "status": "warn", "detail": "No check has finished yet."})
    if check_portal:
        checks.append(_portal_line())
    checks.append(_log_problem(now))
    if env.get("CLOUD_ENABLED"):
        ok = bool(env.get("CLOUD_REPO") and env.get("GITHUB_TOKEN"))
        expired = False
        if ok and check_portal:
            import cloud
            expired = cloud.sign_in_valid(env) is False
        if expired:
            checks.append(
                {
                    "id": "cloud",
                    "label": "Cloud checks",
                    "status": "warn",
                    "detail": f"Still running in {env.get('CLOUD_REPO')}, but GitHub no longer accepts this PC's sign-in, so snoozes and "
                    "updates cannot reach it. Settings > Background and cloud > set up again.",
                }
            )
        else:
            checks.append(
                {
                    "id": "cloud",
                    "label": "Cloud checks",
                    "status": "ok" if ok else "bad",
                    "detail": f"On, in {env.get('CLOUD_REPO')}."
                    if ok
                    else "On, but the GitHub sign-in is missing. Set up again in Background and cloud.",
                }
            )
    else:
        checks.append({"id": "cloud", "label": "Cloud checks", "status": "off", "detail": "Off. Alerts come from this PC only."})
    try:
        free = shutil.disk_usage(config.lectures_dir().anchor or str(config.DATA_DIR)).free / 2**30
        checks.append(
            {
                "id": "disk",
                "label": "Disk space for downloads",
                "status": "warn" if free < 2 else "ok",
                "detail": f"{free:.1f} GB free.",
            }
        )
    except OSError:
        pass
    dnd = None
    try:
        import reminders

        dnd = reminders.dnd_until(now)
    except Exception:
        pass
    if dnd:
        checks.append(
            {
                "id": "dnd",
                "label": "Do not disturb",
                "status": "warn",
                "detail": f"On until {dnd:%I:%M %p}. No alerts come from this PC until then.".replace(" 0", " "),
            }
        )
    worst = "bad" if any(c["status"] == "bad" for c in checks) else "warn" if any(c["status"] == "warn" for c in checks) else "ok"
    return {"overall": worst, "checks": checks, "at": now.isoformat(timespec="seconds")}
