"""python left.py <repo> <strip> <frames> <dx>: the strip heading left, with the flower and the pocket square on his other lapel, where they belong.
dx: how far the flower goes to the right, in pixels. Saves art/<strip>-left.png."""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as N
repo,name,n,dx=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); A=repo+'/scenarios/gala/art/'
a=np.array(Image.open(A+name+'.png').convert('RGBA')); w=a.shape[1]//n; out=[]
for k in range(n):
    f=a[:,k*w:(k+1)*w][:,::-1].copy(); c=f[...,:3].astype(int); on=f[...,3]>127; H=f.shape[0]
    red=on&(c[...,0]>110)&(c[...,0]-c[...,1]>70)&(c[...,1]<100); red[:20]=0; red[60:]=0; l,q=N.label(red,np.ones((3,3))); z=1+int(np.argmax([(l==i).sum() for i in range(1,q+1)])); red=l==z; ys,xs=np.nonzero(red)
    y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
    flower=red|N.binary_dilation(red)&on&(c.sum(-1)<430)&(c[...,0]-c[...,2]>20)
    sq=on&(c.max(-1)<110); box=np.zeros_like(sq); box[y1+2:y1+8,x0-3:x1+4]=1; sq&=box
    sq2=sq|N.binary_dilation(sq)&box&on&(c.sum(-1)<520)
    got=[(y,x,f[y,x].copy()) for m in(flower,sq2) for y,x in zip(*np.nonzero(m))]
    pink=on&(c[...,0]-c[...,2]>45)&(c[...,0]>120); b2=np.zeros_like(sq); b2[y0-2:y1+3,x0-2:x1+3]=1; bad=flower|sq2|pink&b2
    good=on&~N.binary_dilation(bad)&(c.min(-1)>120); _,(iy,ix)=N.distance_transform_edt(~good,return_indices=True); f[bad]=f[iy[bad],ix[bad]]
    lo=min(x for _,x,_ in got); hi=max(x for _,x,_ in got)
    for y,x,v in got: f[y,x0+dx+(hi-x)]=v                    # turned over
    out.append(f); print(k,(y0,y1,x0,x1),int(flower.sum()),int(sq2.sum()))
Image.fromarray(np.concatenate(out,1)).save(A+name+'-left.png')
