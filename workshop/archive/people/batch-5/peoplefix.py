"""python peoplefix.py <repo>: the same person in every picture. Everything is taken from the person's own pictures.
Run once on the pictures as they came (before locking) and once on the finished ones; a second run changes nothing."""
import sys,os,re,glob,json,numpy as np
from PIL import Image
from scipy import ndimage as N
repo=sys.argv[1]; A=repo+'/scenarios/gala/art/'; F={}
for s in glob.glob(repo+'/scenarios/gala/stage.json'):
    for m in re.finditer(r'"art":\s*"art/([^"]+)\.png",\s*"frames":\s*(\d+)',open(s).read()): F[m[1]]=int(m[2])
rd=lambda n:np.array(Image.open(A+n+'.png').convert('RGBA'))
log=[]
def wr(n,a,old,why):
    d=int((a!=old).any(-1).sum())
    if d: Image.fromarray(a).save(A+n+'.png'); log.append(f'{n}: {why} ({d} pixels)')
def frames(n):
    a=rd(n); k=F.get(n,1); w=a.shape[1]//k; return [a[:,i*w:(i+1)*w].copy() for i in range(k)]
def put(n,fs,why): old=rd(n); wr(n,np.concatenate(fs,1),old,why)
def names(who): return sorted(f[:-4] for f in os.listdir(A) if f.endswith('.png') and (f==who+'.png' or f.startswith(who+'-')))
op=lambda a:a[...,3]>127
def near(a,bad,good):
    """Fills `bad` with the colour of the closest `good` pixel."""
    _,(iy,ix)=N.distance_transform_edt(~good,return_indices=True); a[bad]=a[iy[bad],ix[bad]]; a[bad,3]=255
# 1. The captain's collar: half of it had gone with the white background, so the room showed through his shirt.
C=[(24,28,'dea88f'),(24,29,'9a6f5d')]
def collar():
    b=rd('captain-badge'); s=rd('captain'); best=min(((np.abs(s[36:60,26:46,:3].astype(int)-b[36+dy:60+dy,26+dx:46+dx,:3]).mean(),dx,dy) for dx in range(-4,5) for dy in range(-3,4))); _,dx,dy=best
    H,W=s.shape[:2]; patch=np.zeros_like(s); Y,X=slice(23,36),slice(27,35); patch[Y,X]=b[23+dy:36+dy,27+dx:35+dx]
    head=lambda a:a[...,:3].astype(int)
    for n in names('captain'):
        if re.search('cross|leave|side|back|run|point|sigh|radio|raise|badge|quarter',n): continue
        fs=frames(n); hit=0
        for f in fs:
            # where the lapels sit in this picture
            e,ox,oy=min((np.abs(head(s)[38:56,20:48]-head(f)[38+q:56+q,20+p:48+p]).mean(),p,q) for p in range(-9,10) for q in range(-5,6) if 0<=20+p and 48+p<=f.shape[1])
            if e>12: continue
            for y in range(23,36):
                for x in range(27,35):
                    if op(patch)[y,x] and not op(f)[y+oy,x+ox]: f[y+oy,x+ox]=patch[y,x]; hit+=1
        if hit: put(n,fs,'the shirt collar that was see-through')
    white,shade=[0xef,0xe8,0xdb,255],[0xbd,0xb4,0xa8,255]
    for n in ('captain-leave',):
        fs=frames(n)
        for f in fs:
            l,c=N.label(~op(f))
            for z in range(1,c+1):
                q=l==z; ys,xs=np.nonzero(q)
                if q.sum()<=16 and ys.max()<26 and ys.max()-ys.min()<=2: f[q]=white; f[ys.max(),xs[ys==ys.max()]]=shade
        put(n,fs,'the white collar at his neck')
