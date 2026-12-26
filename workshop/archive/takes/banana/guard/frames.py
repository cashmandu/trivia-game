"""python3 frames.py <art folder>: the red museum guard at the wall, picture by picture: he turns to it with the banana that Carter gave him,
holds it under the tape and presses the tape down. Writes his strip, and where his hands are, for the take."""
import os,sys,json
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as ndi
from skimage.color import rgb2lab,lab2rgb
sys.path.insert(0,'/home/user/trivia-game/workshop/tools')
import types;sys.modules['sklearn']=types.ModuleType('sklearn');sys.modules['sklearn.cluster']=types.ModuleType('c');sys.modules['sklearn.cluster'].KMeans=None # not needed here
import pixels as px
import doll
from doll import *
load()
A=lambda x,y:np.array([x,y],float)
FAR=A(1266,210)                                       # his far shoulder
def nofloor(im,a):
    """the shadow on the floor and the light between the legs are not him"""
    v=np.asarray(im).astype(int);pale=(v[...,:3].min(-1)>135)&(v[...,:3].max(-1)-v[...,:3].min(-1)<16);pale=ndi.binary_dilation(ndi.binary_opening(pale,iterations=5),iterations=3)
    a=a.copy();a[pale]=0;return a
# ---- the half-turned guard, from the third figure of the sheet, turned the other way
def quarter(legs=True):
    box=(430,60,655,722);c=SHEET.crop(box).resize((225*K,662*K),Image.BICUBIC).convert('RGBA');a=np.asarray(background(SHEET).crop(box).resize(c.size,Image.BILINEAR)).copy()
    yy,xx=np.mgrid[:662*K,:225*K];x=xx/K+box[0];y=yy/K+box[1]
    a[(y>436)|((y>424)&(x>470)&(x<590)&(y>424+(np.abs(x-527)<14)*0+12))]=0
    c.putalpha(Image.fromarray(a));o=box
    pocket=c.crop(tuple(int((v-o[i%2])*K) for i,v in enumerate((575,258,600,282)))).transpose(Image.FLIP_LEFT_RIGHT)
    arr=np.asarray(c).astype(float).copy();r0,r1=(255-o[1])*K,(287-o[1])*K;x0,x1=(573-o[0])*K,(603-o[0])*K # the breast pocket goes ...
    t=np.linspace(0,1,r1-r0)[:,None,None];mean=lambda r:ndi.uniform_filter1d(arr[r-6:r+6,x0:x1].mean(0),9,axis=0)[None]
    w=np.asarray(Image.new('L',(x1-x0,r1-r0),0)).astype(float);w[2:-2,3:-3]=1;w=ndi.gaussian_filter(w,1.5)[...,None]
    arr[r0:r1,x0:x1,:3]=(arr[r0:r1,x0:x1]*(1-w)+(mean(r0)*(1-t)+mean(r1)*t)*w)[...,:3];c=Image.fromarray(arr.clip(0,255).astype(np.uint8))
    m=Image.new('L',pocket.size,0);ImageDraw.Draw(m).rectangle((3,3,pocket.width-4,pocket.height-4),fill=255);pocket.putalpha(m.filter(ImageFilter.GaussianBlur(2)))
    c.alpha_composite(pocket,((497-o[0])*K,(262-o[1])*K)) # ... to the side that is his left once he is turned round
    if not legs: return c,o
    legs=(45,400,205,722);l=SHEET.crop(legs).resize((160*K,322*K),Image.BICUBIC).convert('RGBA');la=np.asarray(background(SHEET).crop(legs).resize(l.size,Image.BILINEAR)).copy()
    yy,xx=np.mgrid[:322*K,:160*K];lx=xx/K+legs[0];ly=yy/K+legs[1];la[(ly<424)|((ly<640)&((lx<72)|(lx>182)))]=0;la=nofloor(l,la);lv=np.asarray(l).astype(int)[...,:3];la[ndi.binary_dilation((lv.min(-1)>85)&(lx>108)&(lx<144)&(ly<664),iterations=2)&(lx>108)&(lx<144)&(ly<664)]=0;l.putalpha(Image.fromarray(la))
    out=Image.new('RGBA',(W*K,H*K),(0,0,0,0));tmp=Image.new('RGBA',(300*K,H*K),(0,0,0,0))
    # both onto one floor: the legs of the standing man under the turned one. The middle of his belt is at 527 there and at 126 here
    tmp.alpha_composite(l,((150-(126-legs[0]))*K,(legs[1]-BOX[1])*K));tmp.alpha_composite(c,((150-(527-o[0]))*K,(o[1]-BOX[1])*K))
    tmp=tmp.transpose(Image.FLIP_LEFT_RIGHT);out.alpha_composite(tmp.crop((0,0,300*K,H*K)).crop((max(0,(150-(X0-BOX[0]))*K),0,300*K,H*K)),(max(0,(X0-BOX[0]-150)*K),0));return out
