from pathlib import Path
import json, subprocess as sp, time, sys
launch=['sh','/var/cache/os-visualizer-l05/start.sh']
if sys.platform=='win32':launch=['wsl.exe','-d','Ubuntu-24.04','--',*launch]
def run(job,disconnect=False):
    start=time.monotonic()
    p=sp.Popen(launch,stdin=sp.PIPE,stdout=sp.PIPE,text=True)
    events=[]
    for line in p.stdout:
        m=json.loads(line)
        events.append(m)
        if m['kind']=='ready':
            print('Boot',round(time.monotonic()-start,2),m,flush=True)
            if disconnect:p.stdin.close()
            else:
                p.stdin.write(json.dumps(job)+'\n')
                p.stdin.flush()
        else:print(str(m)[:240],flush=True)
    assert p.wait(timeout=6)==0 and events[-1].get('reclaimed')
    return events
if __name__=='__main__':
    src='int n=2,quantum=2,requeueFirst=0,id[]={1,2},arrival[]={0,0},burst[]={5,3};\n'+Path('apps/web/src/scheduler.c').read_text(encoding='utf-8-sig')
    events=run(dict(mode='batch',source=src))
    assert ''.join(e['text'] for e in events if e['kind']=='stdout').splitlines()==['0 2 1 3','2 4 2 1','4 6 1 1','6 7 2 0','7 8 1 0']
    boots=set()
    for _ in range(2):
        probe=next(e for e in run(dict(mode='probe')) if e['kind']=='probe')
        assert probe['clean'] and probe['startup']
        boots.add(probe['boot'])
    assert len(boots)==2
    print('Both clean boots ran the cron startup job',flush=True)
    run({},True)
