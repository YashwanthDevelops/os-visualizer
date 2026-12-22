"""Runs only inside the disposable guest. Batch output and PTY are separate modes."""
import json, os, pty, resource, select, signal, subprocess, termios, time

def emit(kind,**fields):
    print(json.dumps(dict(kind=kind,**fields)),flush=True)

def drop():
    os.setgroups([])
    os.setgid(1000)
    os.setuid(1000)
    for key,n in [(resource.RLIMIT_NOFILE,64),(resource.RLIMIT_NPROC,24),(resource.RLIMIT_FSIZE,8388608),(resource.RLIMIT_AS,384<<20),(resource.RLIMIT_CPU,20)]:
        resource.setrlimit(key,(n,n))

env=dict(HOME='/work',TERM='xterm',PATH='/usr/bin:/bin',PS1='student@l05:$ ')
def batch(cmd,stage,timeout):
    emit('state',value=stage)
    p=subprocess.Popen(cmd,env=env,start_new_session=True,preexec_fn=drop,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    sources={p.stdout:'stdout',p.stderr:'stderr'}
    deadline=time.monotonic()+timeout
    while sources or p.poll() is None:
        if time.monotonic()>deadline:
            os.killpg(p.pid,signal.SIGKILL)
            emit('error',message=stage+' timed out')
            return False
        for f in select.select(list(sources),[],[],.04)[0]:
            data=os.read(f.fileno(),1024)
            if not data:
                del sources[f]
            else:
                emit(sources[f],text=data.decode(errors='replace'))
    emit('exit',stage=stage,code=p.wait())
    return p.returncode==0

def terminal():
    pid,fd=pty.fork()
    if not pid:
        drop()
        os.execve('/bin/sh',['sh','-i'],env)
    emit('state',value='Terminal')
    pending=b''
    while True:
        ready=[0] if b'\n' in pending else select.select([0,fd],[],[])[0]
        if fd in ready:
            try: data=os.read(fd,1024)
            except OSError: break
            if not data: break
            emit('pty',text=data.decode(errors='replace'))
        if 0 in ready:
            if b'\n' not in pending:
                data=os.read(0,4096)
                if not data:break
                pending+=data
                if b'\n' not in pending:continue
            line,pending=pending.split(b'\n',1)
            msg=json.loads(line)
            if msg['kind']=='resize':
                termios.tcsetwinsize(fd,(msg['rows'],msg['cols']))
            elif msg['kind']=='input':
                os.write(fd,msg['text'].encode())
            elif msg['kind']=='interrupt':
                os.write(fd,b'\x03')
    emit('exit',stage='Terminal',code=os.waitstatus_to_exitcode(os.waitpid(pid,0)[1]))

os.chdir('/work')
emit('ready',kernel=os.uname().release,gcc=subprocess.check_output(['gcc','-dumpfullversion'],text=True).strip())
job=json.loads(input())
if job['mode']=='probe':
    # Fixed readiness probe for the operator. No user input reaches cron.
    os.makedirs('/var/run',exist_ok=True)
    os.makedirs('/var/spool/cron/crontabs',exist_ok=True)
    os.makedirs('/etc/cron.d',exist_ok=True)
    os.makedirs('/run',exist_ok=True)
    with open('/etc/crontab','w') as f:
        f.write('@reboot student /bin/date > /work/startup\n')
    import socket
    logs=socket.socket(socket.AF_UNIX,socket.SOCK_DGRAM)
    logs.bind('/dev/log')
    logs.setblocking(False)
    cron=subprocess.Popen(['/usr/sbin/cron','-f'])
    for _ in range(30):
        if cron.poll()!=None or os.path.isfile('startup') and os.path.getsize('startup')>0:break
        time.sleep(.08)
    emit('daemon',status=cron.poll(),files=os.listdir('/var/run'))
    while select.select([logs],[],[],0)[0]:
        emit('log',text=logs.recv(1024).decode(errors='replace'))
    cron.terminate()
    cron.wait()
    emit('probe',boot=open('/proc/sys/kernel/random/boot_id').read().strip(),
         clean=not os.path.exists('marker'),
         cron=os.path.exists('/usr/sbin/cron'),startup=os.path.isfile('startup') and os.path.getsize('startup')>0,
         headers=os.path.exists('/lib/modules/'+os.uname().release+'/build'),
         rpmClient=os.path.exists('/bin/rpm'),rpmBuild=os.path.exists('/usr/bin/rpmbuild'),
         disk=os.path.exists('/dev/vda') or os.path.exists('/dev/sda'))
    open('marker','w').close()
else:
    with open('scheduler.c','w') as f:
        f.write(job['source'])
    os.chown('scheduler.c',1000,1000)
    if job['mode']=='terminal':
        terminal()
    elif batch(['gcc','-static','-std=c11','-Wall','scheduler.c','-o','scheduler'],'Compile',10):
        batch(['./scheduler'],'Run',3)
emit('done')
