"""The buyer looks back while he runs: the head of M3's last figure on each of the sixteen pictures of his run. Same body, same steps."""
import numpy as np
from PIL import Image
from skimage.color import rgb2lab
A='/tmp/g5/scenarios/gala/art/'
s=np.asarray(Image.open(A+'buyer-cross.png').convert('RGBA')); w=s.shape[1]//16; h=np.asarray(Image.open('/tmp/m5/out/buyer-look-back.png').convert('RGBA'))
def tie(f):
    l=rgb2lab(f[...,:3]/255.); m=(f[...,3]>0)&(l[...,0]<22); m[45:]=0; m[:16]=0; ys,xs=np.nonzero(m)
    from scipy import ndimage as ndi
    p,n=ndi.label(m,np.ones((3,3))); z=np.bincount(p.ravel()); z[0]=0; ys,xs=np.nonzero(p==z.argmax()); return ys.min(),(xs.min()+xs.max())//2
def coloured(f): l=rgb2lab(f[...,:3]/255.); return (f[...,3]>0)&((np.hypot(l[...,1],l[...,2])>17)|(l[...,0]<55))
hy,hx=tie(h); Y,X=np.indices(h.shape[:2]); head=coloured(h)&(Y<hy)&(abs(X-hx)<14); head|=(h[...,3]>0)&(Y<hy)&(Y>hy-6)&(abs(X-hx)<7); out=[]
for k in range(16):
    f=s[:,k*w:(k+1)*w].copy(); ty,tx=tie(f); y,x=np.indices(f.shape[:2]); old=coloured(f)&(y<ty)&(abs(x-tx)<17); f[old]=0
    ys,xs=np.nonzero(head); f[ys+ty-hy,xs+tx-hx]=h[ys,xs]
    # what the old head hid behind the new one is collar
    for yy in range(ty-9,ty):
        r=f[yy]; on=np.flatnonzero(r[:,3]); 
        for a,b in zip(on,on[1:]):
            if 1<b-a<8: r[a+1:b]=r[a] if abs(a-tx)>abs(b-tx) else r[b]
    out.append(f); print(k,ty,tx,end='; ')
Image.fromarray(np.concatenate(out,1)).save('/tmp/m5/out/buyer-cross-back.png')
im=Image.new('RGBA',(136*8,160),(120,130,120,255))
for k,f in enumerate(out): i=Image.fromarray(f[:80]); im.paste(i,(k%8*136,k//8*80),i)
im.resize((im.width*2,320),0).convert('RGB').save('/tmp/m5/z.png')
