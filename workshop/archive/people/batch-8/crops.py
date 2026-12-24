import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
N=dict(C19=6,C20=4,C21=4,C22=4,C23=5,C24=4,C25=5,C26=5,C27=4,C28=6,C29=4,C30=4,C31=2,C32=3,M6=6,M7=5,M8=4,M9=5)
rows=[]; boxes={}
for n,k in N.items():
    im=np.asarray(Image.open(f'src/{n}.png').convert('RGB')); g=im.astype(int)
    bg=np.median(np.concatenate([g[:,:12],g[:,-12:]],1),1)[:,None]   # the background by row
    d=np.abs(g-bg).max(-1); sat=g.max(-1)-g.min(-1); m=(d>60)|(sat>40)
    l,c=ndi.label(ndi.binary_dilation(m,iterations=2)); s=np.bincount(l.ravel()); s[0]=0
    big=np.argsort(-s)[:k]; big=sorted(big,key=lambda z:np.nonzero((l==z).any(0))[0].mean())
    B=[]
    for i,z in enumerate(big):
        ys,xs=np.nonzero(l==z); b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1); B.append(tuple(int(v) for v in b))
    print(n,sorted(s)[-k-1:],B); boxes[n]=B
    for i,(x0,y0,x1,y1) in enumerate(B):
        # only this figure: everything belonging to another one becomes background
        L,T,R,Bt=max(0,x0-14),max(0,y0-14),min(1344,x1+14),min(756,y1+14); c=im[T:Bt,L:R].copy(); other=np.isin(l,[q for q in big if q!=big[i]])[T:Bt,L:R]
        other=ndi.binary_dilation(other,iterations=3); b=np.broadcast_to(bg[T:Bt],c.shape); c[other]=b[other].astype(np.uint8)
        side=max(c.shape[:2])+40; t=(side-c.shape[0])//2; q=(side-c.shape[1])//2
        Image.fromarray(np.pad(c,((t,side-c.shape[0]-t),(q,side-c.shape[1]-q),(0,0)),mode='edge')).save(f'crop/{n}-{i+1}.png'); np.save(f'crop/{n}-{i+1}.npy',np.array([L,T,q,t])); rows.append(f'/tmp/b6/crop/{n}-{i+1}.png\t/tmp/b6/cut/{n}-{i+1}.png')
for i in range(2): open(f'l{i}.txt','w').write('\n'.join(rows[i::2]))
print(len(rows))
