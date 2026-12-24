"""The walks away from us and the delegations, sixteen pictures each, from the same pictures as before: a leg gives up rows a few at a time, so its foot rises and comes down again."""
import sys; sys.path.insert(0,'/tmp/w')
import legs3 as L
from legs3 import *
from math import cos,sin,pi
OUT='/tmp/w/made/'; L.save=lambda a,n,out=None: Image.fromarray(a).save(OUT+n+'.png'); save=L.save; N=16
r=lambda v:int(round(v))
def step(p,m,hem,split,ankle,n,ph,bob=2,sway=1.3):
    c=cos(2*pi*ph); y,x=np.indices(m.shape); q=only(p,m); out=np.zeros_like(p); A=only(q,(y>=hem)&(x<split)); B=only(q,(y>=hem)&(x>=split)); body=only(q,y<hem+1); dx,up=r(sway*c),r(bob*abs(c)**1.5)
    for leg,lift in((A,c),(B,-c)):
        k=r(n*max(0,lift)**.8); paste(out,raised(leg,hem,ankle,k) if k else leg,dx if k>1 else 0,0)
    for g in range(up+1): paste(out,only(q,(y>=hem)&(y<hem+3)),dx,-g)
    return paste(out,body,dx,-up),dx,up
def single(name,hem,split,ankle,n,new,**k): p=art(name); m=p[...,3]>0; s=strip([step(p,m,hem,split,ankle,n,i/N,**k)[0] for i in range(N)]); save(s,new); return s
def group(name,bags,people,mend):
    p=art(name); on=p[...,3]>0; y,x=np.indices(on.shape); carried=[]
    for pts,dx,dy in bags: b=many(p,on,pts); carried.append(paste(np.zeros_like(p),only(p,b),dx,dy)); p[b]=0
    mend(p,y,x); on=p[...,3]>0; who=np.zeros(on.shape,int)-1
    for i,q in enumerate(people): who[on&(x>=q['from'](y))]=i
    fs=[]
    for k in range(N):
        out=np.zeros_like(p)
        for i,q in enumerate(people):
            ph=k/N-.25+(q['late']+.13*i)/4; m=who==i; dx=up=0
            if 'split' in q: one,dx,up=step(p,m,q['hem'],q['split'],q['ankle'],7,ph)
            else: one=dress(p,m,q['hem'],ph)
            paste(out,one)
            for c,b in enumerate(carried):
                if q.get('case')and c in q['case']: paste(out,b,r(1.6*cos(2*pi*(ph-.08))),-up)
        fs.append(out)
    s=strip(fs); save(s,name+'-walk'); return s
def dress(p,m,low,ph,bob=2,swing=2.4):
    """Long clothes: the hips sway, the hem follows late, and it all rises and sinks with the steps."""
    d=only(p,m); out=np.zeros_like(p); up=r(bob*abs(cos(2*pi*ph))**1.5); ys=np.flatnonzero(m.any(1)); foot=ys.max()
    for y in range(foot,ys.min()-1,-1):
        t=max(0,(y-low)/max(foot-low,1)); hips=1.2*cos(2*pi*ph)*(1-t); hem=swing*cos(2*pi*(ph-.14))*t*t if y<foot-6 else 0; u=0 if y>=foot-6 else up; row=d[y]; dx=r(hips+hem); X=np.flatnonzero(row[:,3]); Y=y-u
        if len(X) and Y>=0: k=np.clip(X+dx,0,p.shape[1]-1); out[Y,k]=row[X]
        if u and y==foot-7:
            for g in range(u): out[y-g,np.clip(X+dx,0,p.shape[1]-1)]=row[X]
    return out
OLD='/tmp/old/scenarios/gala/art/'
def flip(q,mid): o=np.zeros_like(q); ys,xs=np.nonzero(q[...,3]); X=mid-xs; ok=(X>=0)&(X<q.shape[1]); o[ys[ok],X[ok]]=q[ys[ok],xs[ok]]; return o
def legs_between(stand,m,hem,split,ankle,n,ph,shown,mid,peak=.8,**k):
    """Like step(), with the picture of the lifted foot itself at the top of the step. shown: that picture's legs, the lifted one on the left of `mid`."""
    c=cos(2*pi*ph); one,dx,up=step(stand,m,hem,split,ankle,n,ph,**k)
    if abs(c)<peak: return one,dx,up
    out=np.zeros_like(stand); l=shown if c>0 else flip(shown,mid); paste(out,l,dx,0)
    for g in range(up+1): paste(out,only(l,np.indices(m.shape)[0]<hem+3),dx,-g)
    return out,dx,up
