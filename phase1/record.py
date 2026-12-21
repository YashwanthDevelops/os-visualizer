from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path(__file__).resolve().parent
url = 'http://127.0.0.1:5173/os'
size = dict(width=1366, height=820)
with sync_playwright() as w:
    browser = w.chromium.launch()
    page = browser.new_page(viewport=size, record_video_dir=str(out),
                           record_video_size=size, color_scheme='light')
    page.set_default_timeout(5000)
    page.goto(url)
    page.wait_for_selector('h1')
    page.wait_for_timeout(2900)
    page.locator('.primary').first.click()
    page.wait_for_timeout(1600)
    page.locator('.inset button:text-is("B")').click()
    page.wait_for_timeout(1600)
    page.goto(url+'/tutorials/lesson/II.12?step=1')
    for delay in (2600, 3200, 3700):
        page.wait_for_timeout(delay)
        page.locator('.primary').first.click()
    page.wait_for_timeout(2200)
    video = page.video
    page.context.close()
    video.save_as(out/'walkthrough.webm')
    video.delete()
    browser.close()
