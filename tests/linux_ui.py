from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
url=os.getenv('CS23431_URL','http://127.0.0.1:5173')+'/os/practicals/L05?linux=1'
out=Path('work/linux')
out.mkdir(parents=True,exist_ok=True)
access=json.loads((Path.home()/'.os-visualizer/L05.json').read_text())['code']
with sync_playwright() as w:
 b=w.chromium.launch()
 p=b.new_page(viewport=dict(width=1440,height=950),color_scheme='light')
 p.set_default_timeout(14000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def click(name):p.get_by_role('button',name=name,exact=True).first.click()
 def shot(name):
  p.wait_for_timeout(1600)
  p.screenshot(path=out/(name+'.png'),mask=[p.locator('input[type=password]')],mask_color='#e9ded5')
 p.goto(url)
 p.wait_for_selector('.linux')
 for i,(name,mean) in enumerate([('FCFS','5.5'),('SJF','3.25'),('Priority','5.75'),('Round Robin','6.75')]):
  click(name)
  p.get_by_text('Mean wait · '+mean,exact=False).first.wait_for()
  shot(str(i))
  click("Edit C program")
  p.get_by_label("Local access code").fill(access)
  p.get_by_label('Predict the first interval').fill('2')
  click('Run in Linux')
  p.get_by_text('Guest released',exact=False).wait_for()
  assert 'Verified' in p.locator('.linux [role=status]').inner_text(),p.locator('.linux [role=status]').inner_text()
  print(name,'verified',flush=True)
  if i==0:shot('program')
  p.get_by_label('Reflection').fill('Check the first dispatch and final waiting time.')
  click('Save evidence')
  if i<3:click('1. Workload')
 with p.expect_download() as download:click('Export record')
 records=json.loads(Path(download.value.path()).read_text())
 assert len(records)==4 and all(r['compile']==r['exit']==0 for r in records)
 assert access not in json.dumps(records)
 shot('record')
 click('1. Workload')
 click('All arrive at 2')
 click('Edit C program')
 p.get_by_label('Predict the first interval').fill('2')
 def run(expected):
  click('Run in Linux')
  p.get_by_text('Guest released',exact=False).wait_for()
  assert expected in p.locator('.linux [role=status]').inner_text(),p.locator('.linux [role=status]').inner_text()
 run('Verified')
 assert p.get_by_label('Linux stdout').inner_text().startswith('0 2 0 0')
 for line,expected in [('0 1 1 0','First mismatch'),('custom','Unsupported format')]:
  p.get_by_label('Linux C source').fill('#include <stdio.h>\nint main(){puts("'+line+'");}')
  run(expected)
 click('3. Terminal')
 click('Start terminal')
 p.get_by_text('Terminal',exact=True).first.wait_for()
 p.wait_for_timeout(800)
 p.keyboard.type('uname -r')
 p.keyboard.press('Enter')
 shot('terminal')
 click('Stop and release')
 p.get_by_text('Guest released',exact=False).first.wait_for()
 p.reload()
 click('4. Record')
 assert p.locator('.rrlog').count()==4
 click('1. Workload')
 for width in [390,320,1024]:
  p.set_viewport_size(dict(width=width,height=844))
  p.emulate_media(reduced_motion='reduce',color_scheme='dark')
  for i,label in enumerate(['1. Workload','2. Program','3. Terminal','4. Record']):
   click(label)
   p.wait_for_timeout(210)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,label)
   if width==390 and i==0:shot('phone')
 for i in range(12,16):
  p.goto(url.split('L05')[0]+'L'+str(i))
  p.locator('.labPreview button').click()
  p.get_by_role('button',name='Reset preview').wait_for()
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  p.locator('.labPreview button').click()
 assert not errors,errors
 print('Linux L05 workflow passed')
 b.close()
