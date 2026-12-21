"""Extract only the approved lesson headings, guided prompts and public examples."""
from pathlib import Path
import re,json
root=Path(__file__).resolve().parents[1]
load=lambda p:(root/p).read_text(encoding='utf-8-sig')
ids=json.loads(load('phase0/course-ids.json'))
rows=[]
for key,v in ids.items():
 if key.count(':')!=1 or key.split(':')[0] not in ('lesson','play','lab','exercise'):continue
 kind,id=key.split(':')
 s=load(v['source'])
 title=v['title'].split(' · ',1)[1]
 steps=[]
 intro=''
 if kind=='lesson':
  s=s.split('## '+v['title']+'\n',1)[1].split('\n## ')[0]
  intro=re.search(r'\*\*(.+?)\*\*',s)[1]
  for step,line in zip(v['steps'],re.findall(r'^\| \d+\. (.*?) \| (.*?) \| (.*?) \| (.*?) \|$',s,re.M),strict=True):
   name,_,prompt,feedback=line
   assert name==ids[step]['title']
   steps.append(dict(key=step,title=name,prompt=prompt,feedback=feedback))
 elif kind=='exercise':
  s=s.split('## '+v['title']+'\n',1)[1]
  intro=re.search(r'\*\*Task\*\* — (.+)',s)[1]
 else:
  intro=next(x for x in s.splitlines() if x.startswith('**')).replace('**','').replace('Driving question — ','')
  steps=[dict(key=k,title=ids[k]['title']) for k in v['steps']]
 rows.append(dict(key=key,id=id,kind=kind,title=title,intro=intro,steps=steps,related=v.get('related',[]),aliases=v.get('aliases',[])))
(root/'content/os/catalog.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1),encoding='utf8')
