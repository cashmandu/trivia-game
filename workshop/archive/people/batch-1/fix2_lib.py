import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from views import V
from fix import plate, poly
def square(im, fg, keep, num, name):
    """Everything outside keep becomes backdrop, and the rest of the square is one plain backdrop colour."""
    clean=~ndi.binary_dilation(fg,iterations=7)
    rr,cc=ndi.distance_transform_edt(~clean,return_distances=False,return_indices=True)
    off=ndi.binary_dilation(fg&~keep,iterations=6)&~keep
    im=im.copy(); im[off]=im[rr[off],cc[off]]
    l,t,r,b=[round(v*1.5) for v in V[num][name]]; r,b=min(r,im.shape[1]),min(b,im.shape[0]); l,t=max(0,l),max(0,t)
    crop=im[t:b,l:r]; side=max(crop.shape[:2])+24; top=(side-crop.shape[0])//2; left=(side-crop.shape[1])//2
    back=np.median(im[t:b,l:r][clean[t:b,l:r]],axis=0).astype(np.uint8)
    out=np.empty((side,side,3),np.uint8); out[:]=back; out[top:top+crop.shape[0],left:left+crop.shape[1]]=crop
    Image.fromarray(out).save(f'crop/{num}-{name}.png'); np.save(f'crop/{num}-{name}.npy',np.array([l,t,r,b,left,top,side])); k=np.zeros((side,side),bool); k[top:top+crop.shape[0],left:left+crop.shape[1]]=ndi.binary_dilation(keep,iterations=1)[t:b,l:r]; Image.fromarray(k).save(f'crop/{num}-{name}-keep.png')
def solid(num): return np.asarray(Image.open(f'sheet/{num}.png').convert('RGBA'))[...,3]/255>0.4
