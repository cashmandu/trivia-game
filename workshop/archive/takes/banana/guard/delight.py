"""python3 delight.py <art folder> <out folder>: the museum guard is delighted: arms thrown open, a hand on his heart, both hands clasped.
The body, the legs and the face are the picture he stands in, pixel for pixel. The arms are his own from C14 and C28, bent at shoulder and elbow."""
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as ndi
from frames import px,red,rgb2lab,background,K,CELL
A=lambda x,y:np.array([x,y],float)
S14=Image.open('/home/user/trivia-game/workshop/pictures/C14-Museum-guard.webp').convert('RGB');S28=Image.open('/home/user/trivia-game/workshop/pictures/C28-Museum-guard.webp').convert('RGB')
B14,B28=background(S14),background(S28)
WIDE=132;HIGH=154                                      # the game's pixels: his arms need more room than the 78 he stands in
MID,FLOOR=127.0,717.5                                  # of the standing one on the sheet; register() makes them exact
LEFT=MID-WIDE/2*CELL;TOP=FLOOR-HIGH*CELL
def poly(points,box,soft=.5):
    w,h=(box[2]-box[0])*K,(box[3]-box[1])*K;m=Image.new('L',(w,h),0);ImageDraw.Draw(m).polygon([((x-box[0])*K,(y-box[1])*K) for x,y in points],fill=255);return m.filter(ImageFilter.GaussianBlur(soft*K))
class Part:
    """a piece of a sheet inside an outline; its bone goes from a to b"""
    def __init__(self,sheet,back,points,a,b,mirror=False,round_end=None):
        xs,ys=zip(*points);self.box=box=(int(min(xs))-3,int(min(ys))-3,int(max(xs))+4,int(max(ys))+4)
        c=sheet.crop(box);size=(c.width*K,c.height*K);al=np.minimum(np.asarray(poly(points,box)),np.asarray(back.crop(box).resize(size,Image.BILINEAR)));im=c.resize(size,Image.BICUBIC).convert('RGBA');
        if round_end:                                 # behind the joint it ends in a circle, or a bent elbow sticks out
            u=(A(*b)-A(*a))/np.hypot(*(A(*b)-A(*a)));Y,X=np.mgrid[:size[1],:size[0]];X=X/K+box[0]-a[0];Y=Y/K+box[1]-a[1];al=np.where((X*u[0]+Y*u[1]<0)&(np.hypot(X,Y)>round_end),0,al).astype(np.uint8)
        im.putalpha(Image.fromarray(al))
        self.o=A(*box[:2]);self.a,self.b=A(*a),A(*b);self.im=im
        if mirror: self.im=im.transpose(Image.FLIP_LEFT_RIGHT);self.o=A(-box[2],box[1]);self.a=self.a*(-1,1);self.b=self.b*(-1,1)
    def put(self,canvas,a,b,stretch=True,dark=1.):
        d0,d1=self.b-self.a,np.asarray(b,float)-a;l0,l1=np.hypot(*d0),np.hypot(*d1);s=l1/l0 if stretch else 1.
        u0,u1=d0/l0,d1/l1;n0,n1=A(-u0[1],u0[0]),A(-u1[1],u1[0]);M=np.outer(u0,u1)/s+np.outer(n0,n1);c=(self.a-self.o)-M@(np.asarray(a,float)-A(LEFT,TOP))
        t=self.im.transform(canvas.size,Image.AFFINE,(M[0,0],M[0,1],c[0]*K,M[1,0],M[1,1],c[1]*K),Image.BICUBIC)
        if dark!=1: r,g,bl,al=t.split();t=Image.merge('RGBA',[x.point(lambda v:int(v*dark)) for x in (r,g,bl)]+[al])
        canvas.alpha_composite(t)
