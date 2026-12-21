from pathlib import Path
import subprocess as sp,os,hashlib,shlex,tempfile,concurrent.futures,re
def output(*cmd):return sp.check_output(cmd,text=True)
temp=tempfile.TemporaryDirectory(prefix='cs23431-',dir='/tmp')
root=Path(temp.name)
print('Temporary workspace ready',flush=True)
workspace=Path.cwd()
os.chdir(root)
packages=re.findall(r'^Inst (\S+)',output('apt-get','-s','--no-install-recommends','install','qemu-system-x86'),re.M)
kernel=re.search(r'Depends: (linux-image-\S+)',output('apt-cache','depends','linux-image-virtual'))[1]
packages+=['qemu-system-x86','seabios','qemu-system-data','busybox-static','cpio',kernel]
def fetch(line):
 url,name,size,digest=shlex.split(line)
 if not url.startswith('http://archive.ubuntu.com/ubuntu/'):raise ValueError(url)
 url='https:'+url[5:]
 sp.run(['curl','-fsSL','--max-time','60','--retry','1',url,'-o',name],check=True)
 assert digest=='SHA512:'+hashlib.sha512(Path(name).read_bytes()).hexdigest()
 return name
manifest=output('apt-get','--print-uris','download',*sorted(set(packages)))
Path('manifest').write_text(manifest)
with concurrent.futures.ThreadPoolExecutor(6) as pool:
 for file in pool.map(fetch,manifest.splitlines()):
  sp.run(['dpkg-deb','-x',file,'base'],check=True)
print('Verified package checksums and extracted',len(manifest.splitlines()),'packages')
