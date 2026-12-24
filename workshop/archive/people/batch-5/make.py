from pics import *;import sys,os
from sklearn.cluster import KMeans
OUT=sys.argv[1] if len(sys.argv)>1 else 'out';os.makedirs(OUT,exist_ok=True);N=6
FULL=fine();ID=FULL.reshape(-1,2)
def tps(a,b):return RBFInterpolator(np.asarray(a,float),np.asarray(b,float),kernel='thin_plate_spline',smoothing=0)
def warp(frm,to):
    """Where each canonical pixel comes from when the points `frm` have moved to `to`; worked out on a coarse grid."""
    g=np.stack(np.meshgrid(np.arange(0,W+4,4),np.arange(0,H+4,4)),-1).astype(float);f=tps(to,frm)(g.reshape(-1,2)).reshape(g.shape)
    c=[FULL[...,1]/4,FULL[...,0]/4];return np.stack([ndi.map_coordinates(f[...,i],c,order=1,mode='nearest') for i in range(2)],-1)
FRAME=[(0,WY+8),(W,WY+8),(WX,WY+8),(0,H),(W,H),(WX-15,WY),(WX+15,WY),(-20,40),(W+20,40),(20,-25),(W-20,-25)]
ease=lambda t:t*t*(3-2*t)
def step(sd):return sd
def ramp(x,a,b):return np.clip((x-a)/(b-a),0,1)
# the glove's cuff and the bracelet, the same under every hand
def cuff(n,ang,cutline):
    rgb,a,d=load(n);l,r=map(np.array,d['w']);w=(l+r)/2.;s=np.hypot(*(r-l))/30.;t=np.radians(ang)
    p,sd=look(rgb,a,w+rot((FULL-np.array([WX,WY]))*s,t))
    skin=(p[...,0]>120)&(p[...,0]-p[...,2]>20)&(FULL[...,1]>WY+30);skin=ndi.binary_closing(skin,iterations=2)
    sd=np.where(skin|(FULL[...,1]>WY+47),-5,sd);gold=GOLD(p)&(FULL[...,1]<WY+30)
    lab,k=ndi.label(sd>0);big=np.bincount(lab.ravel());big[0]=0;sd=np.where(lab==big.argmax(),sd,-5)
    return p,sd,gold
CUFF={'R':cuff('openR',-25,0),'L':cuff('spreadL',26,0)}
CUFF['M']=tuple(v[:,::-1] for v in CUFF['L'])  # a right hand that will be turned into a left one: without the bracelet
def dress(p,sd,side):
    cp,cs,gold=CUFF[side];y=FULL[...,1]
    brac=ndi.binary_dilation(GOLD(p)&(y>WY-16),iterations=3) if side!='L' else np.zeros(sd.shape,bool)
    top=(sd>0)&~brac&(y<WY+(3 if side=='L' else 1));low=(cs>0)&((y>WY-1)|(y>WY-12)&(abs(FULL[...,0]-WX)<14)|brac&(side=='M')&(abs(FULL[...,0]-WX)<20))
    o=np.where(top[...,None],p,cp);a=top|low
    if side=='R':g=gold&(y>WY-9);o=np.where(g[...,None],cp,o);a|=g
    return o,a
def small(o,a):
    A=a.reshape(H,SS,W,SS).mean((1,3));c=(o*a[...,None]).reshape(H,SS,W,SS,3).sum((1,3))/np.maximum(a.reshape(H,SS,W,SS).sum((1,3)),1)[...,None]
    return c,A>=.5
