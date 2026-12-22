"""One private pipe, one immutable image, one guest. No host command input."""
import fcntl, hashlib, json, os, select, subprocess, sys, time
from pathlib import Path

ROOT=Path('/var/cache/os-visualizer-l05')
BASE=ROOT/'base'
def emit(kind,**fields):
    print(json.dumps(dict(kind=kind,**fields)),flush=True)

def launch():
    if os.getuid()==0:
        raise RuntimeError('Runner must be unprivileged')
    profile=json.loads((ROOT/'profile.json').read_text())
    kernel=next((BASE/'boot').glob('vmlinuz-*'))
    qemu=BASE/'usr/bin/qemu-system-x86_64'
    bios=BASE/'usr/share/seabios/bios-256k.bin'
    initrd=ROOT/'guest.cpio'
    for path in [kernel,qemu,bios,initrd]:
        with path.open('rb') as f:
            if hashlib.file_digest(f,'sha256').hexdigest()!=profile[path.name]:
                raise RuntimeError('Image verification failed')
    emit('image',value=profile[initrd.name][:16])
    return subprocess.Popen([qemu,'-L',BASE/'usr/share/qemu','-bios',bios,
      '-machine','q35,accel=kvm','-cpu','host','-m','1024','-smp','1',
      '-nodefaults','-no-reboot','-display','none','-nic','none','-monitor','none',
      '-serial','stdio','-kernel',kernel,'-initrd',initrd,'-append','console=ttyS0 quiet panic=1'],
      cwd=ROOT,env=dict(PATH='/usr/bin:/bin',LD_LIBRARY_PATH=str(BASE/'usr/lib/x86_64-linux-gnu')),
      stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,bufsize=0)

def bridge(p,lease=180):
    deadline=time.monotonic()+lease
    ready=False
    started=time.monotonic()
    remote=local=b''
    total=0
    while time.monotonic()<deadline:
        if not ready and time.monotonic()-started>16:
            raise RuntimeError('Guest boot timed out')
        for fd in select.select([0,p.stdout],[],[],.15)[0]:
            if fd==0:
                data=os.read(0,4096)
                if not data:return
                local+=data
                if len(local)>131072:raise RuntimeError('Input too large')
                while b'\n' in local:
                    line,local=local.split(b'\n',1)
                    m=json.loads(line)
                    if m.get('kind')=='stop':return
                    if ready:
                        msg=memoryview(line+b'\n')
                        while msg:msg=msg[os.write(p.stdin.fileno(),msg):]
            else:
                data=os.read(p.stdout.fileno(),4096)
                if not data:raise RuntimeError('Guest exited unexpectedly')
                remote+=data
                if len(remote)>32768:raise RuntimeError('Invalid guest frame')
                while b'\n' in remote:
                    line,remote=remote.split(b'\n',1)
                    if not line.startswith(b'{'):
                        if not ready:print(line[:250],file=sys.stderr)
                        continue
                    event=json.loads(line)
                    if event['kind']=='ready':ready=True
                    total+=len(event.get('text','').encode())
                    if total>65536:raise RuntimeError('Output limit reached (64 KiB)')
                    emit(**event)
                    if event['kind']=='done':return
    raise RuntimeError('Lease expired')

def session(start=launch,lease=180):
    proc=None
    try:
        with (ROOT/'profile.json').open() as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            try:
                proc=start()
                bridge(proc,lease)
            finally:
                if proc:
                    proc.kill()
                    proc.wait(timeout=4)
                    proc.stdin.close()
                    proc.stdout.close()
    except BlockingIOError:emit('error',message='One local guest is already in use')
    except Exception as e:
        print(str(e),file=sys.stderr)
        emit('error',message=str(e) if isinstance(e,RuntimeError) else 'Launch or transport failed')
    finally:emit('closed',reclaimed=proc is None or proc.poll() is not None)

if __name__=='__main__':session()
