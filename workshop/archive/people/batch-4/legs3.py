"""Steps toward us and away from us, from one standing picture: whole rows of pixels are taken out of a leg, so its foot leaves the floor, and the body moves over the other foot.
Works on the finished pictures, so every colour and everything above the knees stays as it was."""
import numpy as np
from PIL import Image
from skimage.draw import polygon as poly
A='/tmp/base/scenarios/gala/art/'
def art(n,k=0,of=1):
    i=Image.open(A+n+'.png').convert('RGBA'); w=i.width//of; return np.asarray(i.crop((k*w,0,(k+1)*w,i.height))).copy()
def paste(base,top,dx=0,dy=0):
    h,w=base.shape[:2]; ys,xs=np.nonzero(top[...,3]); Y,X=ys+dy,xs+dx; ok=(Y>=0)&(Y<h)&(X>=0)&(X<w); base[Y[ok],X[ok]]=top[ys[ok],xs[ok]]; return base
def only(p,m): q=p.copy(); q[~m]=0; return q
def raised(leg,top,ankle,n):
    """The leg with n rows fewer between top and ankle, from the bottom up."""
    out=np.zeros_like(leg); cut=set(np.round(np.linspace(top+(ankle-top)*.35,ankle-2,n)).astype(int)); rows=[y for y in range(leg.shape[0]) if y not in cut]; out[:len(rows)]=leg[rows]; return out
def person(p,m,hem,split,ankle,n,which,bob=1,sway=1):
    """which: -1 the leg on the left is up, 1 the one on the right, 0 both down."""
    y,x=np.indices(m.shape); q=only(p,m); out=np.zeros_like(p); L=only(q,(y>=hem)&(x<split)); R=only(q,(y>=hem)&(x>=split)); body=only(q,y<hem+1)
    dx=-which*sway*(-1 if False else 1); up=bob if which else 0
    for leg,side in((L,-1),(R,1)):
        if side==which: paste(out,raised(leg,hem,ankle,n),dx,0)
        else: paste(out,leg)
    paste(out,only(q,(y>=hem)&(y<hem+3)),dx,-up+0)
    return paste(out,body,dx,-up)
def strip(fs): return np.concatenate(fs,1)
def save(a,n,out='/tmp/new26/made/'):
    import os; os.makedirs(out,exist_ok=True); Image.fromarray(a).save(out+n+'.png')
def single(name,hem,split,ankle,n,new):
    p=art(name); m=p[...,3]>0; f=lambda w:person(p,m,hem,split,ankle,n,w); s=strip([f(-1),p,f(1),p]); save(s,new); return s
def buyer_away():
    p=art('buyer-away'); y,x=np.indices(p.shape[:2]); on=p[...,3]>0; m=on&(y>=86)&((x<66)|((y>112)&(x<68))); legs,body=only(p,m),only(p,on&~m)
    other=np.zeros_like(p); ys,xs=np.nonzero(legs[...,3]); other[ys,101-xs]=legs[ys,xs]
    b=art('buyer-leave'); both=only(b,(b[...,3]>0)&(y>=85)&(x>35)&(x<68)); plain=only(b,(b[...,3]>0)&(y<105)&~((y>=85)&(x>35)&(x<68)))
    def four(body,dx):
        def f(l,lx,up): q=paste(np.zeros_like(p),l,lx,0); q=paste(q,only(l,y<90),lx,-1); return paste(q,body,0,-up)
        return strip([f(legs,dx,0),f(both,dx-1,1),f(other,dx,0),f(both,dx-1,1)])
    r=[four(body,0),four(plain,1)]; save(r[0],'buyer-away'); save(r[1],'buyer-leave'); return r
def many(p,m,pts): r,c=poly([q[1] for q in pts],[q[0] for q in pts],m.shape); z=np.zeros(m.shape,bool); z[r,c]=1; return z&m
def group(name,bags,people,mend):
    """A delegation on the move: everyone in their own time, their cases in their hands."""
    p=art(name); on=p[...,3]>0; y,x=np.indices(on.shape); carried=[]
    for pts,dx,dy in bags: b=many(p,on,pts); carried.append(paste(np.zeros_like(p),only(p,b),dx,dy)); p[b]=0
    mend(p,y,x); on=p[...,3]>0; who=np.zeros(on.shape,int)-1
    for i,q in enumerate(people): who[on&(x>=q['from'](y))]=i
    fs=[]
    for k in range(4):
        out=np.zeros_like(p)
        for i,q in enumerate(people):
            t=(k+q['late'])%4; m=who==i
            if 'split' in q: one=person(p,m,q['hem'],q['split'],q['ankle'],6,(-1,0,1,0)[t])
            else:      # a long dress: she rises a little, and its lower half swings
                one=np.zeros_like(p); d=only(p,m); low=q['hem']; paste(one,only(d,y>=low+22),(1,0,-1,0)[t],0); paste(one,only(d,(y>=low)&(y<low+24)),0,0); paste(one,only(d,y<low+2),0,-(t%2))
            paste(out,one)
            for c,b in enumerate(carried):
                if q.get('case')and c in q['case']: paste(out,b,-(-1,0,1,0)[t],-(t%2==0))
        fs.append(out)
    s=strip(fs); save(s,name+'-walk'); return s
