import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from views import V
from fix import plate, poly, KEEP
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
rows=[]
yx=np.mgrid[:756,:1344]; yy,xx=yx[0]/1.5,yx[1]/1.5
for (num,name),pts in KEEP.items():
    im=plate(num); fg=solid(num); keep=poly(im.shape,pts)
    l,t,r,b=V[num][name]; keep&=(xx>=l-4)&(xx<=r+4)
    if (num,name)==('05','cross'):
        case=poly(im.shape,[(605.6,246),(609.6,247.4),(609.6,290.5),(600,291.3),(594.3,286),(597,276)])
        hand=poly(im.shape,KEEP[('05','case')])
        hole=case&ndi.binary_dilation(hand,iterations=6)
        ys,xs=np.nonzero(hole); src=round(613.2*1.5)
        im[ys,xs]=im[np.clip(np.round(ys+(src-xs)*0.38).astype(int),0,755),src]
        keep|=case
    if num=='05' and name=='case': keep&=~((xx<503)&(yy<285))   # the back view's sleeve
    if num=='05' and name=='cross': keep&=~((xx>740)&(yy<200))|((xx<746))
    square(im,fg,keep,num,name); rows.append((num,name))
im=plate('03'); a=im.astype(int); fg=solid('03')
crimson=(a[...,0]>a[...,1]+14)&(xx>842); glove=(a.min(2)>105)&(a[...,0]-a[...,1]<16)
sleeve=(xx<861)&(yy>205)&(yy<237)&(a[...,0]<=a[...,1]+10)
shoe=(xx<849.5)&(yy>428)&(yy<458)&(a.max(2)<90)&(a[...,0]<=a[...,1]+12)
keep=((xx<842)&~((xx>826)&(yy<142)&(a[...,0]>a[...,1]+14)&(yy<130)|(xx>832)&(yy<130)))|((glove|sleeve)&(xx<876)&(yy>146)&(yy<253)&~crimson)|shoe
lone,n=ndi.label(keep); size=ndi.sum(keep,lone,range(1,n+1)); keep=np.isin(lone,1+np.flatnonzero(size>150)); keep=ndi.binary_closing(keep,iterations=1)
keep&=xx>744
im2=im.copy(); back=np.array([206,206,206],np.uint8); im2[(xx>=826)&~keep]=back
square(im2,fg&keep|(fg&(xx<842)&(xx<744)),keep,'03','reach'); rows.append(('03','reach'))
im=plate('04'); fg=solid('04')
board=poly(im.shape,[(828,257),(836.5,251.4),(849,251.4),(853,253.2),(860,254.6),(863,253.6),(864.5,251),(870,251.4),(876,253.8),(880,254.6),(883.5,253.4),(885.5,251.2),(897,251),(897,265),(828,265)])
coat=board&(xx<834.5); im[board]=np.array([233,233,233]); ys,xs=np.nonzero(coat); im[ys,xs]=im[round(250*1.5)-(ys%4),xs]
square(im,fg&~(board&~coat),(xx>742),'04','reach'); rows.append(('04','reach'))
open('q3.txt','w').write('\n'.join(f'/tmp/art2/crop/{n}-{v}.png\t/tmp/art2/cut/{n}-{v}.png' for n,v in rows))
ims=[Image.open(f'/tmp/art2/crop/{n}-{v}.png') for n,v in rows]
h=560; ims=[i.resize((h,h)) for i in ims]; out=Image.new('RGB',(h*4,h*2))
for k,i in enumerate(ims): out.paste(i,((k%4)*h,(k//4)*h))
out.save('look/fix.png')
