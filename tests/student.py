from pathlib import Path
import os, json
from playwright.sync_api import sync_playwright

url = os.getenv("CS23431_URL", "http://127.0.0.1:5173") + "/os/"
access = json.loads((Path.home()/".os-visualizer/L05.json").read_text())["code"]
Path("work").mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width in [1440, 390]:
        page = browser.new_page(viewport={"width":width,"height":900},
            reduced_motion="reduce" if width == 390 else "no-preference")
        page.set_default_timeout(6500)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        def click(label):
            page.get_by_text(label, exact=True).first.click()
        def see(label):
            page.get_by_text(label).first.wait_for()
        def fits():
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),page.url
        page.goto(url+"tutorials/lesson/II.12?step=1")
        def capture(name):
            if width == 1440:
                page.evaluate("document.fonts.ready")
                page.wait_for_timeout(1400)
                page.screenshot(path=f"work/{name}.png")
        page.get_by_label("Next process prediction").select_option("P2")
        page.get_by_role("button",name="Next",exact=True).click()
        see("P2 was waiting first")
        capture("rr-prediction")
        page.get_by_label("Replay scene").click()
        page.locator(".rrhandoff button").click()
        click("Compare q = 2 and 4")
        see("P2 starts 2 ticks later")
        page.locator(".turnList summary").first.press("Enter")
        page.locator(".turnList").first.scroll_into_view_if_needed()
        capture("rr-events")
        page.locator(".turnList button").first.press("Enter")
        assert page.get_by_label("Simulation tick").input_value()=="0"
        fits()
        page.locator(".rr nav").get_by_text("Tutorial").click()
        page.wait_for_url("**/II.12?step=2")
        page.locator(".rrhandoff").get_by_text("Challenge").click()
        click("Place A")
        click("Place B")
        page.get_by_label("When does B finish?").fill("3")
        click("Check answer")
        see("first dispatch differs")
        click("Hint 0/3")
        see("Subtract the quantum")
        click("Clear")
        click("Place B")
        click("Place A")
        page.get_by_label("When does B finish?").fill("3")
        click("Check answer")
        see("Correct.")
        page.locator(".rr nav").get_by_text("C practical").click()
        page.locator(".linuxGo").click()
        click("All arrive at 2")
        click("Edit C program")
        page.get_by_label("Local access code").fill(access)
        page.get_by_label("Predict the first interval").fill("2")
        def run(expected):
            click("Run in Linux")
            page.get_by_text("Guest released").first.wait_for(timeout=30000)
            assert expected in page.locator(".linux [role=status]").inner_text()
        run("Verified")
        see("Actual 2")
        page.get_by_label("Reflection").fill("The CPU is idle until tick two.")
        click("Save evidence")
        click("2. Program")
        src = page.get_by_label("Linux C source")
        edited = src.input_value().replace("time + slice, id", "time + slice + 1, id")
        src.fill(edited)
        run("First mismatch")
        fits()
        click("Scheduling formulas")
        see("Response = first start")
        click("Return to Linux draft")
        assert src.input_value()==edited
        assert page.get_by_label("Local access code").input_value()==""
        assert page.get_by_label("Predict the first interval").input_value()=="2"
        page.reload()
        assert src.input_value()==edited
        click("4. Record")
        page.locator(".rrlog").first.wait_for()
        fits()
        assert not errors,errors
        print(width,"student workflow passed")
        page.close()
    browser.close()
