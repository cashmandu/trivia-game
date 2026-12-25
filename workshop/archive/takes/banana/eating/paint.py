"""Carter's right hand round a banana, seen from her own eyes: whole, being peeled, peeled, and bitten. The hand is Cashus's picture 13; the banana is painted into it, between the palm and the fingers, with the colours of the banana on the wall."""
import sys
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from layers import hand,W,H,S,MORE
U=W*S;V=H*S;DY=MORE*S
yy,xx=np.mgrid[:V,:U].astype(np.float32);xx+=.5;yy+=.5
hexc=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
YEL,LIT,LOW,DARK,CREAM,IN=map(hexc,('#f2c62c','#ffdf55','#cf9a1c','#4a3420','#fff3cd','#efe2ae'))
INK=hexc('#33240f')
M=460*S                   # pixels of this large picture in a metre
def poly(points):
    m=Image.new('L',(U,V));ImageDraw.Draw(m).polygon([(x,y+DY) for x,y in points],fill=1);return np.asarray(m)>0
# ---- the hand
c,_,_=hand()
rows=yy-DY
gold=(c[...,0]-c[...,2]>38)&(c[...,0]>85)&(rows>560)&(rows<700)&(xx>225)&(xx<470)
grey=c.max(2)-c.min(2)
dark=((c.max(2)<118)&(grey<26))|gold
l,n=ndi.label(dark);s=ndi.sum(dark,l,range(1,n+1));dark=np.isin(l,[i+1 for i,v in enumerate(s) if v>900])
dark=ndi.binary_fill_holes(dark)
bright=dark&~gold&(c.max(2)>122);near=ndi.distance_transform_edt(bright|~dark,return_distances=False,return_indices=True);c=np.where(bright[...,None],c[near[0],near[1]],c)
# no bracelet here: the wrist goes on under it, and gets as narrow as that of the open hand, whose bracelet and cuff come below
OPENHAND=np.asarray(Image.open('/home/user/trivia-game/shared/art/carter-right-open.png').convert('RGBA'))[:,:W]
y0,y1=545+DY,712+DY
ends=lambda y:np.nonzero(dark[y]&~gold[y])[0][[0,-1]]
(l0,r0),(l1,r1)=ends(y0),ends(y1)
for y in range(y0,y1):
    t=(y-y0)/(y1-y0);row=np.arange(U);dark[y]=(row>=l0+(l1-l0)*t)&(row<=r0+(r1-r0)*t)
g2=ndi.binary_dilation(gold,iterations=7)|(dark&(c.max(2)>105)&(yy>y0));near=ndi.distance_transform_edt(g2|~dark,return_distances=False,return_indices=True);c=np.where((g2&dark)[...,None],c[near[0],near[1]],c)
open_=[np.nonzero(OPENHAND[y,:,3])[0][[0,-1]] for y in (90,97)]
top_,seam=(500+DY,97*S+DY);want=(open_[1][0]*S,open_[1][1]*S+S);have=np.nonzero(dark[seam])[0][[0,-1]]
cc,dd=c.copy(),dark.copy()
for y in range(top_,V):
    t=min(1,(y-top_)/(seam-top_));t=t*t*(3-2*t);a=[have[i]+(want[i]-have[i])*t for i in (0,1)];x=np.arange(U)+.5
    src=np.clip(have[0]+(x-a[0])*(have[1]-have[0])/(a[1]-a[0]),0,U-1).astype(int);cc[y]=c[y,src];dd[y]=dark[y,src]
c,dark=cc,dd
index=poly([(280,130),(384,130),(362,166),(345,200),(280,200)])
knuckles=poly([(417,262),(416,235),(440,190),(470,190),(500,330),(470,420),(446,360),(428,330)])
tips=poly([(180,190),(345,190),(330,262),(306,300),(280,345),(250,405),(225,420),(180,400)])
front=dark&~index&~knuckles&((yy<470+DY)|(xx>300))
l,n=ndi.label(front);s=ndi.sum(front,l,range(1,n+1));front=np.isin(l,[i+1 for i,v in enumerate(s) if v>2500])
back=dark&~front
# the palm behind what she holds, in the shadow of it
palm=poly([(300,215),(350,190),(440,240),(400,480),(300,520),(246,505),(236,470),(226,430),(224,395),(260,320)])&~dark
def leather(mask,like=(24,24,27)):
    out=np.zeros((V,U,3));shade=.9+.25*np.sin(xx/23+yy/41)*np.cos(yy/57)
    out[mask]=(np.array(like)[None]*shade[mask][:,None]);return out
