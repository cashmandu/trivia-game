"""Cuts every figure out of the new sheets: out/fig/D1-1.png ... with a clean see-through background."""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.color import rgb2lab
S='PICTURES/'
FILES=dict(D1='D1-Great-Dane-standing',D2='D2-Great-Dane-struggle',D3='D3-Great-Dane-running',B1='B1-Baroness-talking',B2='B2-Baroness-and-dog-pull',B3='B3-Baroness-after-fall')
def figures(k):
    im=np.asarray(Image.open(S+FILES[k]+'.png').convert('RGB')); lab=rgb2lab(im.astype(np.float32)/255); L,c=lab[...,0],np.hypot(lab[...,1],lab[...,2])
    bg=np.median(L[:20]); d=np.sqrt((L-bg)**2+c*c); on=(d>15); on=ndi.binary_opening(on,iterations=1); q,n=ndi.label(on,np.ones((3,3))); s=np.bincount(q.ravel()); s[0]=0; big=[i for i in np.nonzero(s>4000)[0]]
    boxes=ndi.find_objects(q); out=[]
    for i in sorted(big,key=lambda i:boxes[i-1][1].start+boxes[i-1][1].stop):
        m=q==i; y,x=boxes[i-1]; p=6; y=slice(max(0,y.start-p),y.stop+p); x=slice(max(0,x.start-p),x.stop+p); m=m[y,x]; h=ndi.binary_fill_holes(m)&~m; lq,ln=ndi.label(h); z=np.bincount(lq.ravel()); z[0]=0; m=m|((z[lq]<25)&h)
        out.append((im[y,x],m,(x.start,y.start)))
    return bg,out
if __name__=='__main__':
    for k in FILES:
        bg,f=figures(k); print(k,round(float(bg),1),[(a.shape[1],a.shape[0],o) for a,m,o in f])
        for i,(a,m,o) in enumerate(f): Image.fromarray(np.dstack([a,(m*255).astype(np.uint8)])).save(f'out/fig/{k}-{i+1}.png')