# ---- red
KEYS=['222f2a','2a3a33','324038','31443a','3b4b47','394e42','415449','42594c','4d6658','546959'];TO=['3a0611','5a0a1a','6a0d1f','7b0f24','7b0f24','8b1229','9b152d','a9192f','b71e37','cf3549']
h=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)],float);lum=lambda c:c@np.array([.3,.59,.11])
order=np.argsort([lum(h(k)) for k in KEYS]);LK=np.array([lum(h(KEYS[i])) for i in order]);LT=np.array([h(TO[i]) for i in order])
def red(im,black):
    """green cloth in crimson, as dark or light as it was; black: a mask of what is black on purpose"""
    a=np.asarray(im).astype(float);r,g,b=a[...,0],a[...,1],a[...,2];l=lum(a[...,:3])
    cloth=(g>r*1.06)&(g>=b*.98)&(~black|((g>r*1.2)&(l>24)));dark=(l<62)&(a[...,:3].max(-1)-a[...,:3].min(-1)<22)&~black
    m=ndi.gaussian_filter((cloth|dark).astype(float),.7)[...,None]
    lit=l*1.09+1.5 # as bright as he is from the front
    to=np.stack([np.interp(lit,LK,LT[:,i]) for i in range(3)],-1);a[...,:3]=a[...,:3]*(1-m)+to*m
    return Image.fromarray(a.clip(0,255).astype(np.uint8))
def zones(*polys):
    m=Image.new('L',(W*K,H*K),0);d=ImageDraw.Draw(m)
    for p in polys:d.polygon([((x-BOX[0])*K,(y-BOX[1])*K) for x,y in p],fill=255)
    return np.asarray(m)>0
SIDE_BLACK=zones([(1210,112),(1232,100),(1266,106),(1268,115),(1240,117),(1212,122)],[(1250,184),(1242,188),(1234,200),(1226,212),(1225,220),(1232,221),(1242,208),(1251,198)],[(1180,672),(1235,668),(1300,682),(1305,722),(1180,722)],[(1222,118),(1300,118),(1300,150),(1222,150)])
flip=lambda pts:[(X0-(x-527),y) for x,y in pts] # from the third figure to the turned one
TURNED_BLACK=zones(flip([(500,120),(560,112),(600,132),(598,138),(560,132),(528,132),(505,132)]),flip([(548,205),(562,205),(567,225),(568,262),(560,272),(552,255),(550,230)]),flip([(534,160),(592,130),(592,190),(534,190)]),[(1160,672),(1330,672),(1330,722),(1160,722)])
# ---- one picture of him from the side
def side(near,far,hand='palm',dn=None,df=None,inside=False):
    """near, far: his wrists (None: out of sight). dn, df: which way the hands point. inside: the near hand is in his jacket"""
    layer=Image.new('RGBA',(W*K,H*K),(0,0,0,0))
    if far is not None:
        e=elbow(FAR,far);put(layer,'upper',FAR,e,dark=.8);put(layer,'fore',e,far,dark=.86);put(layer,'far palm',far,far+df,False,dark=.95)
    if inside=='half': put(layer,hand,near,near+dn,False)
    layer.alpha_composite(BODY)
    if near is not None:
        e=elbow(S,near);clip=None
        put(layer,'fore',e,near);
        if not inside: put(layer,hand,near,near+dn,False)
        put(layer,'upper',S,e)
    return layer
BODY=body()
def trim(c):
    a=np.asarray(c).copy();low=int((600-BOX[1])*K);a[low:,:,3]=nofloor(c.crop((0,low,c.width,c.height)),a[low:,:,3]);return Image.fromarray(a)
BODY=trim(BODY)
def turn(v,deg):
    t=np.radians(deg);return A(v[0]*np.cos(t)-v[1]*np.sin(t),v[0]*np.sin(t)+v[1]*np.cos(t))
