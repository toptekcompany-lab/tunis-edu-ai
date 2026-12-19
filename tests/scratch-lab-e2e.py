"""Run against a local or preview server; optional CODE_LAB_TEST_URL and CHROMIUM_PATH."""
import os
from playwright.sync_api import sync_playwright, expect
base=os.environ.get("CODE_LAB_TEST_URL","http://127.0.0.1:3035").rstrip("/")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),headless=True,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,accept_downloads=True)
    page.goto(base+"/scratch-lab",wait_until="domcontentloaded")
    expect(page.get_by_role("heading",name="مخبر البرمجة بالكتل")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.get_by_role("checkbox",name="سريع").check()
    page.get_by_role("button",name="تشغيل",exact=True).click()
    expect(page.get_by_role("status")).to_have_text("تم التنفيذ",timeout=6000)
    expect(page.get_by_text("Carré !",exact=True)).to_be_visible()
    page.get_by_role("button",name="الشرط والمتغير").click()
    page.get_by_role("button",name="تشغيل",exact=True).click()
    expect(page.get_by_role("status")).to_have_text("تم التنفيذ",timeout=6000)
    expect(page.get_by_text("score = 5",exact=True)).to_be_visible()
    expect(page.get_by_text("Bravo !",exact=True)).to_be_visible()
    page.get_by_role("button",name="أول حركة").click()
    page.get_by_role("button",name="تحرّك (خطوة)",exact=False).first.click()
    assert page.locator('[data-block="move"]').count()==3
    page.get_by_role("button",name="تراجع",exact=True).click()
    assert page.locator('[data-block="move"]').count()==2
    page.get_by_role("textbox",name="اسم المشروع").fill("Test mobile")
    page.reload(wait_until="domcontentloaded")
    expect(page.get_by_role("textbox",name="اسم المشروع")).to_have_value("Test mobile")
    page.get_by_role("button",name="تشغيل",exact=True).click()
    page.get_by_role("button",name="إيقاف",exact=True).click()
    expect(page.get_by_role("status")).to_have_text("تم الإيقاف")
    with page.expect_download() as d:
        page.get_by_role("button",name="حفظ ملف").click()
    assert d.value.suggested_filename=="rafiqi-blocks.json"
    page.get_by_role("button",name="Français").click()
    expect(page.get_by_role("heading",name="Atelier de programmation visuelle")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    print("PASS mobile layout, square, score, adding blocks, undo, local saving, stop, export, French")
    browser.close()