SIZE2=(int(round(WIDE*CELL*K)),int(round(HIGH*CELL*K)))
new=lambda:Image.new('RGBA',SIZE2,(0,0,0,0))
# ---- his arms. x to the left of him on the picture is his right arm
# the bent arm of the first figure on C28: shoulder, elbow, wrist
UP_R=[(64,204),(70,201),(78,212),(83,230),(86,250),(84,275),(80,295),(79,312),(84,322),(70,330),(52,330),(38,318),(36,310),(39,296),(44,276),(50,255),(55,238),(60,218)]
FO_R=[(40,300),(50,297),(66,299),(78,306),(82,320),(92,332),(99,341),(92,348),(84,358),(84,370),(77,374),(66,362),(52,344),(38,322),(36,310)]
HA_R=[(97,341),(107,344),(117,347),(126,354),(133,359),(133,362),(131,364),(134,372),(133,377),(128,381),(120,385),(108,385),(97,378),(88,368),(82,368),(83,358),(89,348)]
# the arm that is held out, of the fifth figure on C14: its shoulder, elbow, wrist
FO_O=[(1079,288),(1084,303),(1089,320),(1096,340),(1103,362),(1107,378),(1098,376),(1088,384),(1086,393),(1080,389),(1070,368),(1060,347),(1050,328),(1047,316),(1050,300),(1062,290)]
up_r=Part(S28,B28,UP_R,(74,214),(58,312));fo_r=Part(S28,B28,FO_R,(56,314),(90,356));fr_r=Part(S28,B28,FO_R,(60,318),(90,356),False,19);ha_r=Part(S28,B28,HA_R,(90,356),(128,368))
up_l=Part(S28,B28,UP_R,(74,214),(58,312),True);fo_l=Part(S28,B28,FO_R,(56,314),(90,356),True);ha_l=Part(S28,B28,HA_R,(90,356),(128,368),True)
of_l=Part(S14,B14,FO_O,(1067,312),(1096,382))
of_r=Part(S14,B14,FO_O,(1067,312),(1096,382),True)
PALM=[(925,228),(929,225),(934,229),(938,241),(938,222),(940,213),(944,212),(947,217),(949,230),(948,212),(951,207),(955,209),(957,222),(957,234),(960,219),(964,212),(968,214),(968,224),(964,241),(963,252),(970,248),(977,245),(982,246),(983,250),(978,256),(968,266),(958,274),(955,280),(949,283),(940,281),(933,272),(929,261),(927,247)]
pa_r=Part(S14,B14,PALM,(942,274),(951,212));pa_l=Part(S14,B14,PALM,(942,274),(951,212),True)
SR,SL=A(58,203),A(196,203)                             # his shoulders where he stands
d=lambda deg:A(np.sin(np.radians(deg)),np.cos(np.radians(deg)))   # 0 hangs down, 90 to the right of the picture, -90 to the left
def bent(canvas,side,up,fore,hand,lu=99,lf=56,parts=None,order='ufh',dark=1.):
    sh=SR if side=='r' else SL;s=-1 if side=='r' else 1;u,f,h=parts or ((up_r,fo_r,ha_r) if side=='r' else (up_l,fo_l,ha_l))
    e=sh+lu*d(s*up);w=e+lf*d(s*fore)
    for o in order:
        if o=='u': u.put(canvas,sh,e,dark=dark)
        if o=='f': f.put(canvas,e,w,dark=dark)
        if o=='h': h.put(canvas,w,w+40*d(s*hand),False,dark=dark)
