"""The baroness's movements, made from Cashus's own picture of her (G2, side view, and the talking head from A2).
Her picture is cut at the joints; the gown bends as one piece of cloth over both legs. Nothing is drawn."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.color import rgb2lab,lab2rgb
from skimage.draw import polygon
from cutout import cut
P='PICTURES/'; ART='WORK/trivia-handbag/scenarios/gala/art/'
PPM=350.5                       # source pixels in a metre
FINE=4; DENS=150/1.8; SC=DENS*FINE/PPM   # game pixels in a metre; drawn 4 times finer first
rgb,on=cut(P+'G2-Vermilion-gown.png',(540,60,780,720)); H,W=on.shape
lab=rgb2lab(rgb); A_=ndi.gaussian_filter(lab[...,1],.6); L_=lab[...,0]
def poly(pts,shape=(H,W)):
    m=np.zeros(shape,bool); r,c=polygon([p[1] for p in pts],[p[0] for p in pts],shape); m[r,c]=1; return m
yy,xx=np.indices((H,W))
red=on&(A_>33)
glass=poly([(192,175),(225,175),(225,210),(212,211),(200,211),(192,206)])
armzone=poly([(86,140),(92,130),(103,124),(116,125),(126,136),(133,150),(136,165),(131,180),(121,188),(116,205),(112,226),(172,224),(188,209),(218,207),(218,240),(178,244),(142,254),(100,261),(80,259),(78,236),(85,196),(87,165)])
arm=on&armzone&~glass&(A_<31)&~((lab[...,1]>30)&(xx<175))
arm=ndi.binary_opening(ndi.binary_closing(arm,iterations=2)&armzone&~glass&on,iterations=1)
hand2=poly([(175,300),(200,300),(200,385),(175,385)])
shoeN=on&poly([(133,628),(178,630),(188,630),(188,644),(133,644)])&(L_<34); shoeF=on&poly([(176,614),(196,614),(196,630),(176,630)])&(L_<34)
headz=(yy<138)&on&~armzone&(A_<30)|(on&(yy<92))
head=headz&~(red&(yy>112))
torso=poly([(86,131),(100,122),(116,121),(130,128),(148,135),(136,160),(122,190),(113,222),(178,220),(174,246),(105,262),(97,238),(89,198),(85,165)])
dress=on&~arm&~head&~hand2&~shoeN&~shoeF&((A_>22)|(yy>255))&(yy>118); shadow=(yy>628)&(lab[...,1]<25); dress&=~shadow
def fill(rgb,known,want,soft=5):
    f,(r,c)=ndi.distance_transform_edt(~known,return_indices=True,sampling=(2.2,1)); out=rgb[r,c]; s=np.stack([ndi.gaussian_filter(out[...,i],soft) for i in range(3)],-1); k=np.clip(f/8,0,1)[...,None]
    return np.where((want&~known)[...,None],out*(1-k)+s*k,rgb)
clean=ndi.binary_erosion(dress,iterations=2)|(dress&~ndi.binary_dilation(arm,iterations=3))
gown=dress|(torso&~(yy<120)); GOWN=fill(rgb,clean,gown)
def bleed(rgb,m,n=4):
    core=ndi.binary_erosion(m,iterations=1); _,(r,c)=ndi.distance_transform_edt(~core,return_indices=True); return np.where(core[...,None],rgb,rgb[r,c])
GOWN=bleed(GOWN,gown); 
S,E,WR,F=np.array([107.,147]),np.array([99.,240]),np.array([181.,228]),np.array([203.,223])
def along(p,q):
    d=q-p; n=d@d; t=((xx-p[0])*d[0]+(yy-p[1])*d[1])/n; return t,np.hypot(xx-p[0]-np.clip(t,0,1)*d[0],yy-p[1]-np.clip(t,0,1)*d[1])
tu,du=along(S,E); tf,df=along(E,F)
near=np.hypot(xx-E[0],yy-E[1])<19
fore=arm&((df<du)|near)&(xx>78); upper=arm&(((du<=df)&(yy<232))|near)
ARMC=bleed(rgb,arm); HEADC=bleed(rgb,head); SHOE=bleed(rgb,shoeN|shoeF)
# the talking head, half turned
rgb2,on2=cut(P+'A2-Vermilion-guest-gestures.png',(1060,60,1320,720)); lab2=rgb2lab(rgb2); a2=ndi.gaussian_filter(lab2[...,1],.6); y2,x2=np.indices(on2.shape)
head2=on2&(y2<132)&(x2<160)&~((a2>33)&(y2>112)); q,n=ndi.label(head2); s=np.bincount(q.ravel()); s[0]=0; head2=q==s.argmax(); HEAD2=bleed(rgb2,head2)
NECK=np.array([126.,118]); 
xs=np.nonzero(head2[112])[0]; NECK2=np.array([(xs.min()+xs.max())/2,118.]); xs=np.nonzero(head[112])[0]; NECK[0]=(xs.min()+xs.max())/2

# ---- colours: hers in the game are guest-woman-23's
def game_colours():
    side=np.asarray(Image.open(ART+'guest-woman-23-side.png').convert('RGBA')); ton=side[...,3]>0; tl=rgb2lab(side[...,:3]/255.); ys,xs=np.nonzero(ton)
    cell=PPM/DENS; ys0=np.nonzero(on.any(1))[0]; best=None; lin=np.where(on[...,None],lab,0)
    from itertools import product
    cum=[Image.fromarray((lin[...,i]).astype(np.float32)) for i in range(3)]+[Image.fromarray(on.astype(np.float32))]
    h,w=ton.shape
    def sample(x,y): 
        v=[np.asarray(i.transform((w,h),Image.AFFINE,(cell,0,x,0,cell,y),Image.BILINEAR)) for i in smooth]; return v
    smooth=[Image.fromarray(ndi.uniform_filter(np.asarray(i),4)) for i in cum]
    for dy,dx in product(np.arange(-8,8.1,1),np.arange(-14,14.1,1)):
        x=(np.nonzero(on.any(0))[0].min())-xs.min()*cell+dx; y=ys0.min()-ys.min()*cell+dy; v=sample(x,y); m=(v[3]>.5); e=(m!=ton).mean()
        if best is None or e<best[0]: best=(e,x,y)
    v=sample(best[1],best[2]); ok=(v[3]>.9)&ton; small=np.stack([v[i]/np.maximum(v[3],.01) for i in range(3)],-1)
    part={'dress':small[...,1]>33,'hair':(small[...,0]<32)&(np.indices(ton.shape)[0]<30)}; part['skin']=~part['dress']&~part['hair']&(small[...,0]>40)&(small[...,1]>6)&(small[...,1]<30)&(np.indices(ton.shape)[0]<90)
    maps={}
    for k,m in part.items():
        m=m&ok; X=small[m]; Y=tl[m]; b=[np.polyfit(X[:,0],Y[:,i],1) for i in range(3)]; maps[k]=b; print(k,m.sum(),np.round(b,2).tolist())
    import glob
    pal=np.unique(np.concatenate([(lambda a:a[a[...,3]>0][:,:3])(np.asarray(Image.open(f).convert('RGBA'))) for f in glob.glob(ART+'guest-woman-23*.png')]),axis=0)
    print('fit',best,'palette',len(pal)); return maps,pal
MAPS,PAL=game_colours(); PLAB=rgb2lab(PAL[None]/255.)[0]
def recolour(img,k):
    l=rgb2lab(np.clip(img,0,1)); return np.stack([np.polyval(MAPS[k][i],l[...,0]) for i in range(3)],-1).astype(np.float32)   # LAB from now on
def skinhair(img):
    l=rgb2lab(np.clip(img,0,1)); s,h=recolour(img,'skin'),recolour(img,'hair'); dark=np.clip((40-ndi.gaussian_filter(l[...,0],.7))/8,0,1)*(np.indices(l.shape[:2])[0]<100); lip=np.clip((l[...,1]-26)/8,0,1)*.7
    out=s*(1-dark[...,None])+h*dark[...,None]; out[...,1]+=lip*14; return out
GOWN,ARMC,HEADC,HEAD2=recolour(GOWN,'dress'),recolour(ARMC,'skin'),skinhair(HEADC),skinhair(HEAD2); SHOE=rgb2lab(SHOE).astype(np.float32)
# the arm's shadow on her waist would stay behind when the arm moves, so the cloth there gets the light of the cloth below it
_m=gown.astype(float); _n=np.maximum(ndi.gaussian_filter(_m,9),1e-3); _k=ndi.gaussian_filter((((yy>150)&(yy<262))).astype(float),(10,1)); _aim=[np.median(GOWN[gown&(yy>265)&(yy<330)][:,i]) for i in range(3)]
for _i in range(3): _low=ndi.gaussian_filter(GOWN[...,_i]*_m,9)/_n; GOWN[...,_i]+=(_k*.8*np.maximum(_aim[_i]-_low,0) if _i==0 else _k*.8*(_aim[_i]-_low))

# ---- drawing: triangles of the picture, moved
class Canvas:
    def __init__(s,w,h): s.c=np.zeros((h,w,3),np.float32); s.a=np.zeros((h,w),bool)
    def mesh(s,img,mask,src,dst,shade=1.):
        """src, dst: rows x columns x 2, in source and canvas pixels."""
        h,w=s.a.shape; R,C=src.shape[:2]
        for r in range(R-1):
            for c in range(C-1):
                for t in (((r,c),(r,c+1),(r+1,c+1)),((r,c),(r+1,c+1),(r+1,c))):
                    p=np.array([src[i] for i in t]); q=np.array([dst[i] for i in t]); s.tri(img,mask,p,q,shade)
    def tri(s,img,mask,p,q,shade):
        h,w=s.a.shape; x0,y0=np.floor(q.min(0)).astype(int); x1,y1=np.ceil(q.max(0)).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,w-1),min(y1,h-1)
        if x1<x0 or y1<y0: return
        d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
        if abs(d)<1e-6: return
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        b=((X-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(Y-q[0,1]))/d; c=((q[1,0]-q[0,0])*(Y-q[0,1])-(X-q[0,0])*(q[1,1]-q[0,1]))/d; a=1-b-c; e=-1e-4
        i=(a>=e)&(b>=e)&(c>=e)
        if not i.any(): return
        sx=np.round(a*p[0,0]+b*p[1,0]+c*p[2,0]-.5).astype(int); sy=np.round(a*p[0,1]+b*p[1,1]+c*p[2,1]-.5).astype(int); i&=(sx>=0)&(sy>=0)&(sx<mask.shape[1])&(sy<mask.shape[0]); sx=np.clip(sx,0,mask.shape[1]-1); sy=np.clip(sy,0,mask.shape[0]-1); i&=mask[sy,sx]
        v=img[sy,sx][i]; 
        if shade!=1.: v=v*np.array([shade,.95,.95],np.float32)
        s.c[y0:y1+1,x0:x1+1][i]=v; s.a[y0:y1+1,x0:x1+1][i]=True
    def rigid(s,img,mask,at,to,deg,scale=1.,shade=1.,flip=False):
        """A piece turned about `at`, which lands on `to`. Positive degrees turn it clockwise as seen."""
        ys,xs=np.nonzero(mask); x0,x1,y0,y1=xs.min()-1,xs.max()+2,ys.min()-1,ys.max()+2
        src=np.array([[[x0,y0],[x1,y0]],[[x0,y1],[x1,y1]]],float); t=np.radians(deg); M=np.array([[np.cos(t),-np.sin(t)],[np.sin(t),np.cos(t)]]); d=(src-at)*SC*scale
        if flip: d[...,0]*=-1
        s.mesh(img,mask,src,d@M.T+to,shade)
    def shin(s,img,mask,a,b,knee,ankle):
        """Her lower leg, which shows under the hem when a foot is lifted: the skin of her own upper arm, in the gown's shade."""
        u=(b-a)/np.hypot(*(b-a)); v=np.array([-u[1],u[0]]); d=(ankle-knee)/max(np.hypot(*(ankle-knee)),1e-6); n=np.array([-d[1],d[0]]); L=np.hypot(*(b-a)); M=DENS*FINE; k=[.25,.6,.85,.97]; w=[.050,.040,.028,.026]
        src=np.array([[a+u*L*i-v*9,a+u*L*i+v*9] for i in k]); dst=np.array([[knee+(ankle-knee)*i-n*q*M,knee+(ankle-knee)*i+n*q*M] for i,q in zip((.45,.7,.9,1.03),w)]); s.mesh(img,mask,src,dst,.72)
    def small(s):
        """Down to game pixels: the average of each block, a little crisper, in her own colours."""
        h,w=s.a.shape; f=FINE; a=s.a.reshape(h//f,f,w//f,f).mean((1,3)); c=(s.c*s.a[...,None]).reshape(h//f,f,w//f,f,3).mean((1,3))/np.maximum(a,1e-3)[...,None]; onn=a>=.5
        k=onn.astype(np.float32); n=np.maximum(ndi.uniform_filter(k,3),1e-3); av=np.stack([ndi.uniform_filter(c[...,i]*k,3)/n for i in range(3)],-1); c=c+.55*(c-av)
        d=((c[...,None,:]-PLAB)*np.array([1,1.2,1.2])); best=(d**2).sum(-1).argmin(-1); out=np.zeros((h//f,w//f,4),np.uint8); out[onn,:3]=PAL[best[onn]]; out[onn,3]=255; return out

ROWS=np.r_[np.arange(118,640,14),652]; COLS=np.linspace(-1,1,9)
edgeL=np.array([np.nonzero(gown[min(y,H-1)])[0].min() if gown[min(y,H-1)].any() else 0 for y in range(H)],float); edgeR=np.array([np.nonzero(gown[y])[0].max() if gown[y].any() else 0 for y in range(H)],float)
for e in(edgeL,edgeR): 
    bad=np.arange(H)<124; e[bad]=e[124]; e[643:]=e[642]; e[:]=ndi.gaussian_filter1d(e,3)
AXIS=np.interp(np.arange(H),[118,200,255,320,470,640],[122,130,136,130,140,155])     # the middle of her, not of the train
YH,YK,YF=322,475,632            # hip, knee, sole
def ik(a,b,l1,l2,way):
    d=b-a; n=np.hypot(*d); n=min(max(n,abs(l1-l2)+1e-3),(l1+l2)*.999); u=d/max(np.hypot(*d),1e-6); c=(l1*l1+n*n-l2*l2)/(2*l1*n); s=np.sqrt(max(0,1-c*c)); v=np.array([-u[1],u[0]])*way; return a+u*c*l1+v*s*l1,a+u*n
def bend(points,t):
    """A smooth line through joints: t in the same measure as each joint's own number."""
    k=np.array([p[0] for p in points]); q=np.array([p[1] for p in points]); from scipy.interpolate import PchipInterpolator
    f=PchipInterpolator(k,q,axis=0); return f(t),f.derivative()(t)
PIN=int(np.nonzero(ROWS==314)[0][0]); SKIRT=np.array([[[edgeR[min(y,H-1)]+3,y] for y in ROWS[PIN:]],[[edgeL[min(y,H-1)]-3,y] for y in ROWS[PIN:]]],float)/PPM      # its front and back edge in the picture, in metres
def draw(pose,size=(216,192),origin=None,want=None):
    """pose, in metres, y up, she faces right: hip (x,y), lean and bow of her back, look of her head, hands, feet, train. origin: where 0,0 is on the canvas, in game pixels."""
    w,h=size; ox,oy=origin or (w/2,h-8); cv=Canvas(w*FINE,h*FINE); M=DENS*FINE
    px=lambda p:np.array([(ox*FINE)+p[0]*M,(oy*FINE)-p[1]*M]); sc=lambda v:v*SC
    hip=px(pose['hip']); lean,bow=np.radians(pose.get('lean',0)),np.radians(pose.get('bow',0))
    up=lambda a:np.array([np.sin(a),-np.cos(a)])
    waist=hip+up(lean)*sc(YH-250); chest=waist+up(lean+bow*.5)*sc(250-175); neck=chest+up(lean+bow)*sc(175-118)
    top=lean+bow; across=lambda a:np.array([np.cos(a),np.sin(a)])
    feet=[]
    for k in('near','far'):
        f=pose[k]; ankle=px(f[:2])-np.array([0,sc(14)]); knee,ankle2=ik(hip,ankle,sc(YK-YH),sc(YF-14-YK),f[3] if len(f)>3 else -1); feet.append((knee,ankle2,f[2] if len(f)>2 else 0))
    front,back=(0,1) if feet[0][1][0]>=feet[1][1][0] else (1,0)
    if pose.get('front') is not None: front,back=(0,1) if pose['front']=='near' else (1,0)
    # where every bit of the gown goes; from the hips down the cloth has been worked out before (cloth.c)
    body=[(118,neck),(175,chest),(250,waist),(YH,hip)]
    legs=[]
    for i in(front,back): knee,ank,_=feet[i]; d=ank-knee; legs.append([(YK,knee),(YF-14,ank),(YF+20,ank+d/max(np.hypot(*d),1)*sc(34))])
    lines=[bend(body+l,ROWS.astype(float)) for l in legs]; gsrc=np.zeros((len(ROWS),len(COLS),2)); gdst=np.zeros_like(gsrc); tx,ty=pose.get('train',(0,0))
    for r,y in enumerate(ROWS):
        yi=min(y,H-1); l,m,rr=edgeL[yi]-3,AXIS[yi],edgeR[yi]+3
        for c,k in enumerate(COLS):
            x=m+(k*(rr-m) if k>0 else -k*(l-m)); gsrc[r,c]=(x,y); f=(k+1)/2; f=f*f*(3-2*f); down=np.clip((y-YH)/(YF-YH),0,1)
            p=lines[1][0][r]*(1-f)+lines[0][0][r]*f; d=lines[1][1][r]*(1-f)+lines[0][1][r]*f; d=d/max(np.hypot(*d),1e-6); n=np.array([d[1],-d[0]])
            wide=(x-m); 
            if k<0: wide*=1-pose.get('gather',0)*down
            gdst[r,c]=p+n*wide*SC+np.array([tx*M,-ty*M])*down**2*max(0,-k)
    fl=pose.get('ground')
    if fl is not None: gdst[...,1]=np.minimum(gdst[...,1],oy*FINE-fl*M+2)
    if want=='grid': return dict(grid=gdst,body=body,neck=neck,chest=chest,waist=waist,hip=hip,top=top,feet=feet,px=px)
    if want=='skeleton':
        m=lambda p:[(p[0]-ox*FINE)/M,(oy*FINE-p[1])/M]
        return [m(gdst[PIN,-1]),m(gdst[PIN+1,-1]),m(gdst[PIN,0]),m(gdst[PIN+1,0])],[m(p) for i in(0,1) for p in(hip,feet[i][0],feet[i][1])]
    if pose.get('cloth') is not None:
        fr_,bk_=(np.stack([ox*FINE+e[:,0]*M,oy*FINE-e[:,1]*M],-1) for e in pose['cloth']); l,rr=gsrc[PIN:,0,0],gsrc[PIN:,-1,0]; k=(gsrc[PIN:,:,0]-l[:,None])/(rr-l)[:,None]
        gdst[PIN:]=bk_[:,None]*(1-k[...,None])+fr_[:,None]*k[...,None]
    # far arm, far shoe, near shoe, then head, gown, near arm
    shoulder=lambda far:chest+(neck-chest)*(29/57.)*1.0+across(top)*sc((-15 if not far else 2))
    def one_arm(hand,far):
        sh=shoulder(far); t=px(hand); el,t=ik(sh,t,sc(np.hypot(*(E-S))),sc(np.hypot(*(F-E))),pose.get('elbow',-1) if not far else pose.get('elbow2',pose.get('elbow',-1)))
        a=lambda p,q:np.degrees(np.arctan2(q[1]-p[1],q[0]-p[0])); shade=.8 if far else 1.
        cv.rigid(ARMC,upper,S,sh,a(sh,el)-a(S,E),shade=shade); cv.rigid(ARMC,fore,E,el,a(el,t)-a(E,F),shade=shade); return t
    if pose.get('hand2') is not None: one_arm(pose['hand2'],True)
    for i,(m,at) in((1,(shoeF,np.array([178.,614]))),(0,(shoeN,np.array([146.,624])))):
        knee,ank,pitch=feet[i]; cv.shin(ARMC,upper,S,E,knee,ank)
        cv.rigid(SHOE,shoeN,np.array([150.,626]),ank,pitch,shade=1.)
    hd=pose.get('head',0); mask,img,nk=(head2,HEAD2,NECK2) if pose.get('talk') else (head,HEADC,NECK)
    base=neck+(chest-neck)*0+across(top)*sc(NECK[0]-122)*.6
    # the neck bends evenly from collar to jaw
    ys,xs=np.nonzero(mask); rows=np.r_[ys.min()-1,np.linspace(92,NECK[1]+16,7)]; cols=np.array([xs.min()-1,(xs.min()+xs.max())/2,xs.max()+2]); src=np.stack(np.meshgrid(cols,rows),-1).astype(float); dst=np.zeros_like(src); hr=np.radians(hd)
    piv=np.array([nk[0],98.])-nk; pv=base+(np.array([[np.cos(top+hr*.5),-np.sin(top+hr*.5)],[np.sin(top+hr*.5),np.cos(top+hr*.5)]])@piv)*SC
    for r,y in enumerate(rows):
        k=np.clip((NECK[1]-y)/(NECK[1]-92),0,1); a=top+hr*(k*k*(3-2*k)); R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
        for c in range(3):
            dst[r,c]=(R@(src[r,c]-nk))*SC+base if y>98 else pv+(np.array([[np.cos(top+hr),-np.sin(top+hr)],[np.sin(top+hr),np.cos(top+hr)]])@(src[r,c]-nk-piv))*SC
    cv.mesh(img,mask,src,dst)
    cv.mesh(GOWN,gown,gsrc,gdst)
    if pose.get('hand') is not None: one_arm(pose['hand'],False)
    return cv
STAND=dict(hip=(0,.895),lean=0,near=(.03,.0,0),far=(.12,.03,0),hand=(.2,1.17),hand2=None)
if __name__=='__main__':
    tests=[STAND,dict(STAND,hand2=(.45,1.3),hand=(.5,1.25)),
     dict(hip=(0,.84),lean=-22,bow=8,head=14,near=(.42,.0,-12),far=(.2,.0,-8),hand=(.42,1.22),hand2=(.42,1.24),talk=1),
     dict(hip=(0,.84),lean=22,bow=10,head=-20,near=(.3,.0,0),far=(-.3,.08,30),hand=(.62,1.1),hand2=(.62,1.12)),
     dict(hip=(0,.72),lean=-34,bow=20,head=20,near=(.5,.0,-25),far=(.34,.0,-15),hand=(.2,1.0),hand2=(.2,1.02)),
     dict(hip=(0,.17),lean=-14,bow=14,head=-8,near=(.8,.03,-78),far=(.78,.09,-70),hand=(.42,.6),hand2=(-.35,.02),talk=1,elbow2=1)]
    ims=[draw(t).small() for t in tests]; w=sum(i.shape[1] for i in ims); o=Image.new('RGB',(w,192),(120,110,115)); x=0
    for i in ims: i=Image.fromarray(i); o.paste(i,(x,0),i); x+=i.width
    ref=Image.open(ART+'guest-woman-23-side.png').convert('RGBA'); o.paste(ref,(10,33),ref); o.resize((w*3//2,288),0).save('lady.png')
    b=draw(tests[5]); 
