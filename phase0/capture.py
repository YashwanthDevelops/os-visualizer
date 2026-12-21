from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone,timedelta
import json,hashlib,sys,platform,importlib.metadata as meta
base=Path(__file__).resolve().parent
site=base.parent/'work/site'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for a in json.loads((base/'reference-lock.json').read_text()):
 assert sha(site/a['path'])==a['sha256'],a
dest=base/'reference'
dest.mkdir(exist_ok=True)
def save(p,data):p.write_text(json.dumps(data,indent=2,ensure_ascii=False),encoding='utf8')
def handle(r):
 f=site/r.request.url.split('audit.test/')[1].split('?')[0].split('#')[0]
 if f.is_dir():f=f/'index.html'
 if not f.is_file() or not f.resolve().is_relative_to(site):raise ValueError(f)
 r.fulfill(path=f)
metrics="""()=>{const out={};for(const sel of ['.header','.brand','.topnav','.topnav__item.is-active','.search','.sidebar','.toc-chapter__head','.toc-lesson.is-current > a','.lesson__title','.lesson__summary','.stage','.stage-svg','.rail','.step-card','.kind','.step-card__title','.step-card__body p','.learn-card','.lessonbar','.stepper__step.is-current','.btn--primary']){
 const el=document.querySelector(sel);if(!el)continue;
 const {x,y,width,height}=el.getBoundingClientRect(),s=getComputedStyle(el);
 out[sel]={x,y,width,height,...Object.fromEntries(['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','borderRadius','padding','boxShadow','display','visibility'].map(k=>[k,s[k]]))}}
 return {url:location.hash,theme:document.documentElement.dataset.theme,fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>[f.family,f.weight,f.unicodeRange.slice(0,23)]),overflow:document.documentElement.scrollWidth-innerWidth,viewBox:document.querySelector('.stage-svg').getAttribute('viewBox'),elements:out}}"""
if __name__=='__main__':
 with sync_playwright() as pw:
  browser=pw.chromium.launch()
  save(dest/'environment.json',dict(python=platform.python_version(),playwright=meta.version('playwright'),chromium=browser.version,os=platform.platform(),dpr=1,locale='en-US',motion='no-preference',touch=False))
  for width in (1366,390):
   for theme in ['light','dark']:
    path=dest/f'{width}-{theme}'
    path.mkdir(exist_ok=True)
    errors=[];resources=[]
    p=browser.new_page(viewport={'width':width,'height':820},device_scale_factor=1,color_scheme=theme,reduced_motion='no-preference',locale='en-US')
    p.on('request',lambda r:resources.append(r.url))
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('requestfailed',lambda r:errors.append(r.url))
    p.route('**/*',handle)
    start=datetime(2026,1,1,tzinfo=timezone.utc)
    p.clock.install(time=start)
    p.clock.pause_at(start+timedelta(seconds=5))
    p.goto('https://audit.test/#/what-is-an-os/1')
    p.evaluate('document.fonts.ready')
    p.clock.run_for(4500)
    p.evaluate('document.fonts.ready')
    p.evaluate("""()=>{window.seen=new Map();for(const a of document.getAnimations()){a.pause();window.seen.set(a,-4500);a.currentTime=4500} window.sample=(t)=>{for(const a of document.getAnimations()){
     if(!seen.has(a)){seen.set(a,t);a.pause()}
     a.currentTime=t-seen.get(a)
    }};sample(0)}""")
    p.screenshot(path=path/'before.png')
    p.keyboard.press('ArrowRight')
    p.clock.run_for(1)
    frames=[]
    for t in [0,150,231,580,846,1051,1450,2010,3200,4500]:
     dt=t-frames[-1]['ms'] if frames else 0
     while dt>48:
      p.clock.run_for(48);dt-=48
      p.evaluate('t=>window.sample(t)',t-dt)
     if dt:p.clock.run_for(dt)
     p.evaluate('t=>window.sample(t)',t)
     m=p.evaluate(metrics)
     file=path/f'{t:04}.png'
     p.screenshot(path=file)
     frames.append(dict(metrics=m,ms=t,svg=m['viewBox'],image=file.name,sha256=sha(file)))
     if t==0:print(width,theme,m['url'],m['theme'],m['fonts'],flush=True)
    save(path/'measurements.json',dict(frames=frames,final=m,errors=errors,resources=[x.split('/')[-1] for x in resources]))
    assert not errors and m['theme']==theme and m['url'].endswith('/2') and m['overflow']==0 and m['fonts'] and len(set(i['svg'] for i in frames))>2,(errors,m['url'],m['overflow'],frames)
    p.close()
  browser.close()