# ---- him without arms
SEAM_R=[(20,150),(52,184),(56,192),(58,205),(61,222),(64,240),(67,262),(69,285),(70.5,297),(69,312),(67,325),(65,342),(63.5,360),(63,378),(64,395),(66,412),(69,424),(70.5,430),(70.5,446),(68,456),(67,470),(20,470)]
SEAM_L=[(240,150),(202,184),(198,192),(196,205),(193,222),(190,240),(187,262),(185,280),(183.5,297),(184,312),(186,325),(188,342),(190,360),(190,378),(188,395),(186,412),(184,424),(182.5,430),(182.5,446),(185.5,456),(187,470),(240,470)]
def armless(seams=(SEAM_R,SEAM_L)):
    box=tuple(int(round(v)) for v in (LEFT,TOP,LEFT+WIDE*CELL,FLOOR));c=S14.convert('RGBA');c.putalpha(B14);m=np.asarray(c).copy();yy,xx=np.mgrid[:m.shape[0],:m.shape[1]];m[(xx>232)|((yy>712)&False),3]=0
    c=Image.fromarray(m);a=c.transform(SIZE2,Image.AFFINE,(1/K,0,LEFT,0,1/K,TOP),Image.BICUBIC);g=Image.new('L',SIZE2,0);dr=ImageDraw.Draw(g)
    for p in seams: dr.polygon([((x-LEFT)*K,(y-TOP)*K) for x,y in p],fill=255)
    g=g.filter(ImageFilter.GaussianBlur(.6));z=np.asarray(a).copy();whole=Image.fromarray(z.copy());z[...,3]=np.minimum(z[...,3],255-np.asarray(g));return whole,Image.fromarray(z)
WHOLE,BARE=armless();ONE=armless((SEAM_R,))[1]
TIE=Image.new('L',SIZE2,0);ImageDraw.Draw(TIE).polygon([((x-LEFT)*K,(y-TOP)*K) for x,y in [(112,176),(142,176),(142,250),(112,250)]],fill=255);ImageDraw.Draw(TIE).polygon([((x-LEFT)*K,(y-TOP)*K) for x,y in [(78,85),(165,85),(165,112),(78,112)]],fill=255);TIE=np.asarray(TIE)>0
def shrink(im,palette,dx=0.,dy=0.):
    im=red(im,TIE);a=np.asarray(im).astype(np.float32)/255;alpha=a[...,3];cell=CELL*K;solid=(alpha>.5).astype(np.float32);lab=rgb2lab(px.clean_edges(a[...,:3],alpha,reach=2)).astype(np.float32);pad=int(4*cell)
    lab=np.pad(lab,((pad,pad),(pad,pad),(0,0)),mode='edge');solid=np.pad(solid,pad);x,y=pad+dx*cell,pad+dy*cell
    s,cov=px.shrink_crisply(lab,solid,(x,y,x+WIDE*cell,y+HIGH*cell),(WIDE,HIGH),cell);light=50+(s[...,0]-50)*px.CONTRAST;s[...,0]=np.clip(light+px.LIFT*(1-np.clip(light,0,100)/100)**2,0,100)
    on=px.fill_pinholes(px.tidy_outline(cov>=px.SOLID),s);calm=np.full(on.shape,px.CALM);calm[:36]=px.CALM/2;return px.paint(s,on,palette,calm)
def standing(art): s=px.load(f'{art}/museum-guard.png');o=np.zeros((HIGH,WIDE,4),np.uint8);x=(WIDE-78)//2;o[:,x:x+78]=s;return o
# ---- what he does: how far the upper arm, the forearm and the hand are from hanging down, in degrees; less than 0 is in front of him
OPEN=lambda s:(up_r,of_r,pa_r) if s=='r' else (up_l,of_l,pa_l)
def arms(r=None,l=None,seams=None):
    c=(BARE if l and r else ONE).copy()
    for s,a in (('l',l),('r',r)):
        if a: kind,up,fore,hand,long=a;bent(c,s,up,fore,hand,97,long,OPEN(s) if kind=='open' else (up_r,fr_r,ha_r) if kind=='folded' else None,'hfu' if kind=='open' else 'ufh')
    return c
