"""python3 delight.py <art folder> <out folder>: the museum guard is delighted: arms wide open, a hand on his heart, both hands up.
The body, the legs and the face are the picture he stands in, pixel for pixel. Every arm is one whole painted arm, from the shoulder seam to the fingertips.
None of his own sheets has these gestures, so they come from the auctioneer (C4), the captain (C26) and the man in purple (C11), in the guard's cloth and skin.
His own arms, cut at the elbow and the wrist and turned, were tried first: they were thin, bent like hoops and didn't belong to his shoulders."""
import sys,glob
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as ndi
from skimage.color import lab2rgb
from frames import px,red,rgb2lab,background,K,CELL
P='/home/user/trivia-game/workshop/pictures/'
S14=Image.open(P+'C14-Museum-guard.webp').convert('RGB');B14=background(S14)
WIDE=132;HIGH=154                                      # the game's pixels: his arms need more room than the 78 he stands in
MID,FLOOR=127.0,717.5                                  # of the standing one on the sheet; register() makes them exact
LEFT=MID-WIDE/2*CELL;TOP=FLOOR-HIGH*CELL
SIZE2=(int(round(WIDE*CELL*K)),int(round(HIGH*CELL*K)))
# ---- whole arms from other people's sheets
def alone(im):
    """how much each pixel is somebody and not the plain grey behind them. These sheets are a little darker than his"""
    a=np.asarray(im).astype(int);flat=(a.min(2)>195)&(a.max(2)-a.min(2)<16);lab,_=ndi.label(flat);e=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]);return Image.fromarray((~ndi.binary_dilation(np.isin(lab,e[e>0]))*255).astype(np.uint8))
SHEETS={}
def sheet(name):
    if name not in SHEETS: i=Image.open(glob.glob(f'{P}{name}-*.webp')[0]).convert('RGB');SHEETS[name]=(i,alone(i))
    return SHEETS[name]
light=lambda a:a[...,:3]@np.array([.3,.59,.11])
STEPS=np.linspace(.02,.98,25)
def sleeve(points):
    """how light and dark his own sleeve is"""
    m=Image.new('L',S14.size,0);ImageDraw.Draw(m).polygon(points,fill=255);return np.quantile(light(np.asarray(S14).astype(float))[np.asarray(m)>0],STEPS)