# The lapels of the talking captain were a flutter of single pixels: each takes the middle shade of its neighbours.
def chest():
    if 'captain-talk' not in names('captain'): return
    fs=frames('captain-talk'); f0=fs[0]; c=f0[...,:3].astype(int); l=c.sum(-1); ok=op(f0)&(c.max(-1)<100); new=[]
    for y in range(34,50):
        for x in range(27,44):
            if not ok[y,x]: continue
            w=sorted((l[j,i],j,i) for j in range(y-1,y+2) for i in range(x-1,x+2) if ok[j,i])
            if len(w)>=7: _,j,i=w[len(w)//2]; new.append((y,x,f0[j,i].copy()))
    first=f0.copy()
    for f in fs:
        for y,x,v in new:
            if (f[y,x]==first[y,x]).all(): f[y,x]=v
    put('captain-talk',fs,'calm lapels')
# 2. Pinholes in people, and scraps of the white paper they were painted on.
def specks():
    for who in ('admirer','auctioneer','buyer','captain','curator','dealer','valet','guard','concierge','delegation-denmark','delegation-finland','delegation-norway','delegation-sweden'):
        for n in names(who):
            if re.search('picture|fist|^curator-palm$',n): continue
            fs=frames(n)
            for f in fs:
                on=op(f); l,c=N.label(~on)
                for z in range(1,c+1):
                    q=l==z
                    if q.sum()<=5 and not (q[0].any() or q[-1].any() or q[:,0].any() or q[:,-1].any()): near(f,q,on)
                on=op(f); c_=f[...,:3].astype(int); light=on&(c_.min(-1)>118)&(c_.max(-1)-c_.min(-1)<34); l,c=N.label(light,np.ones((3,3))); H=f.shape[0]
                for z in range(1,c+1):
                    q=l==z; s=int(q.sum())
                    if s>20: continue
                    ys,xs=np.nonzero(q); y=ys.min()/H; ring=N.binary_dilation(q,np.ones((3,3)))&~q; R=c_[ring&on]
                    if not len(R): continue
                    dark=((R.max(-1)<112).sum()+(~on[ring]).sum())/ring.sum(); cloth=((R.max(-1)<180)&((R.max(-1)-R.min(-1)>60))).mean()
                    gap=.31<y<.5 and s<=(12 if who in ("captain","curator") else 6) and dark>.8
                    hair=who=='valet' and y<.2 and s<=3 and (~on[ring]).any() and (R.max(-1)<112).any()
                    knee=n=='valet-knees' and .3<y<.55 and (R[:,0]-R[:,2]>60).mean()+(~on[ring]).mean()>.7
                    if gap or hair or knee:
                        good=on&~light&(c_.max(-1)<(255 if knee else 125)); near(f,q,good)
            put(n,fs,'pinholes and white scraps')
# 3. The buyer: the flower and the pocket square stay on his left, also when he runs the other way.
def bolt():
    a=rd('buyer-bolt'); old=a.copy(); c=a[...,:3].astype(int); red=op(a)&(c[...,0]>110)&(c[...,0]-c[...,1]>70)&(c[...,0]-c[...,2]>60)&(c[...,1]<100); red[:36]=0; red[50:]=0; red[:,:43]=0; red[:,53:]=0
    if red.sum()<12: return
    flower=N.binary_dilation(red)&op(a)&(c.sum(-1)<430); flower|=red; sq=op(a)&(c.max(-1)<80); m=np.zeros_like(sq); m[45:51,43:51]=1; sq&=m; sq2=N.binary_dilation(sq)&(c.sum(-1)<430)&m|sq
    got=[(y,x,a[y,x].copy()) for q in (flower,sq2) for y,x in zip(*np.nonzero(q))]; spot=op(a)&(c[...,0]-c[...,2]>50)&(c[...,0]>150); spot[:36]=0; spot[52:]=0; spot[:,:43]=0; spot[:,53:]=0; bad=flower|sq2|spot; near(a,bad,op(a)&~N.binary_dilation(bad)&(c.min(-1)>120))
    x0=min(x for _,x,_ in got); x1=max(x for _,x,_ in got)
    for y,x,v in got: a[y+1,66+(x1-x)]=v          # turned over, as the light still comes from the same side
    wr('buyer-bolt',a,old,'flower and pocket square on his left')
def surrender():
    a=rd('buyer-surrender'); old=a.copy(); s=rd('buyer'); t=s[40:60,34:44][...,:3].reshape(-1,3); t=t[t.min(1)>225]; v,k=np.unique(t,axis=0,return_counts=True); cream=v[k.argmax()]
    c=a[...,:3].astype(int); m=op(a)&(c.min(-1)>226)&(c[...,2]>=c[...,1]-4); a[m,:3]=cream; wr('buyer-surrender',a,old,'the shirt in the cream of his other pictures')
# 4. The case the captain takes is the buyer's own.
def case():
    a=rd('captain-grip'); old=a.copy(); b=rd('buyer-grip'); s=rd('captain'); c=b[...,:3].astype(int); gold=op(b)&(c[...,0]-c[...,2]>28)&(c[...,0]<235); box=np.zeros_like(gold); box[88:118,24:60]=1; hand=(c[...,0]>150)&(c[...,0]-c[...,1]>45)
    gold&=box&~hand; l,k=N.label(gold,np.ones((3,3))); size=np.bincount(l.ravel()); size[0]=0; gold=l==size.argmax(); m=np.zeros_like(gold)
    for y in range(88,118):
        xs=np.flatnonzero(gold[y])
        if len(xs)>4: m[y,xs[0]:xs[-1]+1]=1
    hb=np.zeros_like(m); hb[:90,34:48]=1; m&=~(hb&(c[...,0]-c[...,1]>38))
    d=a[...,:3].astype(int); g=op(a)&(d[...,0]-d[...,2]>28); g[:90]=0; g[124:]=0; g[:,26:]=0
    if g[95:115,3:20].mean()<.9: print('case: nothing to do'); return
    # his old case goes, with its dark corners; behind it is the leg he stands on
    reg=np.zeros_like(g); 
    for y in range(89,124):
        xs=np.flatnonzero(g[y]) 
        if len(xs)>2: reg[y,max(xs[0]-2,0):xs[-1]+3]=1
    skin=(d[...,0]>125)&(d[...,0]-d[...,1]>35)&(d[...,1]-d[...,2]<32); skin[93:]=0; reg&=~skin; reg[:90]=0
    low=np.zeros_like(reg); low[112:126,8:24]=1; reg|=low&op(a)&(np.abs(d[...,0]-d[...,2])<14)&(d.max(-1)>60)&(d.max(-1)<150) # its grey corners
    reg|=low&op(a)&~op(np.roll(s,0,1))
    off=min((np.abs(s[125:150,14:56,:3].astype(int)-a[125:150,14+p:56+p,:3]).mean(),p) for p in range(-4,5))[1]
    leg=np.roll(s,off,1); a[reg]=leg[reg]; a[reg&~op(leg)]=0
    dx,dy=-27,1; ys,xs=np.nonzero(m)
    for y,x in zip(ys,xs):
        Y,X=y+dy,x+dx
        if 0<=X<a.shape[1] and not (skin[Y,X] and Y<91): a[Y,X]=b[y,x]
    wr('captain-grip',a,old,"the buyer's own case")
# 5. The Curator's gloves are black, as they are close up, and her ring is on her right hand.
def curator():
    for n in names('curator'):
        if re.search('fist|^curator-palm$',n): continue
        fs=frames(n)
        for f in fs:
            c=f[...,:3].astype(int); H=f.shape[0]; mx,mn=c.max(-1),c.min(-1); m=op(f)&(c[...,0]-c[...,2]>=4)&(c[...,0]>c[...,1])&(mx<150)&((mx-mn)/(mx+1e-9)<.42)&(np.abs(c[...,1]-c[...,2])<16); m[int(H*.72):]=0
            top=np.flatnonzero(op(f).any(1))[0]; mid=int(np.median(np.nonzero(op(f)[top:top+12])[1])); m[:int(H*.225),mid-13:mid+14]=0
            v=(c[m]@np.array([.3,.59,.11]))*.95; f[m,0]=v; f[m,1]=v; f[m,2]=np.minimum(v+2,255)
        put(n,fs,'gloves in the black of the close-ups')
    s=rd('curator'); a=rd('curator-smile'); old=a.copy(); c=s[...,:3].astype(int); gold=op(s)&(c[...,0]>130)&(c[...,0]-c[...,2]>50)&(c[...,1]-c[...,2]>20); gold[:70]=0; gold[100:]=0
    for y in np.flatnonzero(gold.any(1)):
        xs=np.flatnonzero(gold[y]); e=np.flatnonzero(op(a)[y])[0]
        a[y,e:e+len(xs)]=s[y,xs]
    wr('curator-smile',a,old,'her ring')
def palm():
    a=rd('curator-palm'); c=a[...,:3].astype(int); gold=op(a)&(c[...,0]>130)&(c[...,0]-c[...,2]>50); xs=np.nonzero(gold)[1]; 
    if np.median(xs)<a.shape[1]/2: return
    b=a[:,::-1].copy(); c=b[...,:3].astype(int); gold=op(b)&(c[...,0]>130)&(c[...,0]-c[...,2]>50); l,k=N.label(gold,np.ones((3,3))); size=np.bincount(l.ravel()); size[0]=0; ys,xs=np.nonzero(l==size.argmax()); print('ring',ys.min(),ys.max(),xs.min(),xs.max())
    wr('curator-palm',b,a,'her right hand, like her fist and her ring')
def scoff():
    s=rd('admirer'); a=rd('admirer-scoff'); old=a.copy(); c=s[...,:3].astype(int); sq=op(s)&(c.min(-1)>150)&(c.max(-1)-c.min(-1)<40); box=np.zeros_like(sq); box[34:42,42:58]=1; sq&=box
    if a[38,44:56][:,:3].min(1).max()>150 : return
    for n in ('admirer-scoff','admirer-scoff-talk'):
        fs=frames(n)
        for f in fs:
            e,dx,dy=min((np.abs(s[42:70,30:54,:3].astype(int)-f[42+q:70+q,30+p:54+p,:3]).mean(),p,q) for p in range(-5,6) for q in range(-4,5))
            for y,x in zip(*np.nonzero(sq)): f[y+dy,x+dx]=s[y,x]
        put(n,fs,'his pocket square')
collar(); chest(); case(); bolt(); surrender(); curator(); palm(); scoff(); specks()
print('\n'.join(log))
