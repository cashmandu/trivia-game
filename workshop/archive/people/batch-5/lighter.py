"""python lighter.py <repo>: every picture is stored once. Talking strips keep each different mouth
once and say in which `order` they show; walking strips go from 16 pictures to 8, because the screen
shows only six to nine of them in the time two steps take. Safe to run again."""
import sys,json,re,os,numpy as np
from PIL import Image
repo=sys.argv[1]; S=repo+'/scenarios/gala/'; done={}
def strip(a,n):
    i=np.array(Image.open(S+a).convert('RGBA')); w=i.shape[1]//n; assert w*n==i.shape[1],a; return [i[:,k*w:(k+1)*w] for k in range(n)]
def save(a,f): Image.fromarray(np.concatenate(f,1)).save(S+a)
def fix(o):
    if isinstance(o,list): return [fix(v) for v in o]
    if not isinstance(o,dict): return o
    a=o.get('art'); o={k:fix(v) for k,v in o.items()}
    if isinstance(a,str) and a.startswith('art/') and a not in('art/crocodile-walk.png',):
        if o.get('steps') and o.get('frames')==16:
            if a not in done: save(a,strip(a,16)[::2]); done[a]=8
            o['frames']=8
        elif re.search(r'-(talk|speaking)\.png$',a) and o.get('frames',1)>4 and 'order' not in o:
            if a not in done:
                f=strip(a,o['frames']); one=[]; order=[]
                for p in f:
                    k=next((i for i,q in enumerate(one) if (p==q).all()),None)
                    if k is None: k=len(one); one.append(p)
                    order.append(k)
                n=next(n for n in range(1,len(order)+1) if len(order)%n==0 and order[:n]*(len(order)//n)==order) # it may repeat
                save(a,one); done[a]=(len(one),order[:n])
            o['frames'],o['order']=done[a]
            o={k:o[k] for k in ['art','frames','order','framesPerSecond',*[k for k in o if k not in('art','frames','order','framesPerSecond')]] if k in o}
    return o
p=S+'stage.json'; L=open(p).read().split('\n'); n=0
for i,l in enumerate(L):
    m=re.match(r'^(\s*)"([^"]+)": (\{.*\})(,?)$',l)
    if not m or '"frames"' not in l: continue
    t=json.loads(m[3]); u=fix(t)
    if t!=u: L[i]=m[1]+json.dumps(m[2],ensure_ascii=False)+': '+json.dumps(u,ensure_ascii=False)+m[4]; n+=1
s='\n'.join(L); json.loads(s); open(p,'w').write(s)
f=S+'art/README.md'; r=open(f).read()
for a,v in done.items():
    b=a[4:-4]; k,t=(v[0],'talking') if isinstance(v,tuple) else (v,'')
    r=re.sub(r'(\| `%s`[^\n]*?a strip of )\d+'%re.escape(b),lambda m:m[1]+str(k),r)
open(f,'w').write(r); print(n,'lines',{k[4:-4]:(v if isinstance(v,int) else v[0]) for k,v in done.items()})
