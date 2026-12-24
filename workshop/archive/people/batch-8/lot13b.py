"""C22's walk toward us and C23's grabbing, clutching, leaping and getting ready, for Lot 13: python lot13b.py <gala art> <part 3's src/art-src> <out>"""
import sys; _a=sys.argv[:]
from lot13 import *
from scipy import ndimage as ndi
base=np.array(Image.open(f'{ART}/buyer-grip.png').convert('RGBA')); H=base.shape[0]; SOLE=np.nonzero(base[...,3])[0].max()
def rd(n): return np.array(Image.open(f'/tmp/b6/out/{n}.png').convert('RGBA'))
def headx(a): ys,xs=np.nonzero(a[...,3]); r=xs[ys<ys.min()+18]; return (np.percentile(r,2)+np.percentile(r,98))/2
def feetx(a): ys,xs=np.nonzero(a[...,3]); r=xs[ys>ys.max()-12]; return (r.min()+r.max())/2
HOFF=headx(base)-base.shape[1]/2; FOFF=feetx(base)-base.shape[1]/2
def place(a,by,W=136,up=0):
    ys,xs=np.nonzero(a[...,3]); mid=(headx(a)-HOFF) if by=='head' else feetx(a)-FOFF; o=np.zeros((H,W,4),np.uint8); Y=ys-ys.max()+SOLE-up; X=np.floor(xs-mid+W/2+.5).astype(int); k=(Y>=0)&(Y<H)&(X>=0)&(X<W)
    if (~k).sum(): print('LOST',(~k).sum())
    o[Y[k],X[k]]=a[ys[k],xs[k]]; return Image.fromarray(o)
R={}
for n,new in (('C23-1','lifts'),('C23-4','ready')): im=place(rd(n),'feet'); g=swap(im,'front'); print(new,g and (g[1],g[2],g[3])); R[new]=(im,g[0])
im=place(rd('C23-2'),'head'); a=np.array(im); lab=rgb2lab(a[...,:3]/255.); C=np.hypot(lab[...,1],lab[...,2]); h=np.degrees(np.arctan2(lab[...,2],lab[...,1])); y,x=np.indices(C.shape)
m=(a[...,3]>0)&(y>34)&(y<72)&(h>66)&(h<100)&((C>21)|(C>11)&(lab[...,0]<38))&(lab[...,0]<75); m=ndi.binary_opening(ndi.binary_closing(m),iterations=1)&(a[...,3]>0); case=np.array(Image.open(f'{CASE}/front.png').convert('RGBA')); v=case[case[...,3]>0]; u,n_=np.unique(v,axis=0,return_counts=True); v=np.repeat(u,n_,0); lv=rgb2lab(v[:,:3][None]/255.)[0,:,0]; v=v[(lv>45)][np.argsort(lv[lv>45])]
r=np.argsort(np.argsort(lab[...,0][m]+np.linspace(0,1e-3,m.sum()))); b=a.copy(); b[m]=v[(r*(len(v)-1)/(m.sum()-1)).astype(int)]; 
# as few colours as everything else
q=Image.fromarray(b).convert('RGB').quantize(40,dither=0).convert('RGB'); qa=np.array(q); b[m,:3]=qa[m]; R['clutches']=(im,Image.fromarray(b)); print('clutch',m.sum())
R['leaps']=(place(rd('C23-3'),'head'),)*2
w=[place(rd(f'C22-{i}'),'head',104) for i in (3,4)]; s=Image.new('RGBA',(208,H)); [s.paste(i,(k*104,0)) for k,i in enumerate(w)]; s.save(f'{OUT}/buyer-hurries.png')
for k,(a_,b_) in R.items(): b_.save(f'{OUT}/buyer-lot-13-{k}.png' if k!='leaps' else f'{OUT}/buyer-leaps.png')
S=Image.new('RGB',(136*4+208,H*2),(206,206,210))
for j,(a_,b_) in enumerate(R.values()): S.paste(a_,(j*136,0),a_); S.paste(b_,(j*136,H),b_)
S.paste(s,(544,0),s); S.resize((S.width*2,S.height*2),0).save('/tmp/b6/look/l13b.png')