both=lambda a:dict(r=a,l=a)
POSES={'arms-open':both(('open',40,112,140,80)),'hand-on-heart':dict(r=('folded',13,-109,-98,112)),'hands-clasped':both(('bent',14,-62,-80,58))}
BETWEEN={('','arms-open'):both(('open',20,50,72,78)),('arms-open','hand-on-heart'):dict(r=('bent',22,-52,-72,60),l=('open',14,24,34,86)),
    ('hand-on-heart','hands-clasped'):dict(r=('folded',14,-86,-88,76),l=('bent',8,-30,-46,64)),('hands-clasped',''):both(('bent',9,-34,-50,62))}
colour=lambda t:tuple(int(t[i:i+2],16) for i in (0,2,4))+(255,)
def awake(p):
    """his brows go up and his eyes open wide"""
    p=p.copy();x0=(WIDE-78)//2;W_,D,S,M=map(colour,('dcd3c6','272d29','d29b80','a0705c'))
    for x in (35,36,37): p[12,x0+x]=S if x>35 else M
    for x in (41,42,43): p[12,x0+x]=M
    for x,c in ((34,M),(35,W_),(36,D),(37,W_),(38,M),(40,M),(41,W_),(42,D),(43,W_)): p[13,x0+x]=c
    p[14,x0+36]=S;return p
def wide(p): o=np.zeros((HIGH,WIDE,4),np.uint8);x=(WIDE-78)//2;o[:,x:x+78]=p;return o
if __name__=='__main__':
    art,out=sys.argv[1:3];st=standing(art);skins=np.unique(np.concatenate([px.load(f'{art}/museum-guard{n}.png').reshape(-1,4) for n in ('','-palm','-walk','-startled')]),axis=0);pal=rgb2lab(skins[skins[:,3]>0][:,:3][None]/255.)[0]
    REF=shrink(WHOLE,pal,-.5,0);talk=[wide(p) for p in np.split(px.load(f'{art}/museum-guard-talk.png'),4,1)];shut=wide(px.load(f'{art}/museum-guard-blink.png'))
    def lock(im):
        """wherever nothing of an arm is or was, the standing picture's own pixel. His head never changes"""
        p=shrink(im,pal,-.5,0);d=ndi.binary_dilation(np.abs(p.astype(int)-REF).max(-1)>0);o=np.where(d[...,None],p,st);o[:26]=st[:26];return tidy(o)
    def tidy(o):
        """a crumb of the light behind him, between arm and jacket"""
        c=o[...,:3].astype(int);pale=(o[...,3]>0)&(c[...,1]>95)&(o!=st).any(-1);lab,n=ndi.label(pale,np.ones((3,3)));o=o.copy()
        for i in range(1,n+1):
            at=np.argwhere(lab==i)
            if len(at)>4 or at[:,0].min()<30: continue
            for y,x in at:
                near=[o[b,a] for b in range(y-2,y+3) for a in range(x-2,x+3) if o[b,a,3] and not pale[b,a]]
                if len(near)>8: o[y,x]=near[int(np.argsort([v[:3].sum() for v in near])[len(near)//3])]
        return o
    def head(p,h): p=p.copy();p[:26]=h[:26];return p
    eyes={'arms-open':awake(st),'hand-on-heart':shut,'hands-clasped':awake(st)};done={}
    def speaking(face):
        """the three mouths, and a blink"""
        o=[face]
        for t in talk[1:]: q=face.copy();ch=(t!=talk[0]).any(-1);ch&=np.indices(ch.shape)[0]>16;q[ch]=t[ch];o.append(q)
        o[3]=shut;return o
    for n,a in POSES.items():
        p=lock(arms(**a));f=speaking(eyes[n]);done[n]=[head(p,h) for h in f];px.save(done[n][0],f'{out}/museum-guard-{n}.png');px.save(np.concatenate(done[n],1),f'{out}/museum-guard-{n}-talk.png')
    for (a,b),how in BETWEEN.items():
        p=head(lock(arms(**how)),talk[1] if a else st);n=f"museum-guard-{'to-'+b if not a else a+'-to-'+(b or 'stand')}";px.save(p,f'{out}/{n}.png')
