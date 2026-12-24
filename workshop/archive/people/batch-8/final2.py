"""Pictures heading left, and the buyer looking back: python final2.py <where final1 saved>"""
import sys; from final1 import *
TO=sys.argv[3]
def cutup(n,k): a=np.array(Image.open(f'{TO}/{n}.png').convert('RGBA')); w=a.shape[1]//k; return [a[:,i*w:(i+1)*w].copy() for i in range(k)]
# the captain's badge on his left chest, as far over the pocket's button as when he stands
c=rd('captain'); gold=lambda f:(f[...,3]>127)&(f[...,0].astype(int)-f[...,2]>45)&(f[...,0]>90)&(f[...,1].astype(int)-f[...,2]>25)
l,n=ndi.label(gold(c),np.ones((3,3))); m=l==l[38,45]; m=ndi.binary_fill_holes(m); badge=[(y-45,x-46,c[y,x].copy()) for y,x in zip(*np.nonzero(m))]; print('badge',len(badge))
POCKET=[(51,50),(53,51),(51,44),(53,44)]; OLD=[(46,34),(47,36),None,None]; out=[]
for k,f in enumerate(cutup('captain-run',4)):
    f=f[:,::-1].copy(); 
    if OLD[k]:
        l,n=ndi.label(gold(f),np.ones((3,3))); y,x=OLD[k]; near=l[y-2:y+3,x-2:x+3]; o=l==near[near>0][0]; on=f[...,3]>127; bad=ndi.binary_dilation(o)&on; good=on&~bad&(f[...,:3].max(-1)<90); _,(iy,ix)=ndi.distance_transform_edt(~good,return_indices=True); f[bad]=f[iy[bad],ix[bad]]
    py,px_=POCKET[k]
    for y,x,v in badge:
        if k>1 and x==min(b[1] for b in badge): continue   # seen from the side it is a little narrower
        f[int(round(y+py)),x+px_]=v
    out.append(f)
save('captain-run-left',out)
# the buyer's flower: left.py; his face when he looks back is M3's
shutil=__import__('shutil'); shutil.copy('/tmp/b6/fake/scenarios/gala/art/buyer-cross-left.png',f'{TO}/buyer-cross-left.png')
h=np.asarray(Image.open('/tmp/m5/out/buyer-look-back.png').convert('RGBA')); lb=lambda f:rgb2lab(f[...,:3]/255.)
def tie(f):
    l=lb(f); m=(f[...,3]>0)&(l[...,0]<22); m[45:]=0; m[:16]=0; p,n=ndi.label(m,np.ones((3,3))); z=np.bincount(p.ravel()); z[0]=0; ys,xs=np.nonzero(p==z.argmax()); return ys.min(),(xs.min()+xs.max())//2
def coloured(f): l=lb(f); return (f[...,3]>0)&((np.hypot(l[...,1],l[...,2])>17)|(l[...,0]<55))
hy,hx=tie(h); Y,X=np.indices(h.shape[:2]); head=coloured(h)&(Y<hy)&(abs(X-hx)<14); head|=(h[...,3]>0)&(Y<hy)&(Y>hy-6)&(abs(X-hx)<7)
for name in ('buyer-cross','buyer-cross-left'):
    out=[]; H=h if name=='buyer-cross' else h[:,::-1]; HM=head if name=='buyer-cross' else head[:,::-1]; hy,hx=tie(H)
    for f in cutup(name,2):
        ty,tx=tie(f); y,x=np.indices(f.shape[:2]); old=coloured(f)&(y<ty)&(abs(x-tx)<17); f[old]=0; ys,xs=np.nonzero(HM); f[ys+ty-hy,xs+tx-hx]=H[ys,xs]
        for yy in range(ty-9,ty):
            r=f[yy]; on=np.flatnonzero(r[:,3])
            for a,b in zip(on,on[1:]):
                if 1<b-a<8: r[a+1:b]=r[a] if abs(a-tx)>abs(b-tx) else r[b]
        out.append(f); print(name,ty,tx)
    save(name.replace('cross','cross-back'),out)
show([np.stack(cutup(n,k)) for n,k in (('captain-run-left',4),('buyer-cross',2),('buyer-cross-left',2),('buyer-cross-back',2),('buyer-cross-back-left',2))],'final2',3)
