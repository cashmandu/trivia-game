"""python3 stroll.py <art folder> <takes folder>: the red museum guard walks over to the wall, seen from the side, picture by picture.
His own head and body from the side (doll.py), his own trouser leg and shoe bent at hip, knee and ankle, and his own arms, which swing against the legs.
Puts 24 pictures behind the 72 in his strip: in the first he only turns his head, the others are the walk. Writes the take "over to the canvas", and
has "taping up his own" begin with the last of them. Can be run again. In the game it took the place of walk.py, whose guard had bent knees and arms that never moved."""
import sys,json
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from frames import *
import legs as lg
lg.SEEN=1.                                             # quite from the side
FPS=12;WAY=1.5403;METRE=357;FLOOR=714
HIP_UP,THIGH,SHIN,ANKLE=.925,.432,.420,.085            # metres: how high the hip is when he stands, and his leg
lg.ANKLE=ANKLE
# ---- when each foot leaves the floor, when it lands, and how far on. Times in seconds
STEPS={'far':[(.08,.50,.50),(1.02,1.46,WAY+.03)],'near':[(.54,1.00,1.10),(1.52,1.92,WAY)]}
T=1.917;N=int(round(T*FPS))
sm=lambda u:u*u*(3-2*u)
OFFP,ONP=-46,16                                        # how much the toe points down as the foot leaves the floor, and up as it lands
def ground(s,p):
    """the ankle of a foot that stands at s, turned round its heel or its ball"""
    on=lg.HEEL if p>0 else lg.BALL;c,si=np.cos(np.radians(p)),np.sin(np.radians(p))
    return s+on-(on*c+ANKLE*si),-(on*si-ANKLE*c)
def foot(which,t):
    s=0.;last=-9.;steps=STEPS[which]
    for i,(a,b,to) in enumerate(steps):
        off=OFFP*(.5 if i==0 and which=='far' else .8 if i else 1);on=ONP*(.35 if i==len(steps)-1 else 1)
        if t<a:
            rise=.26;p=off*sm((t-(a-rise))/rise) if t>a-rise else 0.
            if last>0: p+=on*max(0,1-(t-last)/.09) if s else 0
            x,y=ground(s,p);return x,y,p
        if t<b:
            u=(t-a)/(b-a);p=np.interp(u,[0,.12,.45,.72,1],[off,off*1.08,-12 if off<-30 else -5,on*.9,on])
            A0,B0=ground(s,off),ground(to,on);x=A0[0]+(B0[0]-A0[0])*(u-.13*np.sin(2*np.pi*u)*.9);lift=(.022 if i==0 and which=='far' else .045)*np.sin(np.pi*min(1,u*1.25))**2+.012*np.sin(np.pi*u)
            return x,A0[1]+(B0[1]-A0[1])*sm(min(1,u/.62))+lift,p
        s=to;last=b;lastp=on
    p=lastp*max(0,1-(t-last)/.09);x,y=ground(s,p);return x,y,p
def body_at(t):
    """he leans into the first step, goes on evenly and comes to rest over his feet"""
    a,b=.55,.60;t0,t1=.06,1.90;t=min(max(t,t0),t1)-t0;L=t1-t0;v=WAY/(L-(a+b)/2)
    if t<a: return v*a*((t/a)**2/2)
    if t>L-b: return WAY-v*b*(((L-t)/b)**2/2)
    return v*(t-a/2)