OWN={'r':sleeve([(47,200),(58,215),(64,270),(58,330),(56,366),(36,368),(36,330),(42,270)]),'l':sleeve([(207,200),(196,215),(190,270),(192,330),(194,366),(216,368),(216,330),(210,270)])}
_h=np.asarray(S14).astype(float)[408:448,40:68];SKIN=rgb2lab(_h/255.)[(_h[...,0]-_h[...,2]>28)&(light(_h)>58)].mean(0) # of his own hand
class Arm:
    """the arm inside an outline, in his green cloth, which red() then dyes like the rest of him. at: the top of its shoulder seam on the sheet.
    band: where the dark stripe goes round his sleeve. plain: a corner of the sleeve with somebody else's buttons"""
    Z=4
    def __init__(self,name,outline,at,scale,band,side,flip=False,plain=None):
        s,b=sheet(name);Z=self.Z;xs,ys=zip(*outline);box=x0,y0,x1,y1=int(min(xs))-4,int(min(ys))-4,int(max(xs))+5,int(max(ys))+5;c=s.crop(box);size=(c.width*Z,c.height*Z);on=lambda pts:[((x-x0)*Z,(y-y0)*Z) for x,y in pts]
        def drawn(how,pts,**k): m=Image.new('L',size,0);getattr(ImageDraw.Draw(m),how)(on(pts),fill=255,**k);return m
        al=np.minimum(np.asarray(drawn('polygon',outline).filter(ImageFilter.GaussianBlur(Z*.4))),np.asarray(b.crop(box).resize(size,Image.BILINEAR)))
        lab,_=ndi.label(al>40);al=np.where(lab==1+np.argmax(np.bincount(lab.ravel())[1:]),al,0)
        a=np.asarray(c.resize(size,Image.BICUBIC)).astype(float);l=light(a);r,g,bl=a[...,0],a[...,1],a[...,2]
        skin=(r-bl>28)&(l>58)&(r>g*1.12)&~((g<r*.62)&(l<70));cuff=(l>135)&(a.max(-1)-a.min(-1)<60)
        hand=ndi.binary_opening(skin|cuff,iterations=2);lab,_=ndi.label(hand);large=np.bincount(lab.ravel())>900;large[0]=False;hand=ndi.binary_closing(large[lab],iterations=3);skin&=hand
        hand|=ndi.binary_dilation(skin,iterations=5)&(r>bl+10)     # the dark lines between the fingers too
        cloth=~hand;knob=ndi.binary_dilation(ndi.binary_opening((l>90)&cloth),iterations=4)&cloth
        if plain: knob|=(np.asarray(drawn('polygon',plain))>0)&cloth
        if knob.any(): l=l[tuple(ndi.distance_transform_edt(knob|~cloth,return_indices=True)[1])]*knob+l*~knob
        q=np.maximum.accumulate(np.quantile(l[cloth&(al>200)],STEPS)+np.arange(25)*1e-3);to=OWN[side];l=np.where(l<q[0],to[0]*l/max(q[0],1),np.where(l>q[-1],to[-1]+(l-q[-1])*.5,np.interp(l,q,to)))
        l=l*(1-.6*np.asarray(drawn('line',band,width=int(6/scale*Z),joint='curve').filter(ImageFilter.GaussianBlur(Z*.4)))/255.*cloth)
        lb=rgb2lab(a/255.);lb=(lb-lb[skin].mean(0))*(.95,.9,.9)+SKIN;own=np.where((hand&(r-bl>14))[...,None],lab2rgb(lb).clip(0,1)*255,a)
        w=ndi.gaussian_filter(cloth.astype(float),1.2)[...,None];out=np.stack([l*.72,l*1.13,l*.95],-1)*w+own*(1-w)
        self.im=Image.fromarray(np.dstack([out.clip(0,255),al]).astype(np.uint8));self.at=(at[0]-x0,at[1]-y0);self.scale=scale
        if flip: self.im=self.im.transpose(Image.FLIP_LEFT_RIGHT);self.at=(c.width-self.at[0],self.at[1])
    def put(self,canvas,to,shade=.35):
        f=self.Z/(self.scale*K);src=self.im.filter(ImageFilter.GaussianBlur(.8)) if f>1.4 else self.im
        t=src.transform(canvas.size,Image.AFFINE,(f,0,self.at[0]*self.Z-(to[0]-LEFT)*K*f,0,f,self.at[1]*self.Z-(to[1]-TOP)*K*f),Image.BICUBIC)
        dark=ndi.gaussian_filter(np.roll(np.asarray(t)[...,3].astype(float),(5*K,2*K),(0,1)),3*K)/255*shade;c=np.asarray(canvas).astype(float);c[...,:3]*=(1-dark)[...,None];canvas.paste(Image.fromarray(c.astype(np.uint8)));canvas.alpha_composite(t)
