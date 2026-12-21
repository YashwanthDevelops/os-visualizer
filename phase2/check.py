from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
out=Path(__file__).parent
url='http://127.0.0.1:5173/os/tutorials/lesson/'
with sync_playwright() as w:
 b=w.chromium.launch()
 p=b.new_page(viewport=dict(width=1366,height=820),reduced_motion='reduce',color_scheme='light')
 p.set_default_timeout(4500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 for i,lesson in enumerate(['II.12?step=1','S01?step=2','IV.04?step=4','II.12?step=6','IV.04?step=5','S01?step=1']):
  if i==4:p.set_viewport_size(dict(width=390,height=844))
  p.goto(url+lesson)
  p.wait_for_selector('[data-entity]')
  p.evaluate('document.fonts.ready')
  p.wait_for_timeout(120)
  assert p.evaluate('''()=>{let ids=[...document.querySelectorAll('svg [id]')].map(x=>x.id);return new Set(ids).size===ids.length}''')
  p.locator('.stage').screenshot(path=out/f'{i}.png')
  if i==0:p.screenshot(path=out/'queue.png')
  if i==2:p.screenshot(path=out/'paging.png')
  if i==4:assert '3524' in p.locator('.stage').inner_text()
 assert not errors,errors
 b.close()
sheet=Image.new('RGB',(1050,580),'white')
for i in range(6):
 im=Image.open(out/f'{i}.png')
 im.thumbnail((350,290))
 sheet.paste(im,(350*(i%3),290*(i//3)))
sheet.save(out/'check.png')
