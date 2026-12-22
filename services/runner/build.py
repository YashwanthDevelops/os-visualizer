"""Build the local L05 initramfs from Ubuntu 24.04 system packages."""
from pathlib import Path
import hashlib, json, os, re, shutil, subprocess, tempfile

here=Path(__file__).resolve().parent
root=Path('/var/cache/os-visualizer-l05')
base=root/'base'
kernel=next((base/'boot').glob('vmlinuz-*'))
kernel.chmod(0o644)
def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()
def install(src,dst):
    dst.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy(src,dst)
def binary(src,dst=None):
    install(src,image/(dst or src).lstrip('/'))
    for lib in re.findall(r'(/[^ ]+) \(0x',subprocess.check_output(['ldd',src],text=True)):
        install(lib,image/lib[1:])

with tempfile.TemporaryDirectory(dir=root) as tmp:
    image=Path(tmp)
    for d in ('dev','proc','sys','tmp','work','bin','etc'):
        (image/d).mkdir()
    install(next(base.rglob('busybox')),image/'bin/busybox')
    binary('/usr/sbin/cron')
    binary('/usr/lib/x86_64-linux-gnu/security/pam_unix.so')
    binary('/usr/lib/x86_64-linux-gnu/security/pam_deny.so')
    (image/'etc/pam.d').mkdir()
    (image/'etc/pam.d/other').write_text(''.join(k+' required /usr/lib/x86_64-linux-gnu/security/pam_deny.so\n' for k in ('auth','account','password','session')))
    (image/'etc/pam.d/cron').write_text('auth required /usr/lib/x86_64-linux-gnu/security/pam_unix.so\naccount required /usr/lib/x86_64-linux-gnu/security/pam_unix.so\nsession required /usr/lib/x86_64-linux-gnu/security/pam_unix.so\n')
    for tool in ['gcc','as','ld','python3.12']:
        binary('/usr/bin/'+tool)
    gcc='/usr/lib/gcc/x86_64-linux-gnu/13/'
    for tool in ('cc1','collect2','lto-wrapper','liblto_plugin.so'):
        binary('/usr/libexec/gcc/x86_64-linux-gnu/13/'+tool)
    for pattern in ['*.o','libgcc*.a']:
        for f in Path(gcc).glob(pattern):
            install(f,image/f.relative_to('/'))
    for pat in ['crt*.o','libc.a','libm.a','libm-*.a','libmvec.a','libpthread.a','libdl.a','librt.a']:
        for f in Path('/usr/lib/x86_64-linux-gnu').glob(pat):
            install(f,image/f.relative_to('/'))
    for folder in (gcc+'include','/usr/include','/usr/lib/python3.12'):
        shutil.copytree(folder,image/folder[1:],symlinks=True,ignore=shutil.ignore_patterns('__pycache__','test','node*','boost','c++','llvm*'))
    for lib in ('_posixsubprocess','select','termios','fcntl','math','_struct','binascii','_socket','_heapq'):
        for f in Path('/usr/lib/python3.12/lib-dynload').glob(lib+'.*.so'):
            binary(str(f))
    (image/'etc/passwd').write_text('root:x:0:0:root:/:/bin/sh\nstudent:!:1000:1000:Student:/work:/bin/sh\n')
    (image/'etc/group').write_text('root:x:0:\ncrontab:x:105:\nstudent:x:1000:\n')
    install(here.parent/'guest/agent.py',image/'agent.py')
    (image/'init').write_text("""#!/bin/busybox sh
export PATH=/usr/bin:/bin
B=/bin/busybox
$B mount -t proc proc /proc
$B mount -t sysfs sysfs /sys
$B mount -t devtmpfs dev /dev
$B mkdir -p /dev/pts
$B mount -t devpts devpts /dev/pts
$B --install -s /bin
chmod 1777 /tmp
chown 1000:1000 /work
stty raw -echo </dev/ttyS0
/usr/bin/python3.12 -IB /agent.py </dev/ttyS0 >/dev/ttyS0 2>/dev/console
poweroff -f
""")
    (image/'init').chmod(0o755)
    with (root/'guest.tmp').open('wb') as out:
        subprocess.run([next(base.rglob('cpio')),'-o','-H','newc'],input=''.join(str(f.relative_to(image))+'\n' for f in image.rglob('*')).encode(),cwd=image,stdout=out,check=True)
    (root/'guest.tmp').replace(root/'guest.cpio')
files=[kernel,root/'guest.cpio',next(base.rglob('bios-256k.bin')),next(base.rglob('qemu-system-x86_64'))]
profile={f.name:digest(f) for f in files}
(root/'profile.json').write_text(json.dumps(profile))
print(profile, (root/'guest.cpio').stat().st_size)



for name in ('start.sh','session.py'):
    target=root/name
    target.write_text((here/name).read_text(encoding='utf-8-sig'))
    target.chmod(0o644)
