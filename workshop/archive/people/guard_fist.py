"""The red guard's fist that pulls the bag: a closed glove from the picture sheet C18, turned into skin, with his cuff and sleeve."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, label, binary_fill_holes, binary_erosion
P=Image.open('PICTURES/C18-Carter-push-and-hold.webp').convert('RGB')
def ramp(t,cs):
    cs=np.array(cs,float);x=np.clip(t,0,1)*(len(cs)-1);i=np.minimum(x.astype(int),len(cs)-2);f=(x-i)[...,None];return cs[i]*(1-f)+cs[i+1]*f
SK=[(58,28,24),(104,60,48),(148,96,78),(184,128,104),(210,156,128),(228,180,152),(242,206,182)]
CR=[(38,4,12),(70,8,22),(104,12,32),(140,18,42),(170,26,52),(198,46,70)]
WH=[(140,134,132),(190,184,178),(224,218,210),(246,242,234)]
im=P.crop((360,455,620,740)); im=im.resize((im.width*3,im.height*3),3).rotate(31,3,expand=True,fillcolor=(228,228,228))
a=np.array(im).astype(float);l=a.mean(-1);sat=a.max(-1)-a.min(-1)
on=(l<175)|(sat>34); on=binary_fill_holes(on); lb,n=label(on); on=lb==np.argmax(np.bincount(lb.ravel())[1:])+1
gold=on&(a[...,0]-a[...,2]>45)&(l<215)
skin=on&(a[...,0]-a[...,2]>30)&(l>150)
H0,W0=l.shape; X=np.arange(W0)
gl=(a[...,0]-a[...,2]>45)&on&(np.arange(H0)[:,None]>590)&(np.arange(H0)[:,None]<720)
top=np.array([np.where(gl[:,x])[0].min() if gl[:,x].any() else np.nan for x in X]); ok=~np.isnan(top)
q=np.polyfit(X[ok],top[ok],2); cur=np.polyval(q,np.clip(X,455,735))            # curve of the bracelet
HH=1900; out=np.zeros((HH,W0,4)); 
L=G(l,1.2); t=np.clip((L-12)/118,0,1)**.55; lowf=G(np.where(on,t,.5),22); t2=.40*t+.52*lowf+.10
m=np.pad(on,1); d=G(on.astype(float),16); rim=np.clip((d-.5)*2.4,0,1)
t2=t2*(.55+.45*rim)+.04
# clear creases between the fingers stay dark
dark=np.clip((34-L)/26,0,1); t2=t2-.26*dark
on=binary_erosion(on,iterations=6); hand_=on&(np.arange(H0)[:,None]<cur[None]+8)&~gl
c=ramp(t2,SK)
# a little redder at the fingertips and knuckles
red=np.exp(-(((np.arange(H0)[:,None]-350)/110)**2+((X[None]-690)/110)**2)); c=c*(1-red[...,None]*np.array([0,.07,.08]))
out[:H0][hand_,:3]=c[hand_]; out[:H0][hand_,3]=255
# wrist shadow from the cuff, then white cuff and sleeve
for y in range(560,HH):
    lo=455-max(0,(y-700))*.075; hi=735+max(0,(y-700))*.055
    x=np.arange(int(max(0,lo)),int(min(W0,hi))); u=(x-lo)/(hi-lo); D=y-cur[x]+14
    body=np.clip(1.08-np.abs(u-.40)*1.62,.05,1)
    fold=.10*np.sin(y/34+u*5+1.3*np.sin(y/90))*np.clip((D-60)/60,0,1)+.05*np.sin(y/13+u*9)*np.clip((D-60)/60,0,1)
    w=(D>=0)&(D<44); s=(D>=44)
    if w.any(): out[y,x[w],:3]=ramp(body[w]*(1-.35*np.exp(-D[w]/9)),WH); out[y,x[w],3]=255
    if s.any():
        k=body*.80+fold; k=np.where(D<56,k*.55,k); k=np.where((D>=56)&(D<64),k+.10,k); out[y,x[s],:3]=ramp(k[s],CR); out[y,x[s],3]=255
z=(np.arange(H0)[:,None]>cur[None]-34)&hand_; f=np.clip((np.arange(H0)[:,None]-(cur[None]-34))/34,0,1)*.4
out[:H0][z,:3]*=(1-f[z])[:,None]
yy,xx=np.mgrid[0:HH,0:W0]
for by in (100,165,230):
    cx=660;cy=cur[cx]+by; r=np.hypot(xx-cx,yy-cy); b=r<17; out[b,:3]=np.where((r<11)[...,None],(222,178,88),(146,98,38))[b]; b=np.hypot(xx-cx+5,yy-cy+5)<5; out[b,:3]=(250,226,160)
S=Image.fromarray(np.clip(out,0,255).astype('uint8')); S.save('WORK/fist.png')   # a left hand, its grip at about (600,330)

# Lay it on its side at the size it has on the feed, with the middle of its grip 52 pixels from the right edge and half way up.
from PIL import ImageDraw, ImageChops
F=S; GRIP=(610,300)
m=Image.new('L',F.size);d=ImageDraw.Draw(m)
d.polygon([(552,140),(665,140),(735,195),(790,265),(820,340),(815,425),(690,468),(622,442),(583,392),(562,310)],fill=255)
d.polygon([(430,340),(462,235),(555,135),(590,170),(580,275),(548,335),(500,350)],fill=255)
SIZE=.236;SS=4;W,H=190,128;ax,ay=W-52,H//2-6
def lay(im):
    im=im.resize((int(im.width*SIZE*SS*1.06),int(im.height*SIZE*SS)),1);t=np.deg2rad(84);c,s=np.cos(t),np.sin(t);X,Y=GRIP[0]*SIZE*SS*1.06,GRIP[1]*SIZE*SS;ox,oy=ax*SS,ay*SS
    o=im.transform((W*SS,H*SS),Image.AFFINE,(c,s,X-c*ox-s*oy,-s,c,Y+s*ox-c*oy),2)
    f=np.array(o).astype(float);al=f[...,3:]/255;f=np.concatenate([f[...,:3]*al,al],-1).reshape(H,SS,W,SS,4).mean((1,3));al=f[...,3:]
    rgb=np.clip(f[...,:3]/np.maximum(al,1e-3)*[1.05,1,.94],0,255);on=al[...,0]>.5
    out=np.zeros((H,W,4),'uint8');out[on,:3]=rgb[on].round();out[on,3]=255;return Image.fromarray(out)
only=F.copy();only.putalpha(ImageChops.multiply(F.getchannel('A'),m))
strip=Image.new('RGBA',(W*2,H));strip.paste(lay(F),(0,0));strip.paste(lay(only),(W,0));strip.save('FILES/guard-fist.png')
