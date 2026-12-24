"""The baroness standing and talking, out of Cashus's sheet B1: front, half-turned, side and back, her moving mouth, a blink, the
glass on its way up, a sip and a laugh. Nothing is drawn; the sip is her own arm and glass from the side view."""
import os,sys,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from skimage.color import rgb2lab,lab2rgb
import baroness,figs
from hound import Piece,poly,bleed,along,stiff,crisp,shrink,angle,V
FINE=4; DENS=150/1.8; PPM=360.; K=DENS*FINE/PPM; CELL=(62,150); AXIS={1:91,2:120,3:120,4:120,5:119,6:103}
GL={1:(38,92),2:(134,172),3:(134,176),4:(140,178)}       # left and right of the glass in front of her: nothing of it is see-through
def whole(i,m):
    f=ndi.binary_fill_holes(ndi.binary_closing(m,iterations=3)); q=np.zeros_like(m)
    if i in GL: q[145:250,GL[i][0]:GL[i][1]]=1
    return m|(f&q)
F={i+1:(a.astype(np.float32),whole(i+1,m)) for i,(a,m,o) in enumerate(figs.figures('B1')[1])}
FOOT={i:int(np.nonzero(m.any(1))[0].max()) for i,(a,m) in F.items()}; print(FOOT)
def clean(i):
    a,m=F[i]; lab=rgb2lab(a/255.); halo=~ndi.binary_erosion(m,iterations=3)&(np.hypot(lab[...,1],lab[...,2])<11)&(lab[...,0]>45); m=m&~halo; q,n=ndi.label(m); z=np.bincount(q.ravel()); z[0]=0; return a.copy(),z[q]>400
GLASS5=[[(189,153),(208,153),(210,180),(207,192),(201,201),(194,201),(189,190),(187,178)],[(196,225),(201,225),(202,234),(211,239),(211,243),(205,245),(190,245),(186,242),(186,239),(195,234)]]
def layer(a,m,i,extra=None):
    """The figure on the fine canvas."""
    w,h=CELL[0]*FINE,CELL[1]*FINE; x0=w/2-AXIS[i]*K; y0=h-2-FOOT[i]*K; t=np.dstack([bleed(a,m,1),m.astype(np.float32)]); pre=np.dstack([t[...,:3]*t[...,3:],t[...,3:]])
    q=np.stack([np.asarray(Image.fromarray(pre[...,c].astype(np.float32)).transform((w,h),Image.AFFINE,(1/K,0,-x0/K,0,1/K,-y0/K),Image.BILINEAR)) for c in range(4)],-1); q[...,:3]/=np.maximum(q[...,3:],1e-3); return q,(x0,y0)
def over(o,l): a=l[...,3:]; return np.dstack([l[...,:3]*a+o[...,:3]*(1-a),np.maximum(o[...,3:],a)])
_P=None
def palette():
    global _P
    if _P is None: _P=np.unique(np.r_[baroness.palette(),[[232,231,226],[196,194,188],[230,199,139],[186,143,82]]],axis=0).astype(np.uint8)
    return _P
def small(o,body=None):
    pal=palette(); PL=rgb2lab(pal[None]/255.)[0]; l,on=crisp(*shrink(o)); d=((l[...,None,:]-PL)*np.array([1,1.2,1.2]))**2; im=np.zeros((*on.shape,4),np.uint8); im[on,:3]=np.round(pal*baroness.DIM).astype(np.uint8)[d.sum(-1).argmin(-1)[on]]; im[on,3]=255
    lone=on&(ndi.convolve(on.astype(int),np.ones((3,3),int),mode='constant')<=3); lone[30:]=0; im[lone]=0; on=on&~lone     # single hairs that stick out round the head
    q,n=ndi.label(on,np.ones((3,3))); z=np.bincount(q.ravel()); z[0]=0; im[(z[q]<10)&on]=0; return im