sheet=np.asarray(SHEET.convert('RGB')).astype(np.float32)/255;man=np.dstack([sheet,np.asarray(background(SHEET)).astype(np.float32)/255])
OFF=(1100,330);man=man[OFF[1]:,OFF[0]:];man=np.pad(man,((0,80),(0,60),(0,0)));man[-80:,:,:3]=.9;man[:,-60:,:3]=.9
at=lambda pts:[(x-OFF[0],y-OFF[1]) for x,y in pts]
CLOTH=at([(1221,428),(1226,450),(1232,480),(1240,520),(1243,550),(1249,580),(1252,610),(1252,640),(1258,652),(1254,665),(1250,677),(1262,682),(1280,684),(1300,681),(1301,640),(1300,580),(1296,550),(1290,525),(1293,500),(1293,460),(1293,447),(1299,425)])
SHOE=at([(1250,677),(1262,683),(1280,685),(1300,682),(1300,703),(1296,707),(1281,710),(1272,707),(1262,713),(1248,717),(1230,717),(1215,714),(1207,709),(1205,705),(1211,697),(1225,691),(1238,687)])
HIP,KNEE,ANK=at([(1258,FLOOR-HIP_UP*METRE),(1267,537),(1277,FLOOR-ANKLE*METRE)])
leg=lg.Leg(man,CLOTH,[HIP,KNEE,ANK],434-OFF[1]);shoe=lg.Shoe(man,SHOE,ANK,0.)
def shoe_at(p,where,shape):
    """he goes to the left on the sheet, so the toe comes up the other way round"""
    c,s=np.cos(np.radians(p)),np.sin(np.radians(p));Y,X=np.indices(shape,dtype=np.float32);dx,dy=X-where[0],Y-where[1]
    # toe points to -x. Turning by +p lifts it: clockwise on the screen
    sx=c*dx+s*dy+shoe.ankle[0];sy=-s*dx+c*dy+shoe.ankle[1]
    take=lambda a,m:ndi.map_coordinates(a,[sy,sx],order=1,mode=m)
    return np.stack([take(shoe.rgb[...,i],'nearest') for i in range(3)],-1),take(shoe.mask,'constant')
def pelvis(t):
    def most(t):
        out=HIP_UP
        for n in STEPS:
            x,y,_=foot(n,t);R=(THIGH+SHIN)*.985;d=x-body_at(t);out=min(out,y+np.sqrt(max(.01,R*R-d*d)))
        return out
    return float(np.mean([most(t+d/FPS) for d in (-.8,-.4,0,.4,.8)]))
CELLS=CELL/METRE                                       # metres of one of the game's pixels
def down(t): return int(round((HIP_UP-pelvis(t))/CELLS))
def legs_at(t):
    h=HIP_UP-down(t)*CELLS;pic=np.zeros(man.shape[:2]+(3,),np.float32),np.zeros(man.shape[:2],np.float32);out=[]
    for n in ('far','near'):
        x,y,p=foot(n,t);hip,ankle=np.array([0,h]),np.array([x-body_at(t),y]);knee=lg.knee_between(hip,ankle,THIGH,SHIN);out.append((n,ankle,knee,p))
        back=.0 if n=='near' else 6.
        now=[np.array([HIP[0]-j[0]*METRE-back+(ANK[0]-HIP[0])*w,FLOOR-OFF[1]-j[1]*METRE-(back*.6)]) for j,w in ((hip,0),(knee,.5),(ankle,1))]
        piece=lg.over(shoe_at(p,now[2],man.shape[:2]),leg.bent(now,man.shape[:2]))
        pic=lg.over(pic,(piece[0]*(.80 if n=='far' else 1),piece[1]))
    return pic,out
def swing(t):
    lead=lambda t:np.clip((foot('far',t)[0]-foot('near',t)[0])/.55,-1.1,1.1)
    return float(np.mean([lead(t-d) for d in (-.04,0,.04,.08)]))   # 1: the near arm is in front
L1,L2=100.,96.
def arm(layer,sh,s,dark=1.):
    """s: 1 in front, -1 behind"""
    up=np.radians(4+19*s) ;bend=np.radians(np.interp(s,[-1,0,1],[8,16,34]))
    e=sh+L1*A(-np.sin(up),np.cos(up));f=up+bend;w=e+L2*A(-np.sin(f),np.cos(f));g=f+np.radians(6)
    put(layer,'hand',w,w+42*A(-np.sin(g),np.cos(g)),False,dark=dark);put(layer,'fore',e,w,dark=dark);put(layer,'upper',sh,e,dark=dark)
HAND=[(616,371),(625,368),(634,374),(640,384),(643,395),(641,404),(634,411),(626,412),(619,410),(617,404),(614,396),(616,386),(613,380)]
c,o=piece(HAND,(600,360,650,418));PARTS['hand']=(flipped(c),np.array([-650.,360.]));BONE['hand']=(np.array([-624.,370.]),np.array([-630.,411.]))
def torso():
    """him without arms and legs"""
    b=np.asarray(BODY).copy();yy,xx=np.mgrid[:b.shape[0],:b.shape[1]];x=xx/K+BOX[0];y=yy/K+BOX[1]
    hem=np.interp(x,[1196,1200,1207,1212,1225,1250,1275,1300,1311],[420,419,424,427,428.5,429,427.5,424,421]);b[...,3]=np.where(y>hem,0,b[...,3]);return Image.fromarray(b)
