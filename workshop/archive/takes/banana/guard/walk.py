"""python3 walk.py <art folder> <take to write>: the red museum guard goes over to the wall, half-turned to us, picture by picture. Head and body are
those of the third figure on the sheet, who walks just like that. Only his legs and the arm behind him move. The pictures go after
the ones frames.py has made, in the same strip. The take
says where he is in each of them."""
import sys,json
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from frames import *
import legs as lg
STILL=39                                               # so many pictures frames.py has made
FPS=12;WAY=1.5403                                      # metres from where he scolds her to the wall
METRE=357;FLOOR=716;SINK=.45                           # pixels of the sheet in a metre; how much a step toward us goes down in the picture
T0=.35;T=1.5;N=int(T*FPS)                              # to get going and to stop, and the whole way, in seconds
v=WAY/(T-T0)
def body_at(t):
    t=min(max(t,0),T)
    if t<T0: return v*(t**2/(2*T0))
    if t>T-T0: return WAY-v*((T-t)**2/(2*T0))
    return v*(t-T0/2)
# where each foot lands, and from when to when it is in the air
STEPS={'near':[(.0,.42,.56),(.80,1.18,WAY)],'far':[(.40,.82,1.14),(1.14,1.46,WAY)]}
def foot(which,t):
    """The ankle ahead of the hip and above the floor, in metres, and how far the toe points up"""
    turned=lambda x,p:(x*np.cos(np.radians(p))+lg.ANKLE*np.sin(np.radians(p)),x*np.sin(np.radians(p))-lg.ANKLE*np.cos(np.radians(p)))
    def ground(s,p):
        on=lg.HEEL if p>0 else lg.BALL;x,y=turned(on,p);return s+on-x,-y
    s=0.;pitch=0.;last=-9
    for i,(a,b,to) in enumerate(STEPS[which]):
        closing=i==1
        if t<a:
            pitch=max(-32*max(0,1-(a-t)/.2),-32) if t>a-.2 else (11*max(0,1-(t-last)/.09) if last>0 else 0);break
        if t<b:
            u=(t-a)/(b-a);land=0 if closing else 11
            p=np.interp(u,[0,.3,.65,.9,1],[-32,-34,-8,land,land]);A0,B0=ground(s,-32),ground(to,land);ease=u-.1*np.sin(2*np.pi*u)
            return A0[0]+(B0[0]-A0[0])*ease-body_at(t),A0[1]+(B0[1]-A0[1])*u+.05*np.sin(np.pi*u**.8),p
        s=to;last=b;pitch=0
        if i==len(STEPS[which])-1: pitch=0
    x,y=ground(s,pitch);return x-body_at(t),y,pitch
sheet=np.asarray(SHEET.convert('RGB')).astype(np.float32)/255;man=np.dstack([sheet,np.asarray(background(SHEET)).astype(np.float32)/255])
OFF=(380,60);man=man[OFF[1]:,OFF[0]:720]                # a part of the sheet round the third figure, and room below him
man=np.pad(man,((0,60),(0,0),(0,0)));man[-60:,:,:3]=.9
at=lambda pts:[(x-OFF[0],y-OFF[1]) for x,y in pts]
CLOTH=at([(537,436),(534,457),(543,480),(549,500),(553,540),(555,580),(559,620),(561,676),(580,669),(604,665),(602,600),(600,540),(597,500),(597,470),(597,436)])
SHOE=at([(562,677),(583,667),(604,662),(612,670),(636,676),(637,692),(622,704),(592,707),(563,711)])
HIP,KNEE,ANK=at([(567,430),(577,548),(585,672)])
leg=lg.Leg(man,CLOTH,[HIP,KNEE,ANK],440-OFF[1]);shoe=lg.Shoe(man,SHOE,ANK,SINK);BASE=12 # his shoe points up that much on the sheet
HIPS={'near':0.,'far':-58.}                            # the other hip is that much further to the left
TALL=(FLOOR-430)/METRE
THIGH,SHIN=.352,.368                                  # as long as on the sheet: his knees are nearly straight when he stands
def stand(t):
    """how much lower he is with his feet apart, and how far ahead the foot nearest to us is: that one is at the bottom of the picture"""
    def need(t):
        out=0
        for n in ('near','far'):
            x,y,_=foot(n,t);R=(THIGH+SHIN)*.992;out=max(out,TALL-(y+np.sqrt(max(.01,R*R-x*x))))
        return out
    return float(np.mean([need(t+d/FPS) for d in (-1,-.5,0,.5,1)])),float(np.mean([max(0,foot('near',t+d/FPS)[0],foot('far',t+d/FPS)[0]) for d in (-.5,0,.5)]))
def legs_at(t,low,front):
    pic=np.zeros(man.shape[:2]+(3,),np.float32),np.zeros(man.shape[:2],np.float32)
    both=[(n,*foot(n,t)) for n in ('far','near')]
    if both[0][1]>both[1][1]: both=both[::-1]           # the one that is ahead is nearer to us
    for n,ahead,up,p in both:
        hip,ankle=np.array([0,TALL-low]),np.array([ahead,up]);thigh,shin=THIGH,SHIN
        knee=lg.knee_between(hip,ankle,thigh,shin)
        now=[np.array([HIP[0]+HIPS[n]+j[0]*lg.SEEN*METRE,FLOOR-OFF[1]-j[1]*METRE+(j[0]-front)*SINK*METRE*.5]) for j in (hip,knee,ankle)]
        piece=lg.over(shoe.pitched(p-BASE,now[2],man.shape[:2]),leg.bent(now,man.shape[:2]))
        pic=lg.over(pic,(piece[0]*(.84 if n=='far' else 1),piece[1]))
    rgb,al=pic;return Image.fromarray((np.dstack([rgb,al]).clip(0,1)*255).astype(np.uint8))
