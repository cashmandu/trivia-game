"""python audit.py <repo> <who>...: colours and build of every picture of someone against the standing one. Prints what is off."""
import sys,glob,os,re,numpy as np
from PIL import Image
from colorsys import rgb_to_hsv
repo=sys.argv[1]; F={}
for s in glob.glob(repo+'/scenarios/*/stage.json'):
    for m in re.finditer(r'"art":\s*"art/([^"]+)\.png",\s*"frames":\s*(\d+)',open(s).read()): F[m[1]]=int(m[2])
A=repo+'/scenarios/gala/art/'
def lab(c):
    c=np.asarray(c,float)/255; c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92); X=c@np.array([[.4124,.2126,.0193],[.3576,.7152,.1192],[.1805,.0722,.9505]])/np.array([.9505,1,1.089])
    f=np.where(X>.008856,np.cbrt(X),7.787*X+16/116); return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def hsv(p):
    p=p.astype(float)/255; mx=p.max(-1); mn=p.min(-1); d=mx-mn+1e-9; r,g,b=p[...,0],p[...,1],p[...,2]
    h=np.where(mx==r,(g-b)/d%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60; return h,d/(mx+1e-9),mx
def look(a):
    on=a[...,3]>127; ys=np.flatnonzero(on.any(1)); top,bot=ys[0],ys[-1]; H=bot-top+1; hh=round(H*.145)
    h,s,v=hsv(a[...,:3]); L=lab(a[...,:3]); head=np.zeros_like(on); head[top:top+hh]=1; head&=on
    skin=on&(h>5)&(h<42)&(s>.22)&(s<.75)&(v>.45)
    hair=np.zeros_like(on); hair[top:top+max(3,round(H*.035))]=1; hair&=on
    bodyrows=np.zeros_like(on); bodyrows[top+round(H*.24):top+round(H*.46)]=1; cloth=bodyrows&on&~skin
    legs=np.zeros_like(on); legs[top+round(H*.62):top+round(H*.9)]=1; legs&=on
    med=lambda m:np.median(L[m],0) if m.sum()>8 else None
    hw=on[top+round(H*.05):top+round(H*.10)].sum(1).mean(); sh=on[top+round(H*.2):top+round(H*.24)].sum(1).mean()
    return dict(skin=med(skin&head),hair=med(hair),top=med(cloth),legs=med(legs)),dict(H=H,head=hw,shoulder=sh)
for who in sys.argv[2:]:
    fs=[f for f in sorted(os.listdir(A)) if f.endswith('.png') and (f==who+'.png' or f.startswith(who+'-'))]; base=None
    fs.sort(key=lambda f:f!=who+'.png'); print('==',who)
    for f in fs:
        i=np.array(Image.open(A+f).convert('RGBA')); n=F.get(f[:-4],1); w=i.shape[1]//n
        c,b=look(i[:,:w]); 
        if base is None: base=(c,b); print('  stand',{k:None if v is None else v.round().astype(int).tolist() for k,v in c.items()},{k:round(float(v),1) for k,v in b.items()}); continue
        d={k:(None if c[k] is None or base[0][k] is None else round(float(np.linalg.norm(c[k]-base[0][k])),1)) for k in c}
        flag=[k for k,v in d.items() if v is not None and v>(8 if k!='skin' else 7)]
        print('  %-26s'%f[len(who)+1:-4],' '.join('%s %5s'%(k,d[k]) for k in d),'| H %d head %.0f sh %.0f'%(b['H'],b['head'],b['shoulder']),'  <<< '+','.join(flag) if flag else '')