def way(deg): return A(np.cos(np.radians(deg)),-np.sin(np.radians(deg))) # 180 is left, 90 up
smooth=lambda t:t*t*(3-2*t)
def keys(k):
    def at(n):
        if n<=k[0][0]:return np.array(k[0][1],float)
        for (a,x),(b,y) in zip(k,k[1:]):
            if n<=b:return np.array(x,float)+(np.array(y,float)-np.array(x,float))*smooth((n-a)/(b-a))
        return np.array(k[-1][1],float)
    return at

# ---- what he does. A picture each: near wrist, far wrist, which hand, which way each points, whether the near one is in his jacket
WALL=json.load(open('/tmp/work/guard/wall.json'))
PINCH=A(-23,-35)                                      # from the far wrist to the spot between its thumb and fingers, as it is on the sheet
def tape_end(state): return A(*WALL['tape'][int(round(state*10))][:2])
def pinch(state,deg=114): # the far wrist and hand when it has the end of the tape
    return tape_end(state)-turn(PINCH,114-deg)
FAR_LOW,NEAR_LOW=A(1236,330),A(1262,392)
OUT=A(1168,197)                                       # his near wrist with the banana held against the wall
FLAT=A(1123,234);FLAT_FAR=A(1131,199)                 # both palms on the tape
plan=[]                                               # (kind, near, far, hand, near way, far way, inside, state of the tape, where the banana is)
def add(near,far,hand='grip',dn=180,df=114,inside=False,tape=6,banana=None): plan.append(dict(kind='side',near=near,far=far,hand=hand,dn=dn,df=df,inside=inside,tape=tape,banana=banana))
def half(tape=6): plan.append(dict(kind='quarter',tape=tape,banana='on' if tape<6 else None))
L=lambda a,b,t:a+(b-a)*t
half();half()                                         # he has the banana in his left hand: Carter gave it to him. banana: 0 in front of his chest, 1 against the wall
for near,far,dn,df in ((A(1236,352),None,215,0),(A(1216,306),A(1208,292),190,166),(A(1210,262),A(1174,273),162,156)): add(near,far,dn=dn,df=df,banana=0)
HELD,TILT=A(1209,241),146                             # held up in front of his chest, out of the way, while his right hand sees to the tape
up=lambda s:L(114,150,s-5)                            # it hangs down: he takes its end from below and lifts it
pull=[6,6,6,5.9,5.7,5.45,5.2,5.05,5]                    # the tape comes away from the wall, out of the way
for s in pull: add(HELD,pinch(s,up(s)),dn=TILT,df=up(s),tape=s,banana=0)
for t in (.12,.35,.6,.82,.95,1): add(L(HELD,OUT,t),pinch(5),dn=L(TILT,152,t),tape=5,banana=t)
add(OUT,pinch(5),dn=152,tape=5,banana='on')
press=[4.7,4.2,3.6,3.0,2.4,1.8,1.2,.7,.3,0]           # and over the banana
for s in press: add(OUT,pinch(s,L(110,116,s/5)),dn=152,df=L(110,116,s/5),tape=s,banana='on')
stroke=[(A(1171,204),'grip',150,.25),(A(1163,216),'palm',142,.55),(A(1146,226),'palm',130,.8),(A(1130,232),'palm',122,.95),(FLAT,'palm',120,1)]
for near,hand,dn,t in stroke: add(near,L(pinch(0,110),FLAT_FAR,t),hand=hand,dn=dn,df=L(110,112,t),tape=0,banana='on')
HOLD=len(plan);
for i in range(13): add(FLAT,FLAT_FAR,hand='palm',dn=120,df=112,tape=0,banana='on')
back=[(A(6,2),A(6,1)),(A(16,8),A(15,5)),(A(22,12),A(21,8))]
for a,b in back: add(FLAT+a,FLAT_FAR+b,hand='palm',dn=121,df=113,tape=0,banana='on')
for i in range(7): add(FLAT+(23,13),FLAT_FAR+(22,9),hand='palm',dn=121,df=113,tape=0,banana='on') # does it hold?
for near,far,hand,dn,df in ((A(1168,280),A(1176,250),'palm',140,130),(A(1206,336),A(1210,300),'grip',200,170),(A(1236,372),None,'grip',235,0)): add(near,far,hand=hand,dn=dn,df=df,tape=0,banana='on')
half(0);half(0)
def drawn(p):
    if p['kind']=='quarter': return red(quarter(),TURNED_BLACK)
    im=side(p['near'],p['far'],p['hand'],way(p['dn'])*50,way(p['df'])*50 if p['far'] is not None else None,p['inside']);return red(im,SIDE_BLACK)
