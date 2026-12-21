"""Offline verification of course-to-storyboard alignment. No student payloads produced."""
from pathlib import Path
import re,hashlib,json,collections
here=Path(__file__).resolve().parent
root=here.parent
def read(p):return p.read_text(encoding='utf-8-sig')
def save(file,obj):(here/file).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
def rel(p):return p.relative_to(root).as_posix()
plans=sorted(p for p in root.rglob('*.md') if p.parent==root or p.parent.name in ('Course-Storyboards','Exercises-and-Challenges','Playground-Storyboards','Practical-Storyboards','Visual-Storytelling','Reference-and-Exam-Prep'))
inventory=[]
for p in plans:
 s=read(p)
 role='internal planning'
 if p.name in ('Instructor-Key.md','Answer-Guide.md'):role='restricted answers'
 elif p.parent.name=='Reference-and-Exam-Prep' and p.name!='Reference.md':role='deferred draft'
 elif p.name=='Reference.md':role='reference draft'
 elif p.parent.name in ('Course-Storyboards','Practical-Storyboards','Playground-Storyboards','Exercises-and-Challenges'):role='authoring draft with solutions'
 inventory.append(dict(file=rel(p),role=role,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),heading=s.splitlines()[0],sections=len(re.findall('^## ',s,re.M))))
save('planning-index.json',inventory)
items={}
def add(key,p,title,**data):
 assert key not in items,key
 items[key]=dict(title=title,source=rel(p),**data)
def section_steps(body):
 return re.findall(r'^\| (\d+)\. (.*?) \|',body,re.M)
def children(key,p,steps):
 assert list(map(int,[n for n,_ in steps]))==list(range(1,len(steps)+1)),key
 ids=[]
 for n,name in steps:
  sid=f'{key}:s{int(n):02}'
  add(sid,p,name.strip('*'));ids.append(sid)
 return ids
for kind,folder,letter,target in [('lab','Practical-Storyboards','L',115),('play','Playground-Storyboards','P',120)]:
 count=0
 for i in range(1,16):
  code=f'{letter}{i:02}'
  p=root/folder/(code+'.md')
  s=read(p);steps=section_steps(s)
  count+=len(steps)
  aliases=[]
  if kind=='lab':
   row=next(x for x in read(p.parent/'README.md').splitlines() if x.startswith('| '+code+' |'))
   aliases=re.findall(r'Classroom Ex\. ([0-9abc/]+)',row)
  key=kind+':'+code
  add(key,p,s.splitlines()[0][2:],aliases=aliases,steps=children(key,p,steps))
 assert count==target,(kind,count)
for p in sorted((root/'Exercises-and-Challenges').glob('0*.md')):
 parts=read(p).split('\n## ')[1:]
 for section in parts:
  title=section.splitlines()[0]
  if title.startswith('Unit challenge'):
   key='challenge:'+p.stem[:2]
   checkpoints=re.findall(r'^### Checkpoint (\d+) ',section,re.M)
   assert checkpoints==list('1234') and '**Final variation**' in section
   add(key,p,title,checkpoints=children(key,p,[(n,'Checkpoint '+n) for n in checkpoints]))
   add('variation:'+p.stem[:2],p,'Final variation',challenge=key)
  else:
   k=title.split()[0]
   assert '**Retry**' in section,k
   add('exercise:'+k,p,title,retry='retry:'+k)
   add('retry:'+k,p,'Retry '+k)
mapping=read(root/'Website-Topic-Map.md')
for p in sorted((root/'Course-Storyboards').glob('0*.md')):
 motion=root/'Visual-Storytelling'/p.name
 for section,shot in zip(read(p).split('\n## ')[1:],read(motion).split('\n## ')[1:],strict=True):
  title=section.splitlines()[0]
  k=title.split()[0];key='lesson:'+k
  assert title==shot.splitlines()[0]
  steps=section_steps(section)
  assert steps==re.findall(r'^\| \*\*(\d+)\. (.*?)\*\*',shot,re.M),k
  row,=[x for x in mapping.splitlines() if x.startswith('| '+k+' ')]
  related=[('play:' if c[0]=='P' else 'lab:')+c for c in re.findall(r'\[([LP]\d\d)\]',row)]
  if not k.startswith('S'):related+=['exercise:'+k]
  assert related and all(c in items for c in related),k
  add(key,p,title,motion=rel(motion),related=related,steps=children(key,p,steps))
counts=collections.Counter(k.split(':')[0]+('_steps' if k.count(':')==2 else '') for k in items)
assert counts==dict(lesson=76,lesson_steps=546,lab=15,lab_steps=115,play=15,play_steps=120,exercise=68,retry=68,challenge=5,challenge_steps=20,variation=5),counts
prior=here/'course-ids.json'
if prior.exists():
 old=json.loads(read(prior))
 for k,v in old.items():
  assert k in items and items[k]['title']==v['title'],f'Review ID migration before replacing {k}'
save('course-ids.json',items)
print(len(plans),'documents',len(items),'stable keys',counts)