def close(p,y0,y1,most=6):
    """No light between the thighs: a narrow gap gets the cloth beside it."""
    for y in range(y0,y1):
        X=np.flatnonzero(p[y,:,3])
        for a,b in zip(X,X[1:]):
            if 1<b-a<=most: p[y,a+1:b]=p[y,a]
    return p
def buyer():
    L.A=OLD; p,b=art('buyer-away'),art('buyer-leave'); y,x=np.indices(p.shape[:2]); on=p[...,3]>0; m=on&(y>=86)&((x<66)|((y>112)&(x<68))); shown,body=only(p,m),only(p,on&~m)
    sm=(b[...,3]>0)&(y>=85)&(x>35)&(x<68); stand=only(b,sm); plain=only(b,(b[...,3]>0)&~sm); X=np.flatnonzero(stand[...,3].any(0)); mid=int(X.min()+X.max()); r_=[]
    for top,name,run in((body,'buyer-away',True),(plain,'buyer-leave',False)):
        fs=[]
        for i in range(N):
            ph=i/N; one,dx,up=legs_between(stand,sm,86,(mid+1)/2,146,16 if run else 8,ph,shown,101,peak=.8 if run else 2,bob=3 if run else 2)
            o=paste(np.zeros_like(p),only(one,y>=60)); fs.append(paste(o,top,dx,-up))
        s=strip(fs); save(s,name); r_.append(s)
    return r_
def leaving():
    L.A=OLD; p=art('delegation-sweden-leaving'); on=p[...,3]>0; y,x=np.indices(on.shape); fs=[]
    for i in range(N):
        out=np.zeros_like(p); ph=i/N; paste(out,dress(p,on&(x<54),78,ph+.3))
        for a,b,hem,mid,l,r1,late,side in((54,118,90,177,73,106,0,1),(118,190,84,294,132,165,.44,-1)):
            q=only(p,on&(x>=a)&(x<b)); leg=(y>=hem)&(x>=np.where(y<hem+8,l+3,l))&((x<=r1)|(y>118)); S=only(q,leg); half=only(S,(x>=(mid+1)/2) if side>0 else (x<(mid)/2)); stand=close(paste(flip(half,mid),half),hem,hem+18,14); shown=S if side>0 else flip(S,mid)
            one,dx,up=legs_between(stand,stand[...,3]>0,hem,(mid+1)/2,143,7,ph+late,shown,mid); paste(out,one); paste(out,only(q,~leg),dx,-up)
        fs.append(out)
    s=strip(fs); save(s,'delegation-sweden-leaving'); return s
def crocodile(n=12):
    """He lumbers: his shoulders roll from foot to foot, and his back and tail follow in a wave."""
    L.A=OLD; p=art('crocodile'); h,w=p.shape[:2]; y,x=np.indices((h,w)); fs=[]
    for i in range(n):
        ph=2*pi*i/n; roll=2.4*np.cos(ph)*(x-w/2)/(w/2); back=np.clip((130-y)/130,0,1)**1.3*9*np.cos(ph-1-(130-y)*.016); X=np.round(x-back).astype(int); Y=np.round(y-1.5+roll*np.clip((h-y)/50,.0,1)+1.5*np.cos(2*ph)).astype(int); ok=(X>=0)&(X<w)&(Y>=0)&(Y<h); o=np.zeros_like(p); o[ok]=p[Y[ok],X[ok]]; fs.append(o)
    s=strip(fs); save(s,'crocodile'); return s
if __name__=='__main__':
    L.A=OLD; r_=[single('dealer-leave',87,35,143,7,'dealer-leave'),single('captain-leave',87,33,144,7,'captain-leave',bob=2.4),single('captain',88,34,143,7,'captain-walk',bob=2.4),
      single('concierge-leave',95,39,141,7,'concierge-leave'),single('valet-leave',68,38,142,9,'valet-leave'),single('auctioneer-leave',94,41,147,7,'auctioneer-leave'),*buyer(),leaving(),crocodile()]
    L.A='/tmp/base/scenarios/gala/art/'; L.leaving=lambda:None; L.group=group; r_+=[g for g in L.groups() if g is not None]
    rows=[]
    for s in r_: n=12 if s.shape[0]==200 else 16; w=s.shape[1]//n; print(w); rows.append([np.concatenate([s[:,k*w:(k+1)*w] for k in range(0,n,2)][:8 if w<120 else 5],1)])
    from tw import show; show(rows[:8],'a0.png',2); show(rows[8:],'a1.png',1)
