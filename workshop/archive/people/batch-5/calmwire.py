"""python calmwire.py <repo>: talking pictures in which only the mouth and eyes move, and no pieced-together pictures between poses. Safe to run again."""
import sys,re,json,os,shutil
from PIL import Image
repo=sys.argv[1]; S=repo+'/scenarios/gala/'; T='/tmp/m5/talk/'
KEEP={'art/delegation-finland-turning.png'}
frames={}
for f in os.listdir(T): 
    shutil.copy(T+f,S+'art/'+f)
W={}
def width(f):
    from glob import glob
    b=re.sub(r'-(talk|speaking)$','',f[:-4]); p='/tmp/base/scenarios/gala/art/'+b+'.png'
    i=Image.open(p) if os.path.exists(p) else None; return i.width if i else None
def fix(o):
    if isinstance(o,list): [fix(v) for v in o]
    elif isinstance(o,dict):
        a=o.get('art')
        if isinstance(a,str) and a[4:] in os.listdir(T): w=width(a[4:]); o['frames']=Image.open(T+a[4:]).width//w; o['framesPerSecond']=6
        o.pop('loose',None)
        if 'changes' in o:
            o['changes']=[c for c in o['changes'] if c['art'] in KEEP]
            if not o['changes']: del o['changes']
        for v in o.values(): fix(v)
p=S+'stage.json'; L=open(p).read().split('\n'); n=0
for i,l in enumerate(L):
    m=re.match(r'^(\s*)"([^"]+)": (\{.*\})(,?)$',l)
    if not m or not re.search(r'-talk|-speaking|"changes"|"loose"',l): continue
    t=json.loads(m[3]); old=json.dumps(t); fix(t)
    if json.dumps(t)!=old: L[i]=m[1]+json.dumps(m[2],ensure_ascii=False)+': '+json.dumps(t,ensure_ascii=False)+m[4]; n+=1
s='\n'.join(L); json.loads(s); open(p,'w').write(s); print(n,'lines')
gone=[f for f in os.listdir(S+'art') if '-to-' in f and f[:-4]+'.png' and ('art/'+f) not in s]; allf=''.join(open(os.path.join(d,f)).read() for d,_,fs in os.walk(repo+'/scenarios') for f in fs if f.endswith('.json'))
gone=[f for f in gone if f not in allf]; print(len(gone),gone[:6]); [os.remove(S+'art/'+f) for f in gone]