# ---- the banana's middle line, from its lower end up
PX,PY=312.,345.+DY;TILT=np.radians(30);RAD=640.
def line(s):
    """the point s pixels up the banana from where the fingers hold it, and which way it goes there"""
    t=np.linspace(0,1,60)[:,None]*np.atleast_1d(s)[None];a=TILT-t/RAD
    ds=np.atleast_1d(s)/59.;x=PX+(np.sin(a)[:-1]+np.sin(a)[1:]).sum(0)*ds/2;y=PY-(np.cos(a)[:-1]+np.cos(a)[1:]).sum(0)*ds/2
    return x,y,TILT-np.atleast_1d(s)/RAD
LOWEST,TOP,STEM=-138.,420.,480.   # lower end, where the fruit ends, end of the stem
OPEN=190.                  # the peel is open from here on up
ss=np.linspace(LOWEST-10,STEM+10,540);LX,LY,LA=line(ss)
def along():
    """for every pixel: how far up the banana it is, and how far to the right of its middle line"""
    best=np.full((V,U),1e9,np.float32);k=np.zeros((V,U),np.int32)
    for i in range(len(ss)):
        d=(xx-LX[i])**2+(yy-LY[i])**2;m=d<best;best[m]=d[m];k[m]=i
    a=LA[k];off=(xx-LX[k])*np.cos(a)+(yy-LY[k])*np.sin(a);up=(xx-LX[k])*np.sin(a)-(yy-LY[k])*np.cos(a)
    return ss[k]+up,off
UP,OFF=along()
def half(s,fat=.0175*M):
    """half as wide as the banana is, s pixels up"""
    s=np.asarray(s,float);lo=np.clip((s-LOWEST)/78,0,1);hi=np.clip((TOP-s)/95,0,1)
    w=fat*np.minimum(np.sqrt(1-(1-lo)**2)*.82+.18*(lo>0),np.sqrt(1-(1-hi)**2)*.80+.20*(hi>0))
    return np.where((s>=LOWEST)&(s<=TOP),w,0)
rng=np.random.default_rng(3)
def shade(col,u,light=-.35,deep=.42):
    """round, with the light from the upper left"""
    n=np.clip(u,-1,1);k=np.sqrt(1-n**2)*.86+(-n)*.32
    return col[None]*(1-deep*np.clip(1-k,0,1))[:,None]
def peel(img,mask,to=1e9):
    h=np.maximum(half(UP),1);on=(np.abs(OFF)<=h)&(UP<to)&(UP>LOWEST+2)&(UP<TOP)&mask;u=(OFF/h)[on];q=np.zeros((len(u),3))
    # a banana has flat sides with ridges between them
    a=u<-.42;b=(u>=-.42)&(u<.36);d=u>=.36
    q[a]=YEL*.97;q[b]=YEL*1.0;q[d]=YEL*.80+LOW*.12
    q*=1-.10*np.clip(np.abs(u)-.75,0,1)[:,None]*4
    for at,w,co in((-.42,.075,LIT),(.36,.05,LOW)):
        r=np.abs(u-at)<w;q[r]=co
    s=UP[on];tip=np.clip((s-(TOP-42))/42,0,1)[:,None];q=q*(1-tip)+(np.array([196,176,58.])*np.where(u<.3,1,.8)[:,None])*tip
    low=np.clip((LOWEST+26-s)/26,0,1)[:,None];q=q*(1-low)+DARK*low
    img[on]=q.clip(0,255)
    for x,y,rx,ry in((18,60,3,8),(-14,102,2.4,6),(9,150,2.2,7),(-25,22,2.2,6),(22,235,2,6),(-6,268,2,5),(12,330,2,7),(12,-40,3,7),(-10,-86,2.4,6)): # ripe specks
        m=on&(((OFF-x)/rx)**2+((UP-y)/ry)**2<1);img[m]=DARK*.8+YEL*.2
    return on