# the man in purple: a hand on his chest as he bows; a hand held out in front of him; the other arm, loosely down
HEART=[(699,206),(702,220),(708,238),(714,257),(718,276),(719.5,290),(721,298),(740,296),(754.5,292.5),(759,290),(763,282),(769,272),(777,263),(781,257.5),(785,257.5),(788,262),(786,270),(782,277),(788,278),(796,273),(806,268),(813,265),(817,265),(818,267.5),(812,272),(805,276),(814,273.5),(822,272),(825,275),(822,279),(824,282),(821,286),(815,289),(817,292),(815,296),(806,301),(792,306.5),(778,310),(766,312.5),(769,323),(762,327),(759,333),(740,334.5),(718,337),(700,342),(660,342),(660,240),(680,205)]
C11R=[(281,181),(287,193),(292,206),(296,222),(298.5,236),(298,256),(296,274),(293.5,283),(296,291),(298.5,289),(299.5,281),(298.5,274),(301,271),(306,271.5),(309,278),(310,284),(315,293),(321,296.5),(326,298.5),(327,301),(338,300),(346,299),(348,302),(343,308),(334,315),(325,319.5),(314,321),(307,329),(301,330),(299,334),(285,340),(245,340),(245,200),(262,175)]
C11L=[(422,184),(420,200),(417,218),(413,238),(409.5,258),(408.5,280),(408.5,300),(411,322),(414,342),(425,380),(415,430),(425,445),(456,445),(458,400),(455,380),(446,300),(440,184)]
# the auctioneer: an arm held out to the side, the palm open
AUC=[(850,229),(846,245),(844,265),(842.5,285),(840.5,300),(838,318),(839,330),(860,362),(900,362),(923,350),(930,335),(930,322),(918,300),(890,280),(865,229)]
# the captain: a hand pointing out to the side; both hands up in front of his chest
CAP1=[(188,230),(185.5,246),(183.5,262),(182,285),(181,305),(182.5,318),(195,345),(265,345),(265,250),(215,250),(197,229)]
CAP5R=[(1147,221),(1149,240),(1151.5,258),(1150,268),(1146.5,276),(1146,290),(1144.5,292.5),(1149,276),(1153,266),(1158,262),(1166,258),(1173,257),(1174,260),(1168,263),(1170.5,266),(1169,270),(1165,271),(1168.5,275),(1167,278.5),(1160,279),(1163,283),(1162,286),(1167,284),(1172,279),(1177,273),(1182,268.5),(1185,270.5),(1184,278),(1179,288),(1171,295),(1165,300),(1163,306),(1157,310),(1157,319),(1146,325),(1132,332),(1100,332),(1100,280),(1135,218)]
def both(name,outline,at,scale,band): return {'r':Arm(name,outline,at,scale,band,'r',outline is AUC or outline is CAP1),'l':Arm(name,outline,at,scale,band,'l',not(outline is AUC or outline is CAP1))}
WIDEOPEN=both('C4',AUC,(849,231.5),1.3,[(877,309),(870,330),(873,356)])
FLUNG=both('C26',CAP1,(187,233),1.25,[(204,296),(209,312),(221,331)])
UP=both('C26',CAP5R,(1148,223),1.25,[(1136,287),(1131,303),(1137,326)])
FRONT=both('C11',C11R,(281,183),1.,[(281,290),(281,308),(289,328)])
ON_HEART=Arm('C11',HEART,(699,208),1.03,[(724,298),(727,317),(725,337)],'r',plain=[(728,322),(756,322),(757,332),(728,334)])
LOOSE=Arm('C11',C11L,(421,187),1.03,[(424,366),(434,362),(450,364)],'l')
SHOULDER={'r':(56,190),'l':(198,190.5)}
# ---- him without arms
SEAM_R=[(20,150),(52,184),(56,192),(58,205),(61,222),(64,240),(67,262),(69,285),(70.5,297),(69,312),(67,325),(65,342),(63.5,360),(63,378),(64,395),(66,412),(69,424),(70.5,430),(70.5,446),(68,456),(67,470),(20,470)]
SEAM_L=[(240,150),(202,184),(198,192),(196,205),(193,222),(190,240),(187,262),(185,280),(183.5,297),(184,312),(186,325),(188,342),(190,360),(190,378),(188,395),(186,412),(184,424),(182.5,430),(182.5,446),(185.5,456),(187,470),(240,470)]
def armless(seams=(SEAM_R,SEAM_L)):
    box=tuple(int(round(v)) for v in (LEFT,TOP,LEFT+WIDE*CELL,FLOOR));c=S14.convert('RGBA');c.putalpha(B14);m=np.asarray(c).copy();yy,xx=np.mgrid[:m.shape[0],:m.shape[1]];m[(xx>232)|((yy>712)&False),3]=0
    c=Image.fromarray(m);a=c.transform(SIZE2,Image.AFFINE,(1/K,0,LEFT,0,1/K,TOP),Image.BICUBIC);g=Image.new('L',SIZE2,0);dr=ImageDraw.Draw(g)
    for p in seams: dr.polygon([((x-LEFT)*K,(y-TOP)*K) for x,y in p],fill=255)
    g=g.filter(ImageFilter.GaussianBlur(.6));z=np.asarray(a).copy();whole=Image.fromarray(z.copy());z[...,3]=np.minimum(z[...,3],255-np.asarray(g));return whole,Image.fromarray(z)