TORSO=torso()
SHOULDER=A(1274,214);FARS=A(1262,206)
AHEAD=5
def ahead(t):
    """so many of the game's pixels further to the left in his picture, so that his hind foot is still on it. The take puts him as much further back"""
    return int(round(AHEAD*np.clip(min(t-.1,1.85-t)/.3,0,1)))
def picture(t):
    d=down(t);n=int(round(ahead(t)*CELL*K));dy=int(round(d*CELL*K));(rgb,al),_=legs_at(t);L=Image.fromarray((np.dstack([rgb,al]).clip(0,1)*255).astype(np.uint8)).resize((man.shape[1]*K,man.shape[0]*K),Image.BICUBIC)
    top=Image.new('RGBA',(W*K,H*K),(0,0,0,0));s=swing(t);far=top.copy();arm(far,FARS,-s,.8);top.alpha_composite(TORSO);arm(top,SHOULDER,s)
    out=Image.new('RGBA',(W*K+200,H*K+200),(0,0,0,0));out.alpha_composite(far,(0,dy));out.alpha_composite(L,((OFF[0]-BOX[0])*K,(OFF[1]-BOX[1])*K));out.alpha_composite(top,(0,dy))
    return out.crop((n,0,n+W*K,H*K)),d,n
def black(im):
    a=np.asarray(im).astype(int);dark=(a[...,:3].max(-1)<78)&(a[...,:3].max(-1)-a[...,:3].min(-1)<16);y=np.mgrid[:a.shape[0],:a.shape[1]][0]/K+BOX[1]
    dark&=(y>610)&(a[...,3]>0);return ndi.binary_dilation(ndi.binary_opening(dark,iterations=2),iterations=3)
def one(t):
    im,d,n=picture(t);z=np.roll(SIDE_BLACK,(int(round(d*CELL*K)),-n),(0,1));z[int((600-BOX[1])*K):]=False
    return small(red(im,z|black(im)),PAL)
HAS=72                                                  # so many pictures the strip has without these
def headturn(art):
    """he stands as before, and only his head has turned: the head of picture 0, half-turned, on the standing body"""
    half=px.load(f'{art}/museum-guard-taping.png')[:,:SIZE[0]];stand=px.load(f'{art}/museum-guard.png');out=np.zeros((154,SIZE[0],4),np.uint8);out[:,4:82]=stand;out[:24]=0
    c=half[...,:3].astype(int);skin=(c[...,0]>c[...,2]+18)&(c[...,1]>75);y,x=np.mgrid[:154,:SIZE[0]]
    head=(half[...,3]>0)&(y<33)&(x>=24)&(x<48)&~((x>40)&(y>=26))&((y<29)|skin) # under his chin only skin: the collar stays that of the standing one
    for b,a in np.argwhere(head):
        if b>=5: out[b-5,a+8]=half[b,a]
    return out
if __name__=='__main__':
    art,takes=sys.argv[1:3];strip=px.load(f'{art}/museum-guard-taping.png')[:,:HAS*SIZE[0]];found=np.unique(strip[strip[...,3]>0][:,:3],axis=0);PAL=rgb2lab(found[None]/255.)[0]
    ts=[(i+.5)/FPS for i in range(N)]
    from multiprocessing import get_context
    with get_context('fork').Pool(4) as p: pics=p.map(one,ts)
    px.save(np.concatenate([strip,headturn(art),*pics],1),f'{art}/museum-guard-taping.png')
    START=(-18.925,4.35);WALL=(-17.552,3.652);ways=[0]*4+[round(float(body_at(t)-ahead(t)*CELLS),4)/WAY for t in ts];ways[-1]=1
    write=lambda name,what: json.dump(what,open(f'{takes}/{name}.json','w'),separators=(',',':'))
    write('over-to-the-canvas',{'about':'The guard turns to the canvas and walks over to it, seen from the side. Made by workshop/archive/takes/banana.','framesPerSecond':FPS,'count':len(ways),
        'things':{'guard':{'picture':[HAS,HAS,0,0]+[HAS+1+i for i in range(N)],'at':[[round(a+(b-a)*w,4) if a!=b else 0 for a,b in ((START[0],WALL[0]),(0,0),(START[1],WALL[1]))] for w in ways]}}})
    taping=json.load(open(f'{takes}/taping-up-his-own.json'));taping['things']['guard']['picture'][:2]=[HAS+N]*2;write('taping-up-his-own',taping)
    print(HAS+1+N,'pictures')
