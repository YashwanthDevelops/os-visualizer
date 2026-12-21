import shutil,time
root.chmod(0o755)
base=root/'base'
def locate(pattern):
 return next(base.rglob(pattern))
qemu=locate('qemu-system-x86_64')
env=dict(PATH='/usr/bin:/bin',LD_LIBRARY_PATH=str(base/'usr/lib/x86_64-linux-gnu'))
kernelpath=locate('vmlinuz-*')
kernelpath.chmod(0o644)
init=root/'initramfs'
init.mkdir()
for d in ('bin','dev','proc','sys','tmp'):(init/d).mkdir()
shutil.copy(locate('busybox'),init/'bin/busybox')
(init/'init').write_text("""#!/bin/busybox sh
B=/bin/busybox
$B mount -t proc proc /proc
$B mount -t sysfs sysfs /sys
$B mount -t devtmpfs dev /dev
echo GUEST_READY
$B uname -r
if [ -f /tmp/marker ]; then echo BAD_STATE; else echo CLEAN_START; fi
echo OK >/tmp/marker
$B cat /tmp/marker
echo GUEST_SHUTDOWN
$B poweroff -f
""")
(init/'init').chmod(0o755)
with open(root/'boot.cpio','wb') as f:
 sp.run([locate('cpio'),'-o','-H','newc'],cwd=init,input=''.join(str(a.relative_to(init))+'\n' for a in init.rglob('*')).encode(),stdout=f,check=True)
cmd=['setpriv','--reuid=65534','--regid=65534','--groups='+str(os.stat('/dev/kvm').st_gid),'--no-new-privs',qemu,'-L',base/'usr/share/qemu','-bios',locate('bios-256k.bin'),'-machine','q35,accel=kvm','-cpu','host','-m','512','-smp','1','-nodefaults','-no-reboot','-display','none','-nic','none','-serial','stdio','-kernel',kernelpath,'-initrd',root/'boot.cpio','-append','console=ttyS0 quiet panic=1']
print(sp.check_output([qemu,'--version'],env=env,text=True))
for i in range(2):
 start=time.monotonic()
 r=sp.run(cmd,text=True,stdout=sp.PIPE,stderr=sp.STDOUT,timeout=35,env=env)
 print(i+1,round(time.monotonic()-start,2),r.returncode,r.stdout[-1500:],flush=True)
 assert 'Power down' in r.stdout and r.returncode==0 and 'CLEAN_START' in r.stdout and 'GUEST_SHUTDOWN' in r.stdout
os.chdir(workspace)
temp.cleanup()
assert not root.exists()
print('PASS: both boots clean, both guests exited, temporary images removed')