UP,o=quarter(False)
ARM=[(604,196),(611,212),(613,240),(610,260),(611,285),(616,300),(625,335),(637,370),(645,385),(644,404),(628,414),(612,409),(611,384),(605,368),(596,347),(585.5,322),(590,295),(594,262),(596,225)]
SHOULDER=(603,214)
def upper(t):
    """his body, with the arm behind it swung a little against the leg on that side"""
    m=Image.new('L',UP.size,0);ImageDraw.Draw(m).polygon([((x-o[0])*K,(y-o[1])*K) for x,y in ARM],fill=255)
    arm=UP.copy();arm.putalpha(Image.fromarray(np.minimum(np.asarray(m),np.asarray(UP.split()[3]))))
    rest=np.asarray(UP).copy();yy=np.mgrid[:UP.height,:UP.width][0]/K+o[1];gone=(np.asarray(m.filter(ImageFilter.MaxFilter(5)))>0)&(yy>304);rest[gone&(np.mgrid[:UP.height,:UP.width][1]/K+o[0]>585),3]=0
    lead=np.clip(foot('near',t)[0]-foot('far',t)[0],-.6,.6)/.6 # 1 with that leg ahead: then the arm is as far back as on the sheet
    big=Image.new('RGBA',(UP.width+60*K,UP.height),(0,0,0,0));big.alpha_composite(arm)
    big=big.rotate(9*(1-lead)/2*1.0,Image.BICUBIC,center=((SHOULDER[0]-o[0])*K,(SHOULDER[1]-o[1])*K))
    big.alpha_composite(Image.fromarray(rest));return big
def picture(t):
    low,front=stand(t)
    L=legs_at(t,low,front);L=L.resize((L.width*K,L.height*K),Image.BICUBIC);u=upper(t)
    big=Image.new('RGBA',(300*K,H*K+80),(0,0,0,0)) # the middle of his belt, 527 on the sheet, comes to 150
    big.alpha_composite(L.crop((max(0,(527-150-OFF[0])*K),0,L.width,L.height)),(max(0,(OFF[0]-527+150)*K),(OFF[1]-BOX[1])*K))
    d=int(round((low-front*SINK*.5)*METRE*K));big.alpha_composite(u,((150-(527-o[0]))*K,(o[1]-BOX[1])*K+d))
    big=big.transpose(Image.FLIP_LEFT_RIGHT);out=Image.new('RGBA',(W*K,H*K),(0,0,0,0))
    out.alpha_composite(big.crop((max(0,(150-(X0-BOX[0]))*K),0,300*K,H*K)),(max(0,(X0-BOX[0]-150)*K),0));return out,d
def black(im):
    """shoes, tie and peak: what the turned picture says, and the shoes wherever they are now"""
    a=np.asarray(im).astype(int);dark=(a[...,:3].max(-1)<78)&(a[...,:3].max(-1)-a[...,:3].min(-1)<16);m=np.zeros(dark.shape,bool);y=np.mgrid[:a.shape[0],:a.shape[1]][0]/K+BOX[1]
    dark&=(y>640)&(a[...,3]>0);return ndi.binary_dilation(ndi.binary_opening(dark,iterations=2),iterations=3)
if __name__=='__main__':
    art=sys.argv[1];own=np.concatenate([a[a[...,3]>0][:,:3] for a in (px.load(f'{art}/museum-guard{n}.png') for n in ('','-palm','-walk','-talk'))])
    found,times=np.unique(own,axis=0,return_counts=True);palette=rgb2lab(found[times>6][None]/255.)[0]
    from concurrent.futures import ProcessPoolExecutor
    ts=[(i+.5)/FPS for i in range(N)]
    def one(t):
        im,d=picture(t);TB=np.roll(TURNED_BLACK,d,0);TB[int((640-BOX[1])*K):]=False
        return small(red(im,TB|black(im)),palette)
    globals()['one']=one
    pics=list(ProcessPoolExecutor(4).map(one,ts))
    WALL=(-17.552,3.652);START=(-18.925,4.35);ways=[body_at(t)/WAY for t in ts][:-1]+[1]
    strip=px.load(f'{art}/museum-guard-taping.png')[:,:STILL*SIZE[0]]
    px.save(np.concatenate([strip,*pics],1),f'{art}/museum-guard-taping.png')
    json.dump({'about':'The guard goes over to the canvas, half-turned to us. Made by workshop/archive/takes/banana.','framesPerSecond':FPS,'count':N,
        'things':{'guard':{'picture':[STILL+i for i in range(N)],'at':[[round(START[0]+(WALL[0]-START[0])*w,4),0,round(START[1]+(WALL[1]-START[1])*w,4)] for w in ways]}}},
        open(sys.argv[2],'w'),separators=(',',':'));print(len(pics),'pictures')
