"""Background jobs run by the scheduled tasks (and available from the command line)."""
import logging
from datetime import datetime

from campus import seat_text
from config import APP_NAME, DB_PATH, has_credentials, load_env, load_meta, save_meta
from deadlines import classify, is_open_pending, sort_key
from lms_scraper import LoginError, run_sync
from notifier import alert_results_posted
from tracker import save_results
from notifier import (alert_assignments, alert_assignment_files, alert_announcements, alert_attendance, alert_exam_today,
                      alert_exams_scheduled, alert_exams_soon, alert_lectures, send_toast, speak_voice)
from tracker import (compare_announcements, compare_assignments, compare_attendance, compare_lectures, exams_within,
                     load_attendance, load_exams, load_stored_assignments, mark_reminder, reminder_sent, save_exams,
                     save_timetable)

log = logging.getLogger("bahria.jobs")


def collectors_for(env: dict) -> tuple:
    out = ["assignments"]
    if env.get("TRACK_ATTENDANCE", True):
        out.append("attendance")
    if env.get("TRACK_EXAMS", True):
        out.append("exams")
    if env.get("TRACK_RESULTS", True):
        out.append("results")
    if env.get("TRACK_ANNOUNCEMENTS", True):
        out.append("announcements")
    if env.get("TRACK_LECTURES", True):
        out.append("lectures")
    if env.get("TRACK_TIMETABLE", True):
        out.append("timetable")
    return tuple(out)


def process_sync(result: dict, env: dict, notify: bool = True) -> dict:
    """Merges a run_sync result into the local stores and sends the alerts. Shared by the scheduled check and
    the window's Sync button. Returns a summary dict."""
    pending, extended, new_items = compare_assignments(result.get("assignments", []))
    summary = {"assignments": len(result.get("assignments", [])), "pending": len(pending), "new": len(new_items),
               "extended": len(extended)}
    log.info("Sync complete: %d assignments, %d pending, %d extended, %d new.",
             summary["assignments"], len(pending), len(extended), len(new_items))
    for p in sorted(pending, key=sort_key):
        log.info("  pending  %-40s %-30s %s", p["title"][:40], p["course"][:30], classify(p)["label"])
    for e in extended:
        log.info("  extended %-40s now %s (was %s)", e["title"][:40], e["due_date"],
                 e.get("previous_due_date") or e.get("original_due_date"))
    # Between semesters the portal lists no courses at all: say so once, then stay quiet until registration.
    no_courses = "assignments" in result and result.get("courses") == []
    summary["courses"] = len(result.get("courses") or [])
    if no_courses:
        log.info("The portal lists no courses (%s); nothing to track until registration.",
                 result.get("semester") or "no semester shown")
        if notify and not reminder_sent("empty-semester"):
            send_toast(f"{APP_NAME}: No courses yet",
                       "The portal lists no courses for this semester. Checks continue in the background; "
                       "alerts resume once registration goes through.")
            mark_reminder("empty-semester")
    elif notify:
        alert_assignments(pending, extended)
    posted = [(a, a["newly_posted"]) for a in result.get("assignments", []) if a.get("newly_posted")]
    summary["posted"] = len(posted)
    for a, kinds in posted:
        log.info("  teacher   %-40s %s", a["title"][:40], ", ".join(kinds))
    if notify and not no_courses:
        alert_assignment_files(posted)

    minimum = int(env.get("ATTENDANCE_MIN", 75))
    if "attendance" in result:
        changes = compare_attendance(result["attendance"], minimum)
        summary["attendance"] = len(result["attendance"])
        summary["below"] = len(changes["below"])
        for c in changes["new_absences"]:
            log.info("  absence  %-8s %-32s +%g h, now %.0f%%", c["code"], c["title"][:32], c["new_absent_hours"], c["percent"])
        for c in changes["below"]:
            log.info("  under %d%% %-8s %-32s %.0f%% (need %g h present)", minimum, c["code"], c["title"][:32], c["percent"], c["need"])
        if notify:
            alert_attendance(changes, minimum)

    if "exams" in result:
        newly = save_exams(result["exams"])
        soon = exams_within(int(env.get("EXAM_REMIND_DAYS", 1)), result["exams"])
        summary["exams"] = sum(1 for e in result["exams"] if e.get("scheduled"))
        for e in soon:
            log.info("  exam     %-40s %s %s", e["title"][:40], e["when"].strftime("%d %b %I:%M %p"), seat_text(e))
        if notify:
            alert_exams_scheduled(newly)
            alert_exams_soon([e for e in soon if not reminder_sent(f"exam-soon:{e['id']}:{e['date']}")])
            for e in soon:
                mark_reminder(f"exam-soon:{e['id']}:{e['date']}")

    if "results" in result:
        posted = save_results(result["results"])
        summary["results"] = len(result["results"].get("semesters", []))
        for sem in posted:
            log.info("  result   %-16s GPA %s, CGPA %s", sem["name"], sem.get("gpa"), sem.get("cgpa"))
        if notify:
            alert_results_posted(posted)
    if "announcements" in result:
        new_ann = compare_announcements(result["announcements"], result.get("semester"))
        summary["announcements"] = len(result["announcements"])
        summary["new_announcements"] = len(new_ann)
        for a in new_ann:
            log.info("  announce %-30s %s", a["course"][:30], a["text"][:80])
        if notify:
            alert_announcements(new_ann)
    if "lectures" in result:
        new_lec = compare_lectures(result["lectures"])
        summary["lectures"] = len(result["lectures"])
        summary["new_lectures"] = len(new_lec)
        for x in new_lec:
            log.info("  lecture  %-30s week %s: %s", x["course"][:30], x["week"], x["title"][:60])
        if notify:
            alert_lectures(new_lec)
    if "timetable" in result:
        save_timetable(result["timetable"])
        summary["timetable"] = len(result["timetable"].get("sessions", []))
    if env.get("CALENDAR_ENABLED"):
        try:
            from calendar_export import sync_calendar
            from channels import send_email
            cal = sync_calendar(load_stored_assignments().values(), load_exams(), env,
                                send=lambda subject, body, ics: send_email(subject, body, env, ics=ics),
                                sent_before=reminder_sent, mark_sent=mark_reminder)
            summary["calendar"] = cal["events"]
        except Exception as e:
            log.warning("Calendar update failed: %s", str(e)[:200])
    for key, err in (result.get("errors") or {}).items():
        log.warning("  %s could not be read this time: %s", key, err)
    return summary