S={'open':'idxOut'}
K='wL wR pal thO thT thI thW idB idO idT idP w1 miT miP w2 riT riP w3 liT liP liB paR k1 k2 k3 k4'.split()
L={
'openR':[(80,222),(152,205),(48,182),(22,140),(14,113),(36,125),(55,150),(55,108),(45,60),(51,28),(57,68),(81,110),(79,15),(80,62),(102,108),(104,26),(110,66),(124,118),(133,54),(134,85),(144,118),(146,160),(66,122),(88,118),(111,118),(131,126)],
'gripR':[(74,150),(134,127),(56,127),(32,106),(21,80),(40,79),(48,84),(47,56),(32,36),(46,15),(50,27),(67,37),(69,14),(72,24),(93,35),(90,18),(94,26),(112,40),(111,25),(116,33),(133,52),(135,90),(63,49),(83,45),(106,46),(122,51)],
'pointR':[(80,208),(150,188),(47,165),(25,122),(14,94),(36,108),(52,131),(54,96),(43,50),(43,12),(57,60),(73,84),(82,65),(84,72),(96,84),(102,76),(104,82),(114,92),(124,88),(126,94),(142,112),(144,138),(70,104),(86,94),(106,104),(126,110)],
'spreadL':[(68,192),(140,192),(165,172),(195,130),(209,103),(185,112),(163,133),(163,105),(178,60),(177,23),(162,65),(145,92),(145,8),(134,55),(120,92),(115,16),(109,62),(97,98),(80,45),(83,75),(79,102),(78,140),(147,105),(127,104),(108,106),(90,112)],
'gripL':[(68,133),(138,143),(152,128),(180,108),(187,80),(170,79),(163,84),(163,56),(180,36),(165,15),(161,27),(144,37),(142,14),(139,24),(118,35),(121,18),(117,26),(99,40),(100,25),(95,33),(78,56),(76,90),(148,49),(127,45),(105,46),(89,51)]}
def morph(a,b,side):
    ra,aa,ta,ba=straight(a);rb,ab,tb,bb=straight(b);A,B=ba(np.array(L[a])),bb(np.array(L[b]));F=np.array(FRAME,float);A=np.vstack([A[2:],F]);B=np.vstack([B[2:],F]);out=[]
    for i in range(N):
        t=i/(N-1);M=A+(B-A)*t;pa,sa=look(ra,aa,ta(warp(A,M)));pb,sb=look(rb,ab,tb(warp(B,M)))
        k=ease(ramp(t,.3,.75));m=sa*(1-t)+sb*t if 0<t<1 else (sa if t==0 else sb)
        ca=np.where((sa>0)[...,None],pa,pa);o=ca*(1-k)+pb*k;out.append(small(*dress(o,m,side)))
    return out
def flex(a,moves,side,last=True,n=N,keep=()):
    """The same hand with some points moved. last: the picture itself comes at the end, or else at the start."""
    ra,aa,ta,ba=straight(a);q=np.array([m[0] for m in moves],float);v=np.array([m[1] for m in moves],float);P=np.vstack([ba(q)]);V=ba(q+v)-ba(q)
    fix=np.vstack([np.array(FRAME,float)]+([ba(np.array(keep,float))] if len(keep) else []));out=[]
    for i in range(n):
        t=i/(n-1);t=1-t if last else t;pa,sa=look(ra,aa,ta(warp(np.vstack([P,fix]),np.vstack([P+V*t,fix]))));out.append(small(*(dress(pa,sa,side) if a!='tugL' else (pa,(sa>0)&~((pa[...,0]>105)&(pa[...,0]-pa[...,2]>14))))))
    return out