def stem(img,mask):
    h=.0062*M*(1+.35*np.clip((UP-(STEM-14))/14,0,1)+.5*np.clip((TOP+8-UP)/16,0,1));on=(np.abs(OFF)<=h)&(UP>=TOP-8)&(UP<=STEM)&mask
    u=(OFF/h)[on];q=np.where((u<0)[:,None],np.array([176,160,62.]),np.array([138,118,44.]));e=(UP[on]>STEM-7)[:,None];img[on]=np.where(e,DARK,q);return on
def fruit(img,top=TOP-10,bite=None):
    """the inside: rounded at the top, or with a bite out of it"""
    h=.0148*M*np.sqrt(1-(1-np.clip((top-UP)/46,0,1))**2) if bite is None else np.full_like(UP,.0148*M)
    on=(np.abs(OFF)<=h)&(UP>OPEN-30)&(UP<top)
    if bite is not None:
        # three teeth marks across, the middle one deepest
        edge=np.full_like(UP,-1e9);base=bite+6*(OFF/(.0148*M))-11*np.sqrt(np.clip(1-(OFF/(.0148*M))**2,0,1))+8-9*np.clip(np.abs(OFF/(.0148*M))-.8,0,1)*5
        for x0,r in((-30,15),(-2,17),(29,15)):edge=np.where(np.abs(OFF-x0)<=r,np.maximum(edge,base-7*np.sqrt(np.clip(1-((OFF-x0)/r)**2,0,1))),edge)
        edge=np.where(edge<-1e8,base,edge)
        on&=UP<edge
    u=(OFF/np.maximum(h,1))[on];q=np.zeros((len(u),3));q[:]=CREAM
    q[u>.38]=CREAM*np.array([.93,.90,.80]);q[u>.78]=CREAM*np.array([.86,.80,.66]);q[u<-.86]=CREAM*np.array([.95,.92,.84])
    r=(np.abs(u+.30)<.045)|(np.abs(u-.38)<.035);q[r]=CREAM*np.array([.93,.88,.74])
    img[on]=q
    if bite is not None: # the soft inside where she bit it
        rim=on&(UP>edge-15);v=(np.clip((UP-edge+15)/15,0,1))[rim];img[rim]=(CREAM*np.array([.93,.88,.72]))*(1-v)[:,None]+(CREAM*np.array([.99,.96,.86]))*v[:,None]
        for x,y in((-9,-9),(2,-11),(12,-8)):
            m=on&((OFF-x)**2/5+(UP-edge-y)**2/14<1);img[m]=np.array([150,120,70.])
    return on
def ribbon(points,widths):
    """a strip along a line: its mask, how far along each pixel is, and how far across"""
    pts=np.array(points,float);seg=np.hypot(*np.diff(pts,axis=0).T);far=np.r_[0,np.cumsum(seg)];n=max(2,int(far[-1]/1.5));t=np.linspace(0,far[-1],n)
    x,y=np.interp(t,far,pts[:,0]),np.interp(t,far,pts[:,1]);w=np.interp(t,far,widths);gx,gy=np.gradient(x),np.gradient(y);g=np.hypot(gx,gy);gx/=g;gy/=g
    al=np.full((V,U),-1.,np.float32);ac=np.zeros((V,U),np.float32);best=np.full((V,U),1e9,np.float32)
    x0,x1=int(max(0,x.min()-60)),int(min(U,x.max()+60));y0,y1=int(max(0,y.min()-60)),int(min(V,y.max()+60));XX,YY=xx[y0:y1,x0:x1],yy[y0:y1,x0:x1]
    A,C,B=al[y0:y1,x0:x1],ac[y0:y1,x0:x1],best[y0:y1,x0:x1]
    for i in range(n): # later parts lie on top of earlier ones
        d=np.hypot(XX-x[i],YY-y[i]);o=-(XX-x[i])*gy[i]+(YY-y[i])*gx[i];f=np.abs((XX-x[i])*gx[i]+(YY-y[i])*gy[i]);m=(np.abs(o)<=w[i])&(f<1.6)
        A[m]=t[i];C[m]=(o/max(w[i],.1))[m]
    return al>=0,al,ac,far[-1],(x[-1],y[-1])