# ---- small
HALF=43;SIZE=(2*HALF,154)
def small(im,palette):
    a=np.asarray(im).astype(np.float32)/255;alpha=a[...,3];cell=CELL*K
    solid=(alpha>.5).astype(np.float32);lab=rgb2lab(px.clean_edges(a[...,:3],alpha,reach=2)).astype(np.float32)
    x,y=(X0-BOX[0])*K,(Y0-BOX[1])*K;pad=int(HALF*cell);lab=np.pad(lab,((0,pad),(pad,pad),(0,0)),mode='edge');solid=np.pad(solid,((0,pad),(pad,pad)));x+=pad
    top=int(154*cell-y)+2
    if top>0: lab=np.pad(lab,((top,0),(0,0),(0,0)),mode='edge');solid=np.pad(solid,((top,0),(0,0)));y+=top
    box=(x-HALF*cell,y-154*cell,x+HALF*cell,y);s,cov=px.shrink_crisply(lab,solid,box,SIZE,cell)
    light=50+(s[...,0]-50)*px.CONTRAST;s[...,0]=np.clip(light+px.LIFT*(1-np.clip(light,0,100)/100)**2,0,100)
    on=px.fill_pinholes(px.tidy_outline(cov>=px.SOLID),s);calm=np.full(on.shape,px.CALM);calm[:36]=px.CALM/2
    return px.paint(s,on,palette,calm)
def make(p,palette):
    a=small(drawn(p),palette)
    for y,x in np.argwhere((a[88:,:,:3].min(-1)>170)&(a[88:,:,3]>0)): a[88+y,x]=a[88+y,x+1] if a[88+y,x+1,3] and a[88+y,x+1,:3].min()<120 else a[88+y,x-1] # a crumb of the light between his legs
    return a
if __name__=='__main__':
    art=sys.argv[1];own=np.concatenate([a[a[...,3]>0][:,:3] for a in (px.load(f'{art}/museum-guard{n}.png') for n in ('','-palm','-walk','-talk'))])
    found,times=np.unique(own,axis=0,return_counts=True);found=found[times>3];before=f'{art}/museum-guard-taping.png';walk=[]
    if os.path.exists(before): # made again: in the colours he has there, and with his way over behind it (walk.py)
        s=px.load(before);n=18*SIZE[0];walk=[s[:,-n:]];s=s[:,:-n];found=np.unique(s[s[...,3]>0][:,:3],axis=0)
    palette=rgb2lab(found[None]/255.)[0]
    from multiprocessing import Pool
    done,index,todo={},[],[]
    for p in plan:
        k=json.dumps({a:(np.round(b,2).tolist() if isinstance(b,np.ndarray) else b) for a,b in p.items() if a not in('tape','banana')})
        if k not in done: done[k]=len(todo);todo.append(p)
        index.append(done[k])
    with Pool(4) as pool: pics=pool.starmap(make,[(p,palette) for p in todo])
    strip=np.concatenate([*pics,*walk],1);px.save(strip,f'{art}/museum-guard-taping.png')
    rows=[dict(picture=i,tape=p['tape'],banana=p['banana'],near=None if p.get('near') is None else [float(v) for v in p['near']],dn=p.get('dn')) for i,p in zip(index,plan)]
    json.dump(dict(strip=dict(art='art/museum-guard-taping.png',frames=len(pics),size=[.94,1.85]),rows=rows),open('/tmp/work/guard/strip.json','w'))
    print(len(plan),'pictures of the take,',len(pics),'different; hold from',HOLD)
    n=min(len(pics),40);cols=10;out=Image.new('RGB',(cols*SIZE[0]*2,((n+cols-1)//cols)*110*2),(200,205,215))
    for i in range(n):
        m=Image.fromarray(pics[i]).crop((0,0,SIZE[0],110)).resize((SIZE[0]*2,220),0);out.paste(m,((i%cols)*SIZE[0]*2,(i//cols)*220),m)
    out.save('/tmp/strip.png')
