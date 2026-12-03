"""Takes the website's five Cloud checks screenshots from the real interface on FICTIONAL data, in a hidden browser.

    python tools/capture_cloud.py <output folder>

GitHub is never contacted: the browser answers the cloud requests itself. Needs `npm run build` in ui/ first.
"""
import functools
import http.server
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import tools.seed_demo_data as seed  # noqa: E402

QUIET = getattr(subprocess, "CREATE_NO_WINDOW", 0)
URL = "http://127.0.0.1:5173/#/settings/background"
CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,POST,OPTIONS"}


# the phone sharing section is for an app that is not public, and the "installed app" note only appears on a source run
TIDY = """() => {
  const walk = [...document.querySelectorAll('*')].filter(e => !e.children.length);
  for (const e of walk) {
    if (e.textContent.trim() === 'Share with my phone') { let n = e; while (n.parentElement && !n.parentElement.textContent.includes('Cloud checks (PC off)')) n = n.parentElement; n.style.display = 'none'; }
    if (e.textContent.includes('belong to the installed app')) e.textContent = 'A check each evening and after you sign in';
  }
}"""


def answer(route, data):
    if route.request.method == "OPTIONS":
        return route.fulfill(status=204, headers=CORS)
    return route.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps(data))


def open_page(browser, theme: str, enabled: bool, poll: str):
    ctx = browser.new_context(viewport={"width": 1280, "height": 840}, color_scheme=theme)
    ctx.add_init_script(f"localStorage.setItem('am-theme','{theme}');localStorage.setItem('am-palette','ember');localStorage.setItem('am-motion','off');")

    def settings(route):
        if route.request.method != "GET":
            return route.continue_()
        view = route.fetch().json()
        view["cloud"] = {"available": True, "enabled": enabled, "login": "alexmorgan", "repo": "alexmorgan/assignment-monitor-cloud"}
        return answer(route, view)

    when = (datetime.now() - timedelta(hours=2)).isoformat(timespec="seconds")
    ctx.route("**/api/settings", settings)
    ctx.route("**/api/cloud/status", lambda r: answer(r, {"enabled": enabled, "last": {"when": when, "status": "completed", "conclusion": "success", "url": ""}}))
    ctx.route("**/api/cloud/start", lambda r: answer(r, {"user_code": "6554-0301", "verification_uri": "https://github.com/login/device", "interval": 1, "expires_in": 900}))
    ctx.route("**/api/cloud/poll", lambda r: answer(r, {"status": poll, "interval": 60}))
    ctx.route("**/api/cloud/setup", lambda r: answer(r, {"job": "demo"}))
    ctx.route("**/api/jobs/demo", lambda r: answer(r, {"id": "demo", "kind": "cloud", "status": "done", "step": "", "result": {
        "ok": True, "message": "GitHub (alexmorgan) now checks the portal for you at 07:43 and 18:37, PC on or off."}}))
    page = ctx.new_page()
    page.goto(URL)
    page.get_by_text("Cloud checks (PC off)").first.wait_for(timeout=20000)
    return ctx, page


def main(out: Path):
    from playwright.sync_api import sync_playwright
    out.mkdir(parents=True, exist_ok=True)
    home = Path(tempfile.mkdtemp(prefix="am-shots-"))
    seed.seed(home)
    env = dict(os.environ, ASSIGNMENT_MONITOR_HOME=str(home))
    engine = subprocess.Popen([sys.executable, str(ROOT / "engine.py"), "--dev"], cwd=ROOT, env=env,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=QUIET)
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT / "ui" / "dist"))
    handler.log_message = lambda *a, **k: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 5173), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        for _ in range(60):
            try:
                urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8765/api/state", headers={"Authorization": "Bearer dev"}), timeout=2)  # nosec B310 - a fixed loopback address
                break
            except Exception:
                time.sleep(0.5)
        with sync_playwright() as p:
            browser = p.chromium.launch(channel="chrome", headless=True)
            for theme in ("light", "dark"):
                def shot(target, name):
                    target.wait_for_timeout(700) if hasattr(target, "wait_for_timeout") else time.sleep(0.7)
                    target.screenshot(path=str(out / f"shot-{name}-{theme}.png"))
                    print("wrote", name, theme)

                for name, enabled in (("cloud-off", False), ("cloud-on", True)):
                    ctx, page = open_page(browser, theme, enabled, "pending")
                    page.get_by_text("Cloud checks (PC off)").first.evaluate("e => e.scrollIntoView({block: 'center'})")
                    page.evaluate(TIDY)
                    shot(page, name)
                    ctx.close()
                for name, poll in (("cloud-consent", None), ("cloud-code", "pending"), ("cloud-done", "ready")):
                    ctx, page = open_page(browser, theme, False, poll or "pending")
                    page.get_by_text("Cloud checks (PC off)").first.locator("xpath=ancestor::*[.//button[normalize-space()='Set up']][1]").get_by_role("button", name="Set up").first.click()
                    dialog = page.get_by_role("dialog")
                    dialog.wait_for()
                    if poll:
                        dialog.get_by_role("button", name="Continue with GitHub").click()
                        dialog.get_by_text("6554-0301" if poll == "pending" else "Cloud checks are on").first.wait_for(timeout=15000)
                    time.sleep(0.7)
                    dialog.screenshot(path=str(out / f"shot-{name}-{theme}.png"))
                    print("wrote", name, theme, dialog.bounding_box())
                    ctx.close()
            browser.close()
    finally:
        srv.shutdown()
        if os.name == "nt":   # the whole tree: the launcher spawns the real engine
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(engine.pid)], capture_output=True, creationflags=QUIET)
        else:
            engine.terminate()


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(Path(sys.argv[1]))