def strip(img,side,share,sag=0.,reach=150.,carries=False):
    """A strip of peel, pulled off from the top down. side: -1 left, 1 right. share: how much of it is off."""
    full=TOP-OPEN+14;off=full*share;on_=full-off;base=side*.42*.0175*M
    pts=[];ang=[]
    n0=max(2,int(on_/4));
    for s in np.linspace(OPEN-8,OPEN+on_,n0):
        x,y,a=line(s);o=side*np.minimum(.46*.0175*M,.55*half(min(s,TOP-6))+2);pts.append((x[0]+np.cos(a[0])*o,y[0]+np.sin(a[0])*o));ang.append(0)
    a0=line(OPEN+on_)[2][0];turn=np.radians(reach);r=13+15*share;arc=min(turn*r,off);x,y=pts[-1];left=off;th=0;step=2.
    while left>0:
        bend=step/r if th<turn else sag*step/100;th+=bend;a=a0+side*th;x+=np.sin(a)*step;y-=np.cos(a)*step;pts.append((x,y));ang.append(th);left-=step
    far=np.r_[0,np.cumsum(np.hypot(*np.diff(np.array(pts),axis=0).T))];tot=far[-1];v=far/tot
    wide=.0100*M*np.interp(v,(0,.12,.55,.86,1),(1.0,1.02,.92,.62,.34))*np.interp(np.degrees(ang),(0,60,90,130,180),(1,.95,.86,.92,.96))
    mask,al,ac,_,end=ribbon(pts,wide);th=np.interp(al,far,np.degrees(ang));outside=th<92
    q=np.zeros((V,U,3));k=np.where(ac*side*-1>0,1,0) # which half across
    yel=np.where((ac<-.2)[...,None],YEL*.98,YEL*.88+LOW*.05);yel=np.where((np.abs(ac+.2)<.1)[...,None],LIT,yel)
    cre=np.where((np.abs(ac)<.1)[...,None],IN*.90,IN*np.where(ac<0,1.0,.94)[...,None]);cre=np.where((np.abs(np.abs(ac)-.52)<.06)[...,None],IN*.92,cre)
    cre=np.where((np.abs(ac)>.80)[...,None],YEL*.92,cre)
    q=np.where(outside[...,None],yel,cre);dim=1-.16*np.clip((th-60)/60,0,1)*np.clip((130-th)/50,0,1);q*=dim[...,None]
    tipd=np.clip((al-tot+16)/16,0,1)[...,None];q=q*(1-tipd*.5)+np.array([150,130,52.])*tipd*.5
    img[mask]=q[mask].clip(0,255);out=mask.copy()
    if carries: # the stem came off with it
        (x0,y0),(x1,y1)=pts[-4],pts[-1];g=np.hypot(x1-x0,y1-y0);dx,dy=(x1-x0)/g,(y1-y0)/g;m,al2,ac2,L,end=ribbon([(x1-dx*3,y1-dy*3),(x1+dx*(STEM-TOP),y1+dy*(STEM-TOP))],[.0062*M,.0070*M])
        c2=np.where((ac2<0)[...,None],np.array([176,160,62.]),np.array([138,118,44.]));c2=np.where((al2>L-7)[...,None],DARK,c2);img[m]=c2[m];out|=m
    return out,end,(al>=0)&(al<16)
def inked(img,mask,over,wide=4.6,but=None):
    """a dark outline along the inside of a shape's edge, where it does not border on itself"""
    e=mask&(ndi.distance_transform_edt(mask if but is None else mask|but)<=wide);img[e]=INK*(1-over)+img[e]*over
def contact(img,where,mask,by=11,most=.55):
    """the shadow of what lies on it"""
    d=ndi.distance_transform_edt(~np.roll(np.roll(mask,4,0),2,1));k=np.clip(1-d/by,0,1)*most;m=where&~mask;img[m]*=(1-k[m])[:,None]
