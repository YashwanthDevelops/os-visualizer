"""Run in WSL after provisioning. The failure cases use no student input."""
import contextlib,io,json,os,subprocess,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'services/runner'))
import session

def scenario(start,lease):
    out=io.StringIO()
    with contextlib.redirect_stdout(out):
        session.session(start,lease)
    messages=[json.loads(line) for line in out.getvalue().splitlines()]
    assert messages[-1]==dict(kind='closed',reclaimed=True)
    return messages

def failed():
    raise FileNotFoundError('Test missing image')
assert scenario(failed,3)[0]['message']=='Launch or transport failed'
def child():
    return subprocess.Popen(['/bin/sleep','20'],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
assert scenario(child,0)[0]['message']=='Lease expired'
print('Launch failure and expired lease cleanup passed')