def shift(i,j,box):
    """How far the head of figure j stands from that of figure i."""
    a,b=(rgb2lab(F[k][0]/255.)[...,0] for k in(i,j)); x0,y0,x1,y1=box; best=min((float(np.abs(a[y0:y1,x0:x1]-b[y0+dy:y1+dy,x0+dx:x1+dx]).mean()),dx,dy) for dy in range(-8,9) for dx in range(-10,11)); return best
def feather(m,s=1.5): return ndi.gaussian_filter(m.astype(np.float32),s)[...,None]
def save(i,out):
    """One byte a pixel in the file, the same colours."""
    i=i.copy(); i[i[...,3]==0]=0; paints,k=np.unique(i.reshape(-1,4),axis=0,return_inverse=True); assert len(paints)<=256
    p=Image.fromarray(k.reshape(i.shape[:2]).astype(np.uint8),'P'); p.putpalette(paints[:,:3].tobytes()); p.save(out,transparency=bytes(paints[:,3].tolist())); assert (np.array(Image.open(out).convert('RGBA'))==i).all()
def make():
    out={}; a2,m2=clean(2)
    for n,i in(('',1),('-quarter',2),('-quarter-laugh',4),('-quarter-offer',3),('-side',5),('-back',6)):
        a,m=clean(i)
        if i==5:
            for g in GLASS5: m|=poly(g,m.shape)
            up=poly([(189,153),(208,153),(209,172),(188,172)],m.shape); a[up]*=.86
        out[n]=small(layer(a,m,i)[0])
    # talking: only the mouth changes
    e,dx,dy=shift(2,3,(95,25,150,62)); print('head 3 to 2',e,dx,dy); src=F[3][0]; mouth=poly([(126,70),(150,66),(154,76),(148,88),(134,90),(126,82)],m2.shape); yy,xx=np.indices(m2.shape); half=src[np.clip(yy+dy,0,src.shape[0]-1),np.clip(xx+dx,0,src.shape[1]-1)]
    cy=77; wide=src[np.clip(np.round(cy+(yy-cy)/1.45).astype(int)+dy,0,src.shape[0]-1),np.clip(xx+dx,0,src.shape[1]-1)]; f=feather(mouth); talk=[a2,a2*(1-f)+half*f,a2*(1-f)+wide*f]
    strip=[small(layer(t,m2,2)[0]) for t in talk]; base=out['-quarter']
    for s in strip: keep=(np.indices(s.shape[:2])[0]>30); s[keep]=base[keep]
    out['-quarter-speaking']=np.concatenate(strip,1)
    a3,m3=clean(3); yy3,xx3=np.indices(m3.shape); mouth3=poly([(x+dx,y+dy) for x,y in((126,70),(150,66),(154,76),(148,88),(134,90),(126,82))],m3.shape); back=a2[np.clip(yy3-dy,0,a2.shape[0]-1),np.clip(xx3-dx,0,a2.shape[1]-1)]; f=feather(mouth3); wide3=a3[np.clip(np.round(cy+dy+(yy3-cy-dy)/1.45).astype(int),0,a3.shape[0]-1),xx3]; strip=[small(layer(t,m3,3)[0]) for t in(a3*(1-f)+back*f,a3,a3*(1-f)+wide3*f)]
    for s in strip[1:]: keep=(np.indices(s.shape[:2])[0]>30); s[keep]=strip[0][keep]
    out['-quarter-offer']=strip[0]; out['-quarter-offer-speaking']=np.concatenate(strip,1)
    # a blink: the lids come down over the eyes
    lids=a2.copy()
    for x0,x1,y0,y1 in((118,134,46,55),(141,154,46,55)): lids[y0:y1-2,x0:x1]=a2[y0-9:y1-11,x0:x1]
    b=small(layer(lids,m2,2)[0]); keep=np.indices(b.shape[:2])[0]>30; b[keep]=base[keep]; out['-quarter-blink']=b
    # the glass goes up: her arm and glass of the side view on the half-turned figure, whose own arm is taken away
    armz=poly([(66,110),(84,120),(87,150),(80,180),(78,205),(100,214),(122,203),(134,198),(140,185),(140,150),(166,150),(168,195),(166,226),(160,232),(168,243),(140,246),(138,240),(150,235),(140,228),(110,234),(80,246),(45,250),(36,235),(44,160),(52,125)],m2.shape); lab=rgb2lab(a2/255.); red=ndi.gaussian_filter(lab[...,1],1)>32
    torso=poly([(66,112),(82,118),(160,118),(168,150),(172,185),(166,215),(162,262),(76,262),(82,236),(80,212),(74,190),(72,170),(66,140)],m2.shape); hole=ndi.binary_dilation(armz&(~red|(xx>136)),iterations=3)&(yy>108); known=m2&~hole&red; col=a2.copy()
    for x in range(m2.shape[1]):      # the cloth behind the arm: from above to below it, column by column
        r=np.nonzero(hole[:,x]&torso[:,x])[0]; k=np.nonzero(known[:,x])[0]
        if len(r) and len(k)>8:
            for c in range(3): col[r,x,c]=np.interp(r,k,ndi.uniform_filter1d(a2[k,x,c],5))
    m=(m2&~hole)|(hole&torso); s=ndi.gaussian_filter(col,(1.5,2.5,0)); col=np.where((hole&torso)[...,None],s,col); bodyl,(x0,y0)=layer(col,m,2)
    a5,m5=clean(5); g=np.zeros(m5.shape,bool)
    for q in GLASS5: g|=poly(q,m5.shape)
    a5=F[5][0].copy(); up=poly([(189,153),(208,153),(209,172),(188,172)],m5.shape); a5[up]*=.86; red5=ndi.gaussian_filter(rgb2lab(a5/255.)[...,1],1)>32
    arm=(poly([(84,125),(92,113),(110,112),(120,125),(123,150),(118,180),(110,205),(118,222),(150,215),(165,205),(180,199),(190,196),(203,199),(207,212),(203,228),(180,230),(165,233),(130,243),(80,250),(70,235),(73,180),(79,145)],m5.shape)&m5&~red5); arm=ndi.binary_opening(arm,iterations=1)|g; q,n=ndi.label(arm); z=np.bincount(q.ravel()); z[0]=0; arm=q==z.argmax()
    S,E,W,H=map(V,((98,128),(92,235),(168,219),(196,212))); p=Piece(np.where(arm[...,None],a5,bleed(a5,arm&~g,1)),arm,[('root',S-V((0,6)),S+V((0,4)),8,'all'),('up',S+(E-S)*.2,E,8,'bone'),('low',E,W,7,'bone'),('hand',[(178,150),(214,150),(214,248),(178,248)],(0,0),0,'area')],None,0)
    at=lambda q:V(q)*K+V((x0,y0)); sh=at((66,130)); zb=np.zeros(bodyl.shape[:2])
    for n,hand,elbow,tilt in(('-quarter-lift',(160,166),(84,232),-4),('-quarter-sip',(176,118),(112,214),-34)):
        w=V(hand)-(V((28,-6)) if tilt>-10 else V((22,-20))); o,_=p.draw([stiff(S,sh,K,-6 if tilt>-10 else -20),along(S,E,sh,at(elbow),K),along(E,W,at(elbow),at(w),K),stiff(H,at(hand),K,tilt)],None,zb); out[n]=small(over(bodyl,o))
    return out
if __name__=='__main__':
    o=make(); os.makedirs('out/talk',exist_ok=True)
    for n,i in o.items(): save(i,f'out/talk/baroness{n}.png')
    names=['','-quarter','-quarter-blink','-quarter-lift','-quarter-sip','-quarter-laugh','-quarter-offer','-side','-back']; S=Image.new('RGB',(62*15,150),(150,160,150)); x=0
    for n in names+['-quarter-speaking','-quarter-offer-speaking']: im=Image.fromarray(o[n]); S.paste(im,(x,0),im); x+=im.width
    S.resize((S.width*3,450),0).save('out/talk.png')