J={
'right-open':lambda:morph('openR','gripR','R')[:1],'right-grip':lambda:morph('openR','gripR','R'),'right-point':lambda:morph('openR','pointR','R'),
'left-open':lambda:morph('spreadL','gripL','L')[:1],'left-grip':lambda:morph('spreadL','gripL','L'),
'right-spread':lambda:flex('spreadR',[((37,27),(12,6)),((69,9),(3,8)),((99,20),(-7,8)),((133,47),(-16,8)),((14,105),(20,2)),((55,70),(3,2)),((128,75),(-6,2))],'R',keep=[(70,100),(100,95),(60,140),(130,150)]),
'left-spread':lambda:flex('spreadL',[((177,23),(-12,6)),((145,8),(-3,8)),((115,16),(7,8)),((80,45),(16,8)),((209,103),(-20,2)),((162,65),(-3,2)),((83,75),(6,2))],'L',keep=[(147,105),(108,106),(160,140),(80,150)]),
'right-press':lambda:flex('pressR',[((36,16),(-3,-9)),((54,9),(-2,-10)),((74,10),(0,-10)),((98,16),(2,-9)),((22,60),(-6,-3))],'R',keep=[(60,65),(100,65),(50,110),(128,100)]),
'left-press':lambda:flex('pressL',[((166,16),(3,-9)),((148,9),(2,-10)),((128,10),(0,-10)),((104,17),(-2,-9)),((180,60),(6,-3))],'L',keep=[(142,65),(100,65),(152,110),(74,100)]),
'right-steer':lambda:flex('wheelR',[((40,39),(-9,3)),((64,34),(9,2)),((48,55),(-4,2)),((80,50),(5,2))],'R',keep=[(50,100),(98,100),(70,80)]),
'left-steer':lambda:flex('wheelL',[((119,39),(9,3)),((97,34),(-9,2)),((112,55),(4,2)),((80,50),(-5,2))],'L',keep=[(110,100),(62,100),(90,80)]),
'right-hold':lambda:flex('holdR',[((52,180),(-9,-3)),((62,215),(-9,0)),((64,240),(-9,1)),((66,258),(-8,2)),((84,170),(-1,-6)),((104,176),(4,-5))],'R',keep=[(110,220),(140,220),(100,270),(150,260)]),
'right-pinch':lambda:flex('pinchR',[((36,46),(-9,8)),((50,31),(-6,-12)),((70,24),(-1,-5)),((52,60),(-3,3))],'R',keep=[(100,70),(120,60),(90,110),(140,105)]),
'right-take':lambda:flex('reachR',[((33,12),(16,22)),((14,108),(24,-18)),((30,55),(12,6)),((50,82),(8,0)),((60,45),(6,6)),((45,125),(8,-8))],'R',last=False,keep=[(100,95),(150,90),(90,170),(180,150)]),
'right-drop':lambda:flex('dropR',[((32,25),(34,26)),((10,62),(36,8)),((16,94),(30,-2)),((34,122),(20,-8)),((121,12),(-22,20)),((70,40),(12,14)),((55,68),(14,5)),((58,98),(10,0)),((122,40),(-8,8))],'R',keep=[(100,100),(140,110),(100,150),(165,100)]),
'right-cup':lambda:flex('cupR',[((32,8),(1,20)),((54,14),(-1,18)),((18,22),(4,18)),((6,52),(6,10)),((118,64),(-14,2)),((34,45),(0,8))],'R',last=False,keep=[(40,95),(75,95),(30,150),(90,150)]),
'left-cup':lambda:flex('cupL',[((100,8),(-1,20)),((78,14),(1,18)),((116,22),(-4,18)),((126,52),(-6,10)),((14,64),(14,2)),((98,45),(0,8))],'L',last=False,keep=[(92,95),(57,95),(102,150),(42,150)]),
'right-tug':lambda:flex('tugR',[((172,195),(-8,8)),((186,186),(-6,-8))],'R',keep=[(240,180),(230,230),(290,220)]),
'left-tug':lambda:flex('tugL',[((172,205),(5,8)),((168,250),(4,10)),((185,12),(3,4)),((222,25),(4,5))],'L',last=False,keep=[(110,170),(110,120),(170,100),(200,130)]),
}
M_={'pinch':lambda s:flex('pinchR',[((36,46),(-9,8)),((50,31),(-6,-12)),((70,24),(-1,-5)),((52,60),(-3,3))],s,keep=[(100,70),(120,60),(90,110),(140,105)]),'hold':lambda s:flex('holdR',[((52,180),(-9,-3)),((62,215),(-9,0)),((64,240),(-9,1)),((66,258),(-8,2)),((84,170),(-1,-6)),((104,176),(4,-5))],s,keep=[(110,220),(140,220),(100,270),(150,260)]),'take':lambda s:flex('reachR',[((33,12),(16,22)),((14,108),(24,-18)),((30,55),(12,6)),((50,82),(8,0)),((60,45),(6,6)),((45,125),(8,-8))],s,last=False,keep=[(100,95),(150,90),(90,170),(180,150)]),'drop':lambda s:flex('dropR',[((32,25),(34,26)),((10,62),(36,8)),((16,94),(30,-2)),((34,122),(20,-8)),((121,12),(-22,20)),((70,40),(12,14)),((55,68),(14,5)),((58,98),(10,0)),((122,40),(-8,8))],s,keep=[(100,100),(140,110),(100,150),(165,100)])}
for _k in('point','pinch','hold','take','drop'):
    J[f'left-{_k}']=(lambda f:lambda:[(c[:,::-1],a[:,::-1]) for c,a in f('M')])({'point':lambda s:morph('openR','pointR',s),**{q:(lambda q:lambda s:M_[q](s))(q) for q in('pinch','hold','take','drop')}}[_k])