def _note_failure(kind: str, message: str) -> int:
    """Counts failed checks in a row in meta.json (a successful sync rewrites that file, which resets the count)
    and returns the length of the streak. The Dashboard's "Last sync" line shows it."""
    meta = load_meta()
    streak = int(meta.get("fail_streak") or 0) + 1
    meta.update({"fail_streak": streak, "last_failure": datetime.now().isoformat(timespec="seconds"),
                 "last_failure_kind": kind, "last_failure_msg": message[:300]})
    save_meta(meta)
    return streak


def run_check(quiet: bool = False, headless: bool = None) -> int:
    """Full sync followed by notifications. Returns a process exit code.

    Failures are counted, not announced one by one: a rejected sign-in is said once per streak (it needs the
    user), and anything else (portal down, no internet) is said after three in a row and every third after that,
    so a bad night does not become a toast per check."""
    env = load_env()
    if not has_credentials(env):
        log.error("No credentials saved. Open %s and sign in first.", APP_NAME)
        return 2
    if headless is None:
        headless = env.get("HEADLESS", True)
    log.info("=== Sync started %s ===", datetime.now().strftime("%Y-%m-%d %H:%M"))
    try:
        result = run_sync(headless=headless, collect=collectors_for(env), previous_attendance=load_attendance())
    except LoginError as e:
        log.error("%s", e)
        if _note_failure("login", str(e)) == 1:
            send_toast(f"{APP_NAME}: Sign-in failed", f"{e}\nOpen the app to update your credentials.", view="settings")
        return 3
    except Exception as e:
        log.error("Sync failed: %s", e)
        streak = _note_failure("sync", str(e))
        if streak % 3 == 0:
            send_toast(f"{APP_NAME}: Checks are failing",
                       f"{streak} checks in a row could not read the portal. Last error: {str(e)[:120]}\n"
                       "The activity log in the app (Settings → Your data) has the reason.")
        return 1
    process_sync(result, env, notify=not quiet)
    if env.get("CLOUD_ENABLED") and not quiet:
        try:
            import cloud
            cloud.warn_if_failing(env)
        except Exception as e:
            log.debug("cloud check status: %s", e)
    return 0


def find_due_today_pending(assignments: dict) -> list:
    import reminders
    now = datetime.now()
    return [item for item in assignments.values()
            if is_open_pending(item) and classify(item, now)["key"] == "today" and not reminders.is_muted(item, now)]


