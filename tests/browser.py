"""Run against a loopback development or preview server. Use --capture to refresh Phase 1 evidence."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,sys,tempfile,subprocess,time,urllib.request
root=Path(__file__).resolve().parents[1]
out=root/'phase1'
capture='--capture' in sys.argv
external=os.environ.get('CS23431_URL')
url=external or 'http://127.0.0.1:5193'
def test():
 with sync_playwright() as w:
  b=w.chromium.launch()
  p=b.new_page(viewport={'width':1366,'height':820},reduced_motion='no-preference',color_scheme='light',locale='en-US')
  p.set_default_timeout(5500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def go(path):
   p.goto(url+path)
   p.wait_for_selector('h1')
   p.evaluate('document.fonts.ready')
  def click(q):p.locator(q).first.click()
  def shot(name):
   if capture:p.screenshot(path=out/(name+'.png'))
  go('/os')
  p.wait_for_timeout(2700)
  shot('1366')
  assert p.locator('.steps button').count()==8
  click('[aria-label="Inspect RAM"]')
  assert 'Memory holds' in p.locator('[role=status]').inner_text()
  click('button[aria-label=Pause]')
  assert p.locator('[data-paused=true]').count()==1
  click('button[aria-label="Replay scene"]')
  click('.primary')
  p.wait_for_selector('.copy h2:text-is("One key becomes a letter")',state='attached')
  timing=p.evaluate('''()=>[...document.querySelectorAll('.copy>*')].map(x=>[getComputedStyle(x).animationDuration,getComputedStyle(x).animationDelay])''')
  assert timing==[['0.36s',x] for x in ('0.13s','0.16s','0.19s','0.22s')],timing
  p.wait_for_timeout(730)
  assert p.url.endswith('S01?step=2') and p.locator('.outgoing').count()==0
  click('.inset button:text-is("B")')
  assert 'Editor · B' in p.locator('.inset').inner_text()
  click('.stepHead button')
  p.keyboard.press('ArrowRight')
  p.wait_for_url('**/S01?step=3')
  p.wait_for_selector('h2:text-is("Follow an instruction")',state='attached')
  p.keyboard.press('ArrowLeft')
  p.wait_for_url('**/S01?step=2')
  p.wait_for_timeout(280)
  assert p.locator('.outgoing').count()==0
  go('/os/tutorials/lesson/I.01?step=4')
  click('.inset input')
  assert p.locator('.primary').is_disabled()
  click('.inset input')
  assert p.locator('.primary').is_enabled()
  click('.groupHead:has-text("Processes")')
  click('.leaf:has-text("Round Robin")')
  p.wait_for_selector('h1:text-is("Round Robin")')
  p.keyboard.press('ArrowRight')
  p.wait_for_timeout(1080)
  shot('q')
  assert 'one turn' in p.locator('.copy h2').inner_text()
  p.keyboard.press('Control+k')
  p.fill('dialog input','Ex 9')
  p.keyboard.press('Enter')
  p.wait_for_url('**/practicals/L08')
  p.fill('textarea','student note')
  p.wait_for_timeout(180)
  p.reload()
  assert p.locator('textarea').input_value()=='student note'
  click('.sideLinks a')
  assert p.url.endswith('II.12?step=2')
  click('.steps button:last-child')
  click('.primary:has-text("Finish")')
  p.wait_for_url('**/II.13?step=1')
  click('a[aria-label="My work"]')
  p.wait_for_selector('.intro:has-text("1 of 76")')
  assert '1 of 76' in p.locator('.intro').inner_text()
  click('button:has-text("Start temporary")')
  p.wait_for_selector('button:has-text("End temporary")')
  assert '0 of 76' in p.locator('.intro').inner_text()
  p.reload()
  click('button:has-text("End temporary")')
  p.wait_for_selector('button:has-text("Start temporary")')
  assert '1 of 76' in p.locator('.intro').inner_text()
  with tempfile.TemporaryDirectory() as t:
   f=Path(t)/'export.json'
   with p.expect_download() as a:click('button:has-text("Export")')
   a.value.save_as(f)
   record=json.loads(f.read_text())
   assert record['saved']==['/os/tutorials/lesson/S01?step=2']
   assert record['notes']['lab:L08']=='student note'
   p.set_input_files('input[type=file]',dict(name='bad.json',mimeType='application/json',buffer=b'{}'))
   p.wait_for_selector('p[role=alert]')
   p.once('dialog',lambda d:d.accept())
   p.set_input_files('input[type=file]',str(f))
   p.wait_for_selector('p[role=alert]',state='detached')
  click('.topnav a:has-text("Reference")')
  assert p.locator('.sheet .row').count()==3
  click('.sheet .row:last-child')
  click('.sheet .groupHead')
  assert 'No verified papers' in p.locator('.sheet').inner_text()
  for route in ['/os/syllabus','/os/tutorials','/os/tutorials/start','/os/tutorials/unit/2','/os/reference/library','/os/exercises/II.12','/os/playground/P05','/os/practicals/L05','/os/tutorials/lesson/IV.04?step=4']:
   go(route)
   assert 'unavailable' not in p.locator('h1').inner_text().lower()
  go('/os/tutorials/lesson/II.12?step=2')
  click('.steps button:last-child')
  click('.copy a[href="/os/playground/P05"]')
  p.wait_for_url('**/playground/P05')
  p.go_back()
  p.wait_for_url('**/II.12?step=8')
  p.emulate_media(reduced_motion='reduce')
  go('/os/tutorials/lesson/S01?step=2')
  assert p.evaluate('document.getAnimations().length')==0
  measurements=[];pairs=[]
  layout=json.loads((root/'tests/layout.json').read_text())
  for row in layout['viewports']:
   p.set_viewport_size(dict(width=row['w'],height=row['h']))
   p.wait_for_timeout(50)
   m=p.evaluate("""()=>{let box=q=>document.querySelector(q).getBoundingClientRect()
    return {w:innerWidth,h:innerHeight,title:getComputedStyle(document.querySelector('h1')).fontSize,header:box('.header').height,stage:box('.stage').width,rail:box('.rail').width,bar:box('.lessonbar').height,overflow:document.documentElement.scrollWidth-innerWidth}}""")
   measurements.append(m)
   for k in ('title','header','stage','rail','bar','overflow'):
    assert m[k]==row[k],(k,m,row)
  print('23 viewport checks passed')
  for width in [390,1366]:
   p.set_viewport_size(dict(width=width,height=820))
   for theme in ['light','dark']:
    p.emulate_media(color_scheme=theme)
    p.wait_for_selector('html[data-theme='+theme+']')
    shot(str(width)+'-'+theme)
    old=layout['bounds'][f'{width}-{theme}']
    for sel,match in [('.header','.header'),('.lesson__title','h1'),('.stage','.stage'),('.step-card','.stepCard'),('.lessonbar','.lessonbar'),('.step-card__title','.copy h2')]:
     r=p.locator(match).bounding_box()
     for k in ('x','y','width','height'):
      if k=='height' and width==390 and sel=='.step-card':continue
      if k=='width' and sel=='.lesson__title':continue
      pairs.append(dict(width=width,theme=theme,selector=sel,metric=k,reference=old[sel][k],measured=r[k]))
      assert abs(old[sel][k]-r[k])<=1,(width,sel,k,old[sel][k],r[k])
   if width==390:
    click('.burger')
    p.wait_for_selector('.mobileNav')
    click('.mobileNav a:has-text("Playground")')
    assert p.url.endswith('/playground')
    go('/os/tutorials/lesson/S01?step=2')
  if capture:
   (out/'paired.json').write_text(json.dumps(dict(bounds=pairs,cardTransitions=timing),indent=2))
   (out/'responsive.json').write_text(json.dumps(measurements,indent=2))
   go('/components.html')
   p.locator('.leaf').first.focus()
   shot('components')
  fresh=b.new_page()
  fresh.add_init_script("Object.defineProperty(window,'indexedDB',{get:()=>{throw new Error('Unavailable')}})")
  fresh.goto(url+'/os')
  fresh.wait_for_selector('.warning')
  assert fresh.locator('.primary').is_enabled()
  fresh.close()
  assert not errors,errors
  print('Course, navigation, storage, interactive controls, viewport and paired geometry tests passed')
  b.close()
if external:test()
else:
 proc=subprocess.Popen(['node','node_modules/vite/bin/vite.js','apps/web','--host','127.0.0.1','--port','5193','--strictPort'],cwd=root)
 try:
  for _ in range(80):
   if proc.poll() is not None:raise RuntimeError('Dev server stopped')
   try:urllib.request.urlopen(url,timeout=1).close();break
   except OSError:time.sleep(.15)
  test()
 finally:
  proc.terminate()
  proc.wait(timeout=10)
