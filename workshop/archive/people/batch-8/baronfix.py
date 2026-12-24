"""The baron's jacket has no black patches and no pocket square on the lapel: python baronfix.py <art folder with the old pictures> <finished pictures>"""
import sys,os,numpy as np
from PIL import Image
A,F=sys.argv[1:3]; rd=lambda p: np.array(Image.open(p).convert('RGBA')).astype(int)
def widen(a,w): p=w-a.shape[1]; return np.pad(a,((0,0),(p//2,p-p//2),(0,0)))
teal=lambda a:(a[...,3]>0)&(a[...,1]-a[...,0]>18)&(a[...,2]-a[...,0]>18)
black=lambda a:(a[...,3]>0)&(a[...,:3].max(-1)<50)&(a[...,:3].max(-1)-a[...,:3].min(-1)<18)
b=rd(f'{A}/guest-man-42-quarter.png')
for n in ('watch','aside','laugh'):
    p=f'{F}/guest-man-42-quarter-{n}.png'; p=p if os.path.exists(p) else f'{A}/guest-man-42-quarter-{n}.png'
    a=rd(p); B=widen(b,a.shape[1]); y,x=np.indices(a.shape[:2]); grey=(np.abs(a[...,:3]-[0x70,0x6f,0x72]).sum(-1)<6)&(y>28)&(y<38)&(x<35+(a.shape[1]-74)//2)
    bad=(grey|black(a)&(y>25)&(y<80))&teal(B); near=black(a)&~bad&(y>25)&(y<34)&(x>42+(a.shape[1]-74)//2)
    c=a.copy(); c[bad]=B[bad]
    for i,j in zip(*np.nonzero(grey&~bad|near)):   # nothing of the resting picture there: the nearest cloth in the same row
        t=np.nonzero(teal(c)[i])[0]; c[i,j]=c[i,t[np.abs(t-j).argmin()]]
    k=int((c!=a).any(-1).sum()); print(n,a.shape,'changed',k)
    if k: Image.fromarray(c.astype(np.uint8)).save(f'{F}/guest-man-42-quarter-{n}.png')