def lead_reminders(env: dict, assignments: dict, now: datetime = None) -> list:
    """Reminders owed now: for each open, unsubmitted assignment, the smallest configured lead time (hours) it has reached
    and has not been reminded about. A reminder for a smaller lead also settles the larger ones, so a PC that was off
    through the 24 h mark does not announce "24 hours" when only 2 are left. Returns [(item, lead, hours_left, keys)]."""
    import reminders
    from config import remind_leads
    from deadlines import deadline_of
    now = now or datetime.now()
    leads = remind_leads(env.get("REMIND_LEADS"))
    owed = []
    for item in assignments.values():
        if not is_open_pending(item) or reminders.is_muted(item, now):
            continue
        due = deadline_of(item)
        if due is None or due <= now:
            continue
        left = (due - now).total_seconds() / 3600
        reached = [lead for lead in leads if left <= lead]
        if not reached:
            continue
        lead = min(reached)
        stem = f"lead:{item.get('id')}:{due.isoformat(timespec='minutes')}"     # a moved deadline starts a fresh set of reminders
        if reminder_sent(f"{stem}:{lead}"):
            continue
        owed.append((item, lead, left, [f"{stem}:{n}" for n in reached]))
    return owed


def _lead_phrase(hours_left: float) -> str:
    if hours_left < 1:
        return f"{max(1, round(hours_left * 60))} minutes"
    h = round(hours_left)
    return f"{h} hour{'s' if h != 1 else ''}"


def run_lead_reminders(env: dict) -> int:
    """Toast, voice, phone and email for each assignment that has reached a lead time. Returns how many were sent."""
    from notifier import _notify
    sent = 0
    for item, _lead, left, keys in lead_reminders(env, load_stored_assignments()):
        phrase = _lead_phrase(left)
        title = f"{item['title'][:40]} is due in {phrase}"
        body = f"{item['course']}\n{item.get('due_date', '')}"
        log.info("Lead reminder: %s (%s left)", item["title"], phrase)
        quiet = not 7 <= datetime.now().hour < 23                       # a reminder may pop up at night, but never speaks
        voice = f"Reminder: {item['title']} for {item['course']} is due in {phrase}." if env.get("ENABLE_VOICE", True) and not quiet else ""
        from toast_actions import actions_for
        _notify(title, body, voice=voice, actions=actions_for(item), urgent=left <= 3, view="assignments")
        for k in keys:
            mark_reminder(k)
        sent += 1
    return sent


def run_snooze_wakeups(env: dict) -> int:
    """A snoozed reminder whose time is up: remind once more, if the assignment is still open and unsubmitted."""
    import reminders
    from notifier import _notify
    from toast_actions import actions_for
    stored = load_stored_assignments()
    sent = 0
    for item_id in reminders.due_snoozes():
        item = stored.get(item_id)
        if not item or not is_open_pending(item):
            continue
        log.info("Snooze over: %s", item.get("title"))
        _notify(f"Reminder: {item['title'][:40]}", f"{item['course']}\n{item.get('due_date', '')}",
                actions=actions_for(item), urgent=True, view="assignments")
        sent += 1
    return sent


def run_weekly_summary(env: dict, now: datetime = None) -> bool:
    """Sunday evening: what is due next week, exams, and attendance to watch. Once a week."""
    import reminders
    from notifier import _notify
    from tracker import load_attendance, load_exams
    now = now or datetime.now()
    if not env.get("WEEKLY_SUMMARY", True) or not reminders.weekly_due(now):
        return False
    mark_reminder(reminders.weekly_key(now))
    exams = exams_within(8, load_exams(), now)
    summary = reminders.weekly_summary(load_stored_assignments(), load_attendance(), exams, int(env.get("ATTENDANCE_MIN", 75)), now)
    if not summary:
        return False
    log.info("Weekly summary: %s", summary[0])
    _notify(summary[0], summary[1])
    return True


def run_digest(env: dict, now: datetime = None) -> bool:
    """One message to phone and email with everything that waited since the last one. Goes out with the first hourly check
    from 07:00; if the digest was switched off with items waiting, they are sent at once."""
    import reminders
    from channels import send_all
    now = now or datetime.now()
    on = env.get("DIGEST_ENABLED")
    if on and now.hour < reminders.DIGEST_HOUR:
        return False
    key = f"digest:{now:%Y-%m-%d}"
    if on and reminder_sent(key):
        return False
    items = reminders.take_digest()
    if not items:
        return False
    title, body = reminders.digest_text(items)
    log.info("Digest: %s", title)
    send_all(title, body)
    if on:
        mark_reminder(key)
    return True


