"""python badge.py <repo>: the captain running left, with the badge on his left chest, over the pocket, as when he stands. Saves art/captain-run-left.png."""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as N
A=sys.argv[1]+'/scenarios/gala/art/'; rd=lambda n:np.array(Image.open(A+n+'.png').convert('RGBA'))
gold=lambda f:(f[...,3]>127)&(f[...,0].astype(int)-f[...,2]>45)&(f[...,0]>90)&(f[...,1].astype(int)-f[...,2]>25)
def comps(m):
    l,c=N.label(m,np.ones((3,3))); return [(int((l==z).sum()),l==z,np.argwhere(l==z).mean(0)) for z in range(1,c+1)]
s=rd('captain'); C=[c for c in comps(gold(s)) if 30<c[2][0]<52]; C.sort(key=lambda c:-c[0]); by,bx=C[0][2]; badge=C[0][1]; badge=N.binary_fill_holes(N.binary_dilation(badge)&(s[...,:3].max(-1)>75)|badge)
btn=min((c for c in C[1:] if c[2][0]>by+3),key=lambda c:abs(c[2][1]-bx)); dy,dx=by-btn[2][0],bx-btn[2][1]; print('badge',badge.sum(),(by,bx),'over the button by',dy,dx)
by,bx=int(by),int(bx); px=[(y-by,x-bx,s[y,x].copy()) for y,x in zip(*np.nonzero(badge))]
a=rd('captain-run'); n=8; w=a.shape[1]//n; out=[]; prev=None
for k in range(n):
    f=a[:,k*w:(k+1)*w][:,::-1].copy(); on=f[...,3]>127; G=[c for c in comps(gold(f)) if 28<c[2][0]<62]
    old=max((c for c in G if c[2][1]<52),key=lambda c:c[0]); oy,ox=old[2]
    b=min((c for c in G if c[2][1]>ox+8 and oy<c[2][0]<oy+14),key=lambda c:abs(c[2][0]-oy-5)+.3*abs(c[2][1]-ox-16)); y0,x0=b[2]
    bad=N.binary_dilation(old[1])&on; good=on&~bad&(f[...,:3].max(-1)<90)&~gold(f); _,(iy,ix)=N.distance_transform_edt(~good,return_indices=True); f[bad]=f[iy[bad],ix[bad]]
    for y,x,v in px: f[y+int(round(y0+dy)),x+int(round(x0))]=v
    out.append(f); print(k,'old',(round(oy),round(ox)),old[0],'pocket',(round(y0),round(x0)))
Image.fromarray(np.concatenate(out,1)).save(A+'captain-run-left.png')