def limb(side):
    """A bare forearm and upper arm, from the bare forearm of the hand that is having its glove tugged."""
    rgb=np.asarray(Image.open(C.C2).convert('RGB')).astype(float);x0,y0=C.B['tug'][1:3];hgt=int((.02+.25+.30)*PX);top=int(.03*PX)
    lt,lb,rt,rb=[np.array(p,float) for p in((74,232),(14,316),(144,252),(119,318))]
    y,x=np.mgrid[0:hgt*SS,0:64*SS];y=(y+.5)/SS;x=(x+.5)/SS
    mid=.25*PX;d=y-top                               # pixels below the wrist
    hw=np.interp(d,[-20,45,80,mid-14,mid+4,mid+25,mid+80,mid+160],[15.5,16.5,18.2,18.0,16.8,17.5,19,20.5])
    u=(x-32)/hw*.5+.5
    if side=='R':u=1-u
    v=np.interp(d,[-20,mid-10,mid+140],[0.05,.95,.1])
    q=((lt+(lb-lt)*v[...,None])*(1-u[...,None])+(rt+(rb-rt)*v[...,None])*u[...,None])
    col=np.stack([ndi.map_coordinates(rgb[...,i],[q[...,1]+y0,q[...,0]+x0],order=1,mode='nearest') for i in range(3)],-1)
    a=(u>0)&(u<1);A=a.reshape(hgt,SS,64,SS).mean((1,3))>=.5;c=(col*a[...,None]).reshape(hgt,SS,64,SS,3).sum((1,3))/np.maximum(a.reshape(hgt,SS,64,SS).sum((1,3)),1)[...,None]
    return c,A
if __name__=='__main__':
    res={k:f() for k,f in J.items()};limbs={f'arm-{n}':limb(s) for n,s in(('right','R'),('left','L'))}
    px=np.concatenate([c[a] for fr in res.values() for c,a in fr]);dark=px[px[:,0]-px[:,2]<28];gold=px[px[:,0]-px[:,2]>=28];rng=np.random.default_rng(1)
    pal=np.vstack([KMeans(16,n_init=2,random_state=0).fit(dark[rng.choice(len(dark),20000)]).cluster_centers_,KMeans(6,n_init=2,random_state=0).fit(gold[rng.choice(len(gold),min(8000,len(gold)))]).cluster_centers_])
    sk=np.concatenate([c[a] for c,a in limbs.values()]);spal=KMeans(12,n_init=2,random_state=0).fit(sk[rng.choice(len(sk),8000)]).cluster_centers_
    def put(frames,pl):
        h,w=frames[0][1].shape;o=np.zeros((h,w*len(frames),4),np.uint8)
        for i,(c,a) in enumerate(frames):
            a=a&(ndi.convolve(a.astype(int),np.ones((3,3)),mode='constant')>2);idx=((c[:,:,None]-pl[None,None])**2).sum(-1).argmin(-1);o[:,i*w:(i+1)*w,:3]=pl[idx].round();o[:,i*w:(i+1)*w,3]=a*255
        o[o[...,3]==0]=0;return Image.fromarray(o)
    for k,f in res.items():put(f,pal).save(f'{OUT}/carter-{k}.png',optimize=True)
    for k,f in limbs.items():put([f],spal).save(f'{OUT}/carter-{k}.png',optimize=True)
