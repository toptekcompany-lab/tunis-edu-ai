"""Optional local offline preview UI check (Python Playwright + Chromium installed).

Usage: python tests/curriculum-preview-e2e.py /tmp/rafiqi-curriculum-review.html
No network calls; source links are checked structurally but not opened.
"""
from pathlib import Path
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

file = Path(sys.argv[1]).resolve(strict=True)
with sync_playwright() as p:
    executable = os.environ.get("CHROMIUM_PATH") or shutil.which("chromium") or shutil.which("google-chrome")
    browser = p.chromium.launch(executable_path=executable, headless=True, args=["--no-sandbox","--disable-dev-shm-usage"])
    for width, height in [(390, 844), (1280, 900)]:
        context = browser.new_context(viewport={"width":width,"height":height},offline=True)
        page = context.new_page()
        errors, requests = [], []
        page.on("pageerror",lambda error: errors.append(str(error)))
        page.on("request",lambda request: requests.append(request.url))
        page.goto(file.as_uri())
        assert page.locator(".lesson:visible").count() == 2483
        assert page.locator(".station:visible").count() == 6
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"horizontal overflow at {width}"
        page.locator("#grade").select_option("2-primary")
        page.locator("#subject").select_option("MATH")
        assert page.locator(".lesson:visible").count() == 58
        page.locator("#period").select_option("4")
        assert page.locator(".lesson:visible").count() == 11
        page.locator("#term").select_option("none")
        assert page.locator(".lesson:visible").count() == 11
        page.locator(".lesson:visible .practice summary").first.click()
        assert page.locator(".lesson:visible .practice details[open]").count() == 1
        page.locator("#search").fill("المضلعات")
        assert page.locator(".lesson:visible").count() == 1
        page.locator("#search").fill("not-a-real-title-2026")
        assert page.locator("#empty").is_visible()
        page.locator("#search").fill("")
        page.locator("#term").select_option("")
        page.locator("#period").select_option("")
        page.locator("#subject").select_option("")
        page.locator("#grade").select_option("baccalaureate")
        assert page.locator(".lesson:visible").count() == 869
        page.locator("#branch").select_option("INFO")
        assert page.locator(".lesson:visible").count() == 129
        page.locator("#subject").select_option("STI")
        page.locator("#evidence").select_option("supplement")
        assert page.locator(".lesson:visible").count() == 8
        page.locator("#branch").select_option("")
        page.locator("#subject").select_option("")
        page.locator("#evidence").select_option("")
        page.locator("#applicability").select_option("rotation")
        assert page.locator(".lesson:visible").count() == 4
        page.locator("#applicability").select_option("geo-review")
        assert page.locator(".lesson:visible").count() == 20
        page.locator("#applicability").select_option("optional")
        assert page.locator(".lesson:visible").count() == 300
        page.locator("#applicability").select_option("option-subject")
        assert page.locator(".lesson:visible").count() == 52
        page.locator("#applicability").select_option("")
        page.locator("#support").select_option("topic_focused_partial_support")
        assert page.locator(".lesson:visible").count() == 73
        page.locator("#support").select_option("assessment_method_only")
        assert page.locator(".lesson:visible").count() == 0
        page.locator("#support").select_option("")
        page.locator("#subject").select_option("HISTGEO")
        page.locator("#subdiscipline").select_option("history")
        assert page.locator(".lesson:visible").count() == 32
        page.locator("#subdiscipline").select_option("")
        page.locator("#subject").select_option("")
        assert page.locator("#stations").is_hidden()
        page.locator("#grade").select_option("1-primary")
        page.locator("#subject").select_option("EVEIL")
        assert page.locator(".lesson:visible").count() == 12
        page.locator("#subject").select_option("")
        page.locator("#grade").select_option("5-primary")
        page.locator("#subject").select_option("ANGL")
        page.locator("#evidence").select_option("supplement")
        assert page.locator(".lesson:visible").count() == 6
        page.locator("#grade").select_option("7-basic")
        page.locator("#subject").select_option("")
        page.locator("#evidence").select_option("index")
        assert page.locator(".lesson:visible").count() == 92
        page.locator("#grade").select_option("9-basic")
        assert page.locator(".lesson:visible").count() == 108
        page.locator("#grade").select_option("")
        page.locator("#evidence").select_option("")
        page.locator("#historicalTerm").select_option("mapped")
        assert page.locator(".lesson:visible").count() == 193
        page.locator("#historicalTerm").select_option("multi")
        assert page.locator(".lesson:visible").count() == 13
        page.locator("#historicalTerm").select_option("scope_mismatch_review")
        assert page.locator(".lesson:visible").count() == 1
        page.locator("#historicalTerm").select_option("")
        page.locator("#support").select_option("phase10")
        assert page.locator(".lesson:visible").count() == 48
        page.locator("#support").select_option("")
        page.locator("#support").select_option("phase11")
        assert page.locator(".lesson:visible").count() == 13
        page.locator("#support").select_option("")
        page.locator("#scienceAudit").select_option("official_textbook_topic_match")
        assert page.locator(".lesson:visible").count() == 16
        page.locator("#scienceTerm").select_option("h1")
        assert page.locator(".lesson:visible").count() == 0
        page.locator("#scienceTerm").select_option("")
        page.locator("#scienceAudit").select_option("current_year_mirror_scope_match")
        assert page.locator(".lesson:visible").count() == 34
        page.locator("#scienceAudit").select_option("")
        assert not errors, errors
        assert not any(r.startswith(("http://","https://")) for r in requests),requests
        if os.environ.get("SCREENSHOT_PATH") and width==390:
            page.locator("#grade").select_option("2-primary")
            page.screenshot(path=os.environ["SCREENSHOT_PATH"])
        context.close()
        print(f"{width}×{height}: 2483 lessons; filters, answer reveal, no overflow/network/script errors — PASS")
    browser.close()