def down(p,x0,x1,row,last):
    e=p[row-1,x0:x1+1].copy()
    for q in range(row,last+1): c=p[row-1-(q-row)%6,x0:x1+1]; p[q,x0:x1+1]=np.where(p[q,x0:x1+1,3:]>0,p[q,x0:x1+1],np.where(e[:,3:]>0,np.where(c[:,3:]>0,c,e),0))
def twin(p,y,x,x0,x1,top,mid,dy):
    """The other leg, flipped, where a case hid this one."""
    leg=only(p,(p[...,3]>0)&(y>=top)&(x>=x0)&(x<x1)); ys,xs=np.nonzero(leg[...,3]); Y=np.minimum(ys+dy,p.shape[0]-1); X=mid-xs; ok=p[Y,X,3]==0; p[Y[ok],X[ok]]=leg[ys[ok],xs[ok]]
at=lambda *steps:(lambda y:steps[-1][1] if len(steps)<2 else np.select([y<t for t,_ in steps[:-1]],[v for _,v in steps[:-1]],steps[-1][1]))
def groups():
    def sw(p,y,x):
        down(p,38,43,129,150); twin(p,y,x,65,84,126,130,3)
    def fi(p,y,x): down(p,26,33,127,149); down(p,84,86,126,150)
    def de(p,y,x): down(p,61,72,126,149); p[126:,78:88]*=(x[126:,78:88,None]>86); twin(p,y,x,96,110,120,191,-5)
    return [group('delegation-sweden',[([(38,129),(50,127),(60,133),(60,156),(38,154)],2,-38),([(76,120),(92,120),(92,138),(85,143),(76,145)],0,-31)],
        [dict(**{'from':at((0,0))},hem=85,late=1),dict(**{'from':at((80,46),(90,48),(0,46))},hem=88,split=65,ankle=140,late=0,case=(0,1)),dict(**{'from':at((0,86))},hem=82,split=104,ankle=139,late=2)],sw),
      group('delegation-finland',[([(26,130),(38,124),(45,130),(45,157),(26,157)],4,-38),([(71,125),(85,125),(85,157),(71,157)],-4,-38)],
        [dict(**{'from':at((0,0))},hem=82,late=1),dict(**{'from':at((92,35),(0,37))},hem=84,split=59,ankle=144,late=0,case=(0,1)),dict(**{'from':at((0,80))},hem=80,late=3)],fi),
      group('delegation-denmark',[([(61,132),(72,125),(83,127),(87,132),(87,157),(61,157)],1,-38)],
        [dict(**{'from':at((0,0))},hem=83,split=21,ankle=139,late=2),dict(**{'from':at((90,41.5),(137,39.6),(0,41.5))},hem=80,late=1),dict(**{'from':at((74,75),(0,71.6),)},hem=84,split=95,ankle=140,late=0,case=(0,))],de),
      group('delegation-norway',[([(0,120),(18.6,120),(18.6,156),(0,156)],10,-32),([(141.6,120),(165,120),(165,156),(141.6,156)],-9,-32)],
        [dict(**{'from':at((0,0))},hem=86,split=34,ankle=142,late=0,case=(0,)),dict(**{'from':at((0,59.5))},hem=84,late=1),dict(**{'from':at((0,102))},hem=87,split=127,ankle=142,late=2,case=(1,))],lambda *a:None),leaving()]
def leaving():
    p=art('delegation-sweden-leaving'); on=p[...,3]>0; y,x=np.indices(on.shape); fs=[]
    for k in range(4):
        out=np.zeros_like(p); d=only(p,on&(x<54)); t=(k+1)%4; paste(out,only(d,y>=100),(1,0,-1,0)[t],0); paste(out,only(d,(y>=78)&(y<102))); paste(out,only(d,y<80),0,-(t%2))
        for a,b,hem,mid,l,r,late in((54,118,90,177,73,106,0),(118,190,84,294,132,165,2)):
            t=(k+late)%4; q=only(p,on&(x>=a)&(x<b)); leg=(y>=hem)&(x>=np.where(y<hem+8,l+3,l))&((x<=r)|(y>118)); L=only(q,leg)
            if t>1: M=np.zeros_like(p); ys,xs=np.nonzero(L[...,3]); M[ys,mid-xs]=L[ys,xs]; L=M
            paste(out,L); paste(out,only(L,y<hem+3),0,-(t%2)); paste(out,only(q,~leg),0,-(t%2))
        fs.append(out)
    s=strip(fs); save(s,'delegation-sweden-leaving'); return s
def all_():
    return [single('dealer-leave',87,35,143,7,'dealer-leave'),single('captain-leave',87,33,144,7,'captain-leave'),single('captain',88,34,143,6,'captain-walk'),*buyer_away()]
if __name__=='__main__':
    import sys; r=all_() if len(sys.argv)<2 else groups(); W=max(a.shape[1] for a in r); s=Image.new('RGBA',(W,160*len(r)),(120,130,120,255))
    for i,a in enumerate(r): im=Image.fromarray(a); s.paste(im,(0,i*160),im)
    s=s.crop((0,0,min(s.width,s.width),s.height)); s.resize((s.width*2,s.height*2),0).convert('RGB').save('/tmp/new26/y4.png'); print(s.size)
