from capture import *
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(reduced_motion='reduce')
 p.route('**/*',handle)
 p.goto('https://audit.test/#/what-is-an-os/1')
 p.evaluate('document.fonts.ready')
 rows=[]
 for w,h in [(n,820) for n in [320,379,380,390,439,440,639,640,899,900,1099,1100,1279,1280,1342,1343,1366,1582,1583,1920]]+[(1024,520),(1024,521),(639,490)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.wait_for_timeout(140)
  m=p.evaluate(metrics)
  x=m['elements']
  rows.append(dict(w=w,h=h,overflow=m['overflow'],title=x['.lesson__title']['fontSize'],header=x['.header']['height'],stage=x['.stage']['width'],stageHeight=x['.stage']['height'],rail=x['.rail']['width'],bar=x['.lessonbar']['height']))
 save(dest/'responsive.json',rows)
 print('overflow',[r for r in rows if r['overflow']],flush=True)
 p.close()
 for w,theme,lesson in [(1366,'light','what-is-an-os'),(390,'dark','what-is-an-os'),(1366,'light','round-robin-priority')]:
  name=f'{lesson}-{w}'
  size=dict(width=w,height=820)
  p=b.new_page(viewport=size,device_scale_factor=1,color_scheme=theme,reduced_motion='no-preference',locale='en-US',record_video_dir=str(dest),record_video_size=size)
  resources=[];errors=[]
  p.on('request',lambda r: resources.append(r.url))
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/*',handle)
  p.goto('https://audit.test/#/'+lesson+'/1')
  p.evaluate('document.fonts.ready')
  p.wait_for_timeout(4000)
  p.evaluate("""()=>{window.samples=[];let start=performance.now();requestAnimationFrame(function tick(t){samples.push([t-start,location.hash,document.querySelector('.stage-svg').getAttribute('viewBox')]);if(t-start<9400)requestAnimationFrame(tick)})}""")
  for key,hold in [('ArrowRight',4600),('ArrowRight',3400),('ArrowLeft',1900)]:
   p.keyboard.press(key)
   p.wait_for_timeout(hold)
  assert p.url.endswith('/2') and not errors,(p.url,errors)
  save(dest/(name+'.json'),dict(resources=resources,samples=p.evaluate('samples'),errors=errors))
  video=p.video
  p.close()
  video.save_as(dest/(name+'.webm'))
  video.delete()
  print(name,flush=True)
 b.close()