def picture(first=0.,second=0.,third=0.,bite=None,sag=(0,0)):
    img=np.zeros((V,U,3));on=np.zeros((V,U),bool);ends=[None,None]
    lay=lambda m:np.logical_or(on,m,out=on)
    img[palm]=leather(palm)[palm];lay(palm);img[back]=c[back];lay(back)
    e=palm&(ndi.distance_transform_edt(palm|dark)<=4);img[e]=(12,12,14)
    whole=np.ones((V,U),bool)
    opened=first>0
    b=np.zeros((V,U),bool)
    if not opened:
        k=np.zeros_like(img);p=peel(k,whole);t=stem(k,whole);b=p|t;inked(k,b,0.15);img[b]=k[b];lay(b)
    else:
        k=np.zeros_like(img)
        behind=third<1
        f=fruit(k,bite=bite);inked(k,f,.45,3.6)
        p=peel(k,whole,to=OPEN+3-6*np.cos(OFF/16));inked(k,p,.15)
        # what is still closed: the right half, until it is pulled down too
        if second==0:
            r=peel(k,OFF>-.06*.0175*M);seam=r&(OFF<-.06*.0175*M+5)&(UP>OPEN-6);k[seam]=INK*.4+LOW*.6;edge=r&(ndi.distance_transform_edt(r|f|p)<=4.6);k[edge]=INK*.85+k[edge]*.15;f|=r
        b=f|p;img[b]=k[b];lay(b);contact(img,b&(UP>OPEN-10),p&(UP>OPEN-14),5,.25)
    contact(img,on&~front,front)
    img[front]=c[front];lay(front)
    flaps=[(1,second,1,False),(-1,first,0,True)] if second<first else [(-1,first,0,True),(1,second,1,False)]
    for side,share,n,carries in flaps:
        if share<=0:continue
        k=np.zeros_like(img);m,ends[n],root=strip(k,side,share,sag=sag[n],reach=150 if n==0 else 142,carries=carries);inked(k,m,.12,4.4,ndi.binary_dilation(root&m,iterations=7)&~m&b);contact(img,on,m,12,.45);img[m]=k[m];lay(m)
    return img,on,ends
def cuffed(a):
    """The bracelet and the cuff of the open hand, so that nothing below the hand changes from picture to picture."""
    c=OPENHAND.astype(int);g=(c[...,3]>0)&(c[...,0]-c[...,2]>14);x=np.nonzero(g.any(0))[0];top=np.zeros(W,int);top[x]=g.argmax(0)[x];top[:x[0]]=top[x[0]];top[x[-1]:]=top[x[-1]]
    low=np.arange(144)[:,None]>=top;h=a[MORE:].copy();k=h.astype(int);own=(k[...,3]>0)&(k[...,0]-k[...,2]>14)&(np.arange(144)[:,None]>88)
    glove=(h[...,3]>0)&~own&~low&(h[...,:3].max(2)<110);at=ndi.distance_transform_edt(~glove,return_indices=True)[1];h[own]=h[at[0][own],at[1][own]];h[low]=OPENHAND[low]
    return np.concatenate([a[:MORE],h])
def small(img,on):
    """at the size of the game's pictures: one solid colour for each pixel"""
    a=on.reshape(H,S,W,S).mean((1,3));rgb=(img*on[...,None]).reshape(H,S,W,S,3).sum((1,3))/np.maximum(on.reshape(H,S,W,S).sum((1,3)),1)[...,None]
    out=np.zeros((H,W,4),np.uint8);out[...,:3]=np.clip(rgb+.5,0,255);out[...,3]=(a>=.5)*255;out[a<.5]=0;return cuffed(out)
PULL=(.12,.28,.46,.64,.82,1)
FRAMES=[dict()]+[dict(first=f) for f in PULL]+[dict(first=1,second=f) for f in PULL]+[dict(first=1,second=1,bite=b) for b in (340,)]
if __name__=='__main__':
    big=[];sm=[]
    for f in FRAMES:
        i,o,e=picture(**f);sm.append(small(i,o));big.append((i,o));print(f,[None if q is None else (round(q[0]/S,1),round(q[1]/S,1)) for q in e])
    import json;tip=lambda s,o:[float((line(s)[0][0]+o)/S),float(line(s)[1][0]/S)]
    json.dump(dict(stem=tip(STEM-10,0),half=tip(TOP-14,14),pulled=[[None if q is None else [float(q[0]/S),float(q[1]/S)] for q in picture(**f)[2]] for f in FRAMES]),open('ends.json','w'))
    n=len(big);bg=np.array([222,216,208.])
    def tile(i,o):return np.where(o[...,None],i,bg).astype(np.uint8)
    Image.fromarray(np.concatenate([tile(*big[k]) for k in (0,2,4,8,13)],1)).save('big.png')
    Image.fromarray(np.concatenate([np.where(a[...,3:]>0,a[...,:3],bg).astype(np.uint8) for a in sm],1)).resize((W*n*2,H*2),0).save('small.png')
    np.save('small.npy',np.stack(sm))