def run_reminder(test: bool = False) -> int:
    """Hourly job: voice + toast while an unsubmitted assignment is due today, plus a once-a-day
    morning reminder on exam days."""
    env = load_env()
    import reminders
    if not test:
        try:
            import cloud
            cloud.push_mutes(env)                 # catches up if the snooze was made while offline
        except Exception as e:
            log.debug("mutes not sent: %s", e)
    if not test and reminders.dnd_until():
        log.info("Hourly check skipped: do not disturb is on.")
        return 0
    if test:
        log.info("Hourly reminder TEST run.")
        due_items = [{"title": "Sample Assignment", "course": "Sample Course",
                      "due_date": f"{datetime.now().strftime('%d %B %Y')} - 11:59 pm"}]
    else:
        due_items = find_due_today_pending(load_stored_assignments())
        if env.get("TRACK_EXAMS", True):
            _exam_day_reminders()
        run_lead_reminders(env)
        run_snooze_wakeups(env)
        run_weekly_summary(env)
        run_digest(env)

    if not due_items:
        log.info("Hourly check: nothing due today.")
        return 0

    count = len(due_items)
    first = due_items[0]
    if count == 1:
        voice = f"Reminder: {first['title']} for {first['course']} is due today. Don't forget to submit it."
        title = f"{APP_NAME}: Assignment due today!"
        body = f"{first['title']} ({first['course']})\n{first.get('due_date', '')}"
    else:
        voice = f"Reminder: you have {count} assignments due today on Bahria LMS."
        title = f"{APP_NAME}: {count} assignments due today!"
        body = "\n".join(f"- {i['title']} ({i['course']})" for i in due_items[:3])

    every = max(1, min(int(env.get("REMIND_EVERY_HOURS", 1) or 1), 12))
    if not test and every > 1 and datetime.now().hour % every:
        log.info("Hourly reminder held back: reminders every %d hours.", every)
        return 0
    log.info("Hourly reminder fired for %d assignment(s): %s", count, ", ".join(i["title"] for i in due_items))
    if env.get("ENABLE_WINDOWS_TOAST", True):
        send_toast(title, body)
    if env.get("ENABLE_VOICE", True):
        speak_voice(voice)
    return 0


def _exam_day_reminders() -> None:
    """From 6 am on an exam day, one reminder per paper (the hourly task runs every hour; this fires once)."""
    now = datetime.now()
    if now.hour < 6:
        return
    for e in exams_within(0, now=now):
        if e["when"] < now:
            continue
        key = f"exam-day:{e['id']}:{e['date']}"
        if reminder_sent(key):
            continue
        log.info("Exam-day reminder: %s at %s", e["title"], e["when"].strftime("%I:%M %p"))
        alert_exam_today(e)
        mark_reminder(key)


def test_alert() -> int:
    send_toast(APP_NAME, "Test alert: notifications are working.")
    speak_voice("Bahria LMS Monitor alerts are working.", force=True)
    return 0


def print_status() -> int:
    stored = load_stored_assignments()
    if not stored:
        print("No assignments stored yet. Run a sync first.")
        return 0
    print(f"\nTracking {len(stored)} assignments ({DB_PATH}):\n")
    print(f"{'Course':<34} | {'Title':<38} | {'Due':<26} | Status")
    print("-" * 118)
    for item in sorted(stored.values(), key=sort_key):
        info = classify(item)
        status = "Submitted" if item.get("is_submitted") else info["label"]
        print(f"{item.get('course', '')[:32]:<34} | {item.get('title', '')[:36]:<38} | "
              f"{item.get('due_date', '')[:24]:<26} | {status}")
    att = load_attendance()
    if att:
        print(f"\nAttendance ({len(att)} courses):\n")
        for c in sorted(att.values(), key=lambda c: c.get("percent", 0)):
            flag = "" if c.get("ok", True) else "  <- under minimum"
            print(f"{c.get('code', ''):<9} {c.get('title', '')[:40]:<42} {c.get('percent', 0):5.1f}%  "
                  f"({c.get('present', 0):g}/{c.get('total', 0):g} h){flag}")
    upcoming = exams_within(60)
    if upcoming:
        print("\nUpcoming exams:\n")
        for e in upcoming:
            print(f"{e['when'].strftime('%a %d %b %I:%M %p'):<22} {e['title'][:40]:<42} {seat_text(e)}")
    print()
    return 0