WHOLE,BARE=armless();ONE=armless((SEAM_R,))[1]
# where his own arm began the body goes on a little, so that no light shows between it and another one
MORE=[(54,189),(50,200),(50,215),(52,240),(56,262),(60,285),(66,297),(70,297),(69,285),(67,262),(64,240),(61,222),(58,205)]
def fuller(c,sides):
    g=Image.new('L',SIZE2,0);d=ImageDraw.Draw(g)
    for s in sides: d.polygon([(((x if s=='r' else 254-x)-LEFT)*K,(y-TOP)*K) for x,y in MORE],fill=255)
    w=np.asarray(WHOLE);z=np.asarray(c).copy();a=np.minimum(np.asarray(g.filter(ImageFilter.GaussianBlur(.6))),w[...,3]);z[...,:3]=np.where((a>z[...,3])[...,None],w[...,:3],z[...,:3]);z[...,3]=np.maximum(z[...,3],a);return Image.fromarray(z)
TIE=Image.new('L',SIZE2,0);ImageDraw.Draw(TIE).polygon([((x-LEFT)*K,(y-TOP)*K) for x,y in [(112,176),(142,176),(142,250),(112,250)]],fill=255);ImageDraw.Draw(TIE).polygon([((x-LEFT)*K,(y-TOP)*K) for x,y in [(78,85),(165,85),(165,112),(78,112)]],fill=255);TIE=np.asarray(TIE)>0
def shrink(im,palette,dx=0.,dy=0.):
    im=red(im,TIE);a=np.asarray(im).astype(np.float32)/255;alpha=a[...,3];cell=CELL*K;solid=(alpha>.5).astype(np.float32);lab=rgb2lab(px.clean_edges(a[...,:3],alpha,reach=2)).astype(np.float32);pad=int(4*cell)
    lab=np.pad(lab,((pad,pad),(pad,pad),(0,0)),mode='edge');solid=np.pad(solid,pad);x,y=pad+dx*cell,pad+dy*cell
    s,cov=px.shrink_crisply(lab,solid,(x,y,x+WIDE*cell,y+HIGH*cell),(WIDE,HIGH),cell);light=50+(s[...,0]-50)*px.CONTRAST;s[...,0]=np.clip(light+px.LIFT*(1-np.clip(light,0,100)/100)**2,0,100)
    on=px.fill_pinholes(px.tidy_outline(cov>=px.SOLID),s);calm=np.full(on.shape,px.CALM);calm[:36]=px.CALM/2;return px.paint(s,on,palette,calm)
def standing(art): s=px.load(f'{art}/museum-guard.png');o=np.zeros((HIGH,WIDE,4),np.uint8);x=(WIDE-78)//2;o[:,x:x+78]=s;return o
# ---- what he does. An arm that isn't named hangs down, as he stands
def arms(r=None,l=None):
    c=fuller(BARE if l and r else ONE,'rl' if l else 'r')
    if l: l.put(c,SHOULDER['l'])
    if r: r.put(c,SHOULDER['r'])
    return c
POSES={'arms-open':WIDEOPEN,'hand-on-heart':dict(r=ON_HEART),'hands-up':UP}
BETWEEN={('','arms-open'):[FRONT,FLUNG],('arms-open','hand-on-heart'):[dict(r=FRONT['r'],l=LOOSE)],('hand-on-heart','hands-up'):[dict(r=UP['r'],l=FRONT['l'])],('hands-up',''):[FRONT]}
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
    eyes={'arms-open':awake(st),'hand-on-heart':shut,'hands-up':awake(st)};done={}
    def speaking(face):
        """the three mouths, and a blink"""
        o=[face]
        for t in talk[1:]: q=face.copy();ch=(t!=talk[0]).any(-1);ch&=np.indices(ch.shape)[0]>16;q[ch]=t[ch];o.append(q)
        o[3]=shut;return o
    for n,a in POSES.items():
        p=lock(arms(**a));f=speaking(eyes[n]);done[n]=[head(p,h) for h in f];px.save(done[n][0],f'{out}/museum-guard-{n}.png');px.save(np.concatenate(done[n],1),f'{out}/museum-guard-{n}-talk.png')
    for (a,b),how in BETWEEN.items():                 # he is still talking on the way, but not at the end
        p=np.concatenate([head(lock(arms(**h)),talk[1+i%2] if b else st) for i,h in enumerate(how)],1);n=f"museum-guard-{'to-'+b if not a else a+'-to-'+(b or 'stand')}";px.save(p,f'{out}/{n}.png')
