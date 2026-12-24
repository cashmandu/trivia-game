"""Talking, two seconds at six pictures a second. The whole person is one painted picture that never changes; only the mouth moves, and once in four seconds the eyes shut.
Everything comes from the pictures there are."""
import sys; sys.path.insert(0,'/tmp/w')
from talk import *
import json
MOUTH6=[0,1,2,1,2,0,1,2,2,1,2,0, 1,2,1,2,2,0,0,1,2,1,2,0]      # shut, half open, open
BLINKS=16
OUT='/tmp/m5/talk/'; os_=__import__('os'); os_.makedirs(OUT,exist_ok=True)
def blinked(name,p):
    """The same picture with its eyes shut: the lids from the front picture that blinks, put where this head sits."""
    who=name.split('-')[0]; f='buyer-blink' if who=='buyer' else who+'-blink'
    if not os_.path.exists(ART+f+'.png'): return None
    b=load(f); base={'buyer':'buyer-grip'}.get(who,who); s=load(base)
    if b.shape!=s.shape or s.shape[0]!=p.shape[0]: return None
    d=(b!=s).any(-1); ys,xs=np.nonzero(d)
    if not len(ys): return None
    y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max(); best=None; a_,b_=s[...,:3].astype(int),p[...,:3].astype(int)
    Y,X=np.mgrid[max(y0-5,0):y1+4,x0-2:x1+3]
    for dy in range(-6,20):
        for dx in range(-14,15):
            yy,xx=Y+dy,X+dx
            if yy.min()<0 or yy.max()>=p.shape[0] or xx.min()<0 or xx.max()>=p.shape[1]: continue
            e=np.abs(a_[Y,X]-b_[yy,xx]).sum(-1).mean()
            if best is None or e<best[0]: best=(e,dx,dy)
    e,dx,dy=best; o=p.copy(); o[ys+dy,xs+dx]=b[ys,xs]; return (o,round(e),dx,dy)
if __name__=='__main__':
    rows=[]; bad=[]
    for n in ['baron','baroness']+JOBS:
        o,s=both(n); body=o.copy(); diff=(o!=s).any(-1); ys,xs=np.nonzero(diff); box=(xs.min(),ys.min(),xs.max(),ys.max()) if len(ys) else None
        out_=((o[...,3]>0)^(s[...,3]>0)).sum(); h=halves(o,s); bl=blinked(n,s); print(n,'mouth',box,diff.sum(),'outline',out_,'blink',None if bl is None else bl[1:])
        rows.append((n,o,h,s,None if bl is None else bl[0]))
    import pickle; pickle.dump(rows,open('/tmp/m5/talk.pkl','wb'))
    cells=[]
    for n,o,h,s,b in rows:
        for f in (o,h,s,b if b is not None else np.zeros_like(o)): top=np.flatnonzero(f[...,3].any(1)); t=top[0] if len(top) else 0; c=f[t:t+34]; X=np.flatnonzero(c[:20,:,3].any(0)); x=int((X[0]+X[-1])//2) if len(X) else 20; q=np.zeros((34,34,4),np.uint8); g=c[:,max(x-17,0):x+17]; q[:g.shape[0],:g.shape[1]]=g; cells.append(q)
    show([cells[i:i+12] for i in range(0,len(cells),12)],'/tmp/m5/heads.png',4)
    good={'concierge-talk','admirer-talk','dealer-bow','captain-raise','guard-talk','guard-palm','valet-talk'}
    for n,o,h,s,b in rows:
        for f in (o,h): m=(f[...,3]>0)!=(s[...,3]>0); f[m]=s[m]
        file={'baron':'guest-man-42-quarter-speaking','baroness':'guest-woman-23-quarter-speaking'}.get(n,n if n.endswith('-talk') else n+'-talk')
        fs=[(s,h,o)[k] for k in (MOUTH6 if n in good else MOUTH6[:12])]
        if n in good: fs[BLINKS+1]=b
        al={f[...,3].tobytes() for f in fs}; assert len(al)==1,n
        Image.fromarray(np.concatenate(fs,1)).save(OUT+file+'.png')
