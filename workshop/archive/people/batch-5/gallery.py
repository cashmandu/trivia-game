"""python3 gallery.py <repo>: the gallery guard talks with one still body, like everyone else. Run it once, on a game
that has calm-people.patch and still has his talking strips of 24 pictures, in whatever colours they are.
His mouths come from his own talking pictures. His poses stay as they were painted. Walks go from 16 pictures to 8,
the pieced pictures between poses go, and stage.json and the art README say so."""
from PIL import Image
import numpy as np,sys,json,re,os
G=sys.argv[1]+'/scenarios/gala/'; A=G+'art/gallery-guard'
L=lambda n:np.array(Image.open(A+n+'.png').convert('RGBA'))
S=lambda n,o:Image.fromarray(np.concatenate(o,1)).save(A+n+'.png')
s=L('-reach-talk'); assert s.shape[1]==94*24,'already done'
shut,half,open_=[s[:,i*94:(i+1)*94] for i in range(3)]; head=L('-reach')
Y,X=(20,25),(41,54) # moustache and mouth
def at(p):
    """How far this picture's head sits from the one the mouths come from."""
    a,b=head[...,:3].astype(int),p[...,:3].astype(int)
    return min((np.abs(a[8:20,38:56]-b[8+dy:20+dy,38+dx:56+dx]).mean(),dx,dy) for dy in range(-8,9) for dx in range(-14,15))[1:]
def mouths(p):
    dx,dy=at(p); out=[]
    for m in (shut,half,open_):
        o=p.copy(); o[Y[0]+dy:Y[1]+dy,X[0]+dx:X[1]+dx]=m[slice(*Y),slice(*X)]; edge=(o[...,3]>0)!=(p[...,3]>0); o[edge]=p[edge]; out.append(o)
    return out
for n in ('','-palm','-reach'): S(n+'-talk',mouths(L(n)))
for n in ('-walk','-cross','-leave'): x=L(n); w=x.shape[1]//16; S(n,[x[:,i*w:(i+1)*w] for i in range(0,16,2)])
for n in ('-to-palm','-to-reach'): os.remove(A+n+'.png')
p=G+'stage.json'; T=open(p).read().split('\n')
talk=lambda n:{'art':f'art/gallery-guard{n}-talk.png','frames':3,'order':[0,1,2,1,2,0,1,2,2,1,2,0],'framesPerSecond':6}
for i,l in enumerate(T):
    m=re.match(r'^(\s*)"gallery guard": (\{"label.*\})(,?)$',l)
    if not m: continue
    t=json.loads(m[2]); t.pop('changes',None); K=t['looks']; K['talk']=talk(''); K['palm']['talk']=talk('-palm'); K['reach']['talk']=talk('-reach')
    for k in ('walk','cross','leave'): K[k]['frames']=8
    T[i]=m[1]+'"gallery guard": '+json.dumps(t,ensure_ascii=False)+m[3]
open(p,'w').write('\n'.join(T))
p=G+'art/README.md'; T=[]
for l in open(p).read().split('\n'):
    if l.startswith('| `gallery-guard-to-'): continue
    if l.startswith('| `gallery-guard'): l=l.replace('a strip of 24','a strip of 3').replace('a strip of 16','a strip of 8')
    T.append(l)
open(p,'w').write('\n'.join(T))
