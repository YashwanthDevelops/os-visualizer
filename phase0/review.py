from capture import base,dest,sha,json,sync_playwright
data={}
for path in sorted(dest.glob('*-*/measurements.json')):
 d=json.loads(path.read_text())
 assert not d['errors']
 name=path.parent.name
 data[name]=[dict(image='before.png',ms='Before',svg='')]
 for f in d['frames']:
  assert sha(path.parent/f['image'])==f['sha256']
  e=f['metrics']['elements']
  data[name].append(dict(image=f['image'],ms=str(f['ms'])+' ms',svg=f['svg'],title=e['.lesson__title']['fontSize'],stage=round(e['.stage']['width']),height=round(e['.stage']['height'])))
assert len(data)==4
videos=['what-is-an-os-1366','what-is-an-os-390','round-robin-priority-1366']
for name in videos:
 trace=json.loads((dest/(name+'.json')).read_text())
 assert not trace['errors'] and len(trace['samples'])>100
 assert (dest/(name+'.webm')).stat().st_size>50000
file=base/'viewer.html'
file.write_text("""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OS Visualized | Reference review</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1500px;background:#fef4ec;color:#34281f;font:15px/1.5 system-ui;padding:20px}h1{font-size:23px;margin:0}nav{display:flex;gap:18px;flex-wrap:wrap;align-items:center}select{padding:8px;border:1px solid #b9917d;border-radius:9px;background:#fffbf8;font:inherit;color:inherit}a{color:#803813}input{accent-color:#a24d2c;vertical-align:middle;width:160px}img,video{display:block;max-width:100%;height:auto;margin:14px auto;border:1px solid #ecdcd2}small{color:#685246}output{display:inline-block;min-width:70px}p{margin:10px 0}section{border-top:1px solid #dfcbbd}h2{font-size:18px}
</style><h1>OS Visualized &nbsp; / &nbsp; Reference review</h1>
<p>Original production site captured locally. Lesson 1, moving from step 1 to step 2. These are reference frames for internal comparison.</p>
<nav><label>Viewport and theme <select id="preset"><option>1366-light</option><option>1366-dark</option><option>390-light</option><option>390-dark</option></select></label>
<label>Checkpoint <input type="range" id="seek" min="0" max="10" value="10"></label><output id="time"></output><a id="full">Open original size</a><a id="details">Measurements</a></nav>
<p><small id="meta"></small></p><img id="shot" alt="Reference lesson showing the transition from the operating system overview to the application layer">
<section><h2>Real-time playback</h2><p>Initial scene, Next twice, then Previous. Use the recording to inspect pacing and the checkpoints above to inspect individual states.</p>
<label>Recording <select id="clip"><option value="what-is-an-os-1366">Introduction · desktop light</option><option value="what-is-an-os-390">Introduction · phone dark</option><option value="round-robin-priority-1366">Round Robin · desktop light</option></select></label>
<video controls muted playsinline preload="metadata"></video></section>
<script>
const frames=DATA,el=id=>document.getElementById(id);
function update(){let k=el('preset').value,f=frames[k][el('seek').value],folder='reference/'+k+'/';el('shot').src=el('full').href=folder+f.image;el('details').href=folder+'measurements.json';el('time').value=f.ms;el('meta').textContent=f.svg?'Heading '+f.title+' · Stage '+f.stage+' × '+f.height+' · SVG viewBox '+f.svg:'Initial scene before the step change.'}
el('preset').onchange=el('seek').oninput=update;update();
el('clip').onchange=()=>document.querySelector('video').src='reference/'+el('clip').value+'.webm';el('clip').onchange()
</script></html>""".replace('DATA',json.dumps(data)),encoding='utf8')
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page()
 p.goto(file.as_uri())
 for k in data:
  p.select_option('select#preset',k)
  for i in range(11):
   p.locator('#seek').fill(str(i))
   p.evaluate('document.querySelector("img").decode()')
   assert p.evaluate('document.querySelector("img").naturalWidth')==int(k.split('-')[0])
 for name in videos:
  p.select_option('#clip',name)
  p.wait_for_function('document.querySelector("video").duration>10',timeout=6000)
  print(name,p.evaluate('document.querySelector("video").duration'))
 print('44 frames decoded')
 b.close()
