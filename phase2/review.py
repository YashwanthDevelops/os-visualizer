from playwright.sync_api import sync_playwright
from pathlib import Path
import json,subprocess
out=Path(__file__).resolve().parent
url='http://127.0.0.1:5173/'
with sync_playwright() as w:
 b=w.chromium.launch()
 size=dict(width=1366,height=820)
 p=b.new_page(viewport=size,color_scheme='light')
 p.set_default_timeout(4500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url+'motion.html')
 p.wait_for_selector('[data-entity]')
 trace={}
 for t in [0,150,231,580,641,846,1051,1450,2010]:
  p.get_by_role('button',name=f'{t} ms',exact=True).click()
  p.wait_for_timeout(75)
  trace[t]=p.evaluate("""()=>({camera:document.querySelector('svg').getAttribute('viewBox'),poses:[...document.querySelectorAll('[data-entity]')].map(n=>[n.dataset.entity,n.getAttribute('transform'),n.getAttribute('opacity')]),wire:document.querySelector('[data-wire=new] path').getAttribute('stroke-dashoffset')})""")
  p.locator('svg').screenshot(path=out/f't{t}.png')
 assert float(trace[1450]['wire'])==1 and float(trace[2010]['wire'])==0
 (out/'trace.json').write_text(json.dumps(trace,indent=2))
 for width in [1366,390]:
  p.set_viewport_size(dict(width=width,height=820))
  p.goto(url+'motion.html?block')
  p.wait_for_timeout(1000)
  p.locator('svg').screenshot(path=out/f'block{width}.png')
 p.goto(url+'os/tutorials/lesson/S01?step=1')
 p.wait_for_selector('[data-entity]')
 for key in ['Right','Right','Left','Right','Left']:
  p.keyboard.press('Arrow'+key)
  p.wait_for_timeout(110)
 p.wait_for_timeout(2400)
 assert p.locator('[data-entity=Controller]').count()==1
 assert p.locator('[data-wire]').count()==6
 p.get_by_role('button',name='Replay scene').click()
 p.wait_for_timeout(2200)
 p.get_by_role('button',name='Pause',exact=True).click()
 p.wait_for_timeout(120)
 svg=p.locator('.stage svg[data-paused]').first
 frozen=svg.inner_html()
 p.wait_for_timeout(240)
 assert frozen==svg.inner_html()
 p.get_by_role('button',name='Resume',exact=True).click()
 p.wait_for_function("(markup)=>document.querySelector('.stage svg[data-paused]').innerHTML!==markup",arg=frozen,timeout=2600)
 p.emulate_media(reduced_motion='reduce')
 p.keyboard.press('ArrowRight')
 p.wait_for_timeout(200)
 assert p.locator('[data-entity=Controller]').count()==0
 assert not errors,errors
 p.close()
 p=b.new_page(viewport=size,record_video_dir=str(out),record_video_size=size,color_scheme='light')
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url+'os/tutorials/lesson/II.12?step=1')
 p.wait_for_selector('[data-entity]')
 p.evaluate("""()=>{window.dt=[];let prev=performance.now();function note(t){dt.push(t-prev);prev=t;requestAnimationFrame(note)}requestAnimationFrame(note)}""")
 for delay,key in [(3450,'Right'),(4550,'Right'),(3400,'Left')]:
  p.wait_for_timeout(delay)
  p.keyboard.press('Arrow'+key)
 p.wait_for_timeout(3950)
 times=p.evaluate('dt.slice(1).sort((a,b)=>a-b)')
 print('frame intervals',times[len(times)//2],times[int(len(times)*.95)])
 (out/'playback.json').write_text(json.dumps(dict(median=times[len(times)//2],p95=times[int(len(times)*.95)],samples=len(times))))
 assert not errors,errors
 video=p.video
 p.context.close()
 video.save_as(out/'ours.webm')
 video.delete()
 b.close()
if (out.parent/'phase0/reference/round-robin-priority-1366.webm').exists():
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(out.parent/'phase0/reference/round-robin-priority-1366.webm'),'-i',str(out/'ours.webm'),'-filter_complex','[0:v]crop=724:552:288:164[left];[1:v]crop=724:552:288:164[right];[left][right]hstack=inputs=2:shortest=1','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'comparison.mp4')],check=True)
