from pathlib import Path
import subprocess,sys
if sys.platform!='linux': raise SystemExit('Use Ubuntu 24.04 on WSL for this local probe.')
folder=Path(__file__).resolve().parent
for part in ('kvm_check.py','fetch_guest.py','boot_guest.py'):
 script=folder/part
 exec(compile(script.read_text(),str(script),'exec'))
