"""The banana guard's pictures with his green uniform in crimson. Only cloth changes."""
import glob
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import sys
A,OUT=sys.argv[1:3]  # the green pictures, and where the red ones go
h=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)])
GREEN={'222f2a':'3a0611','2a3a33':'5a0a1a','324038':'6a0d1f','31443a':'7b0f24','3b4b47':'7b0f24','394e42':'8b1229','415449':'9b152d','42594c':'a9192f','4d6658':'b71e37','546959':'cf3549'}
PEAK={'1b2120 222f2a':'1b2120','272d29 2a3a33 324038 31443a':'272d29','363737 3b4b47 394e42':'363737','415449 42594c 4d6658 546959 545653':'545653'}
SKIN=('d29b80','cf9b81','aa7964','e8baa2','f1c1a5','a0705c','6e493c','7f5747','80766b','af9f91','b2aea6','7a776a')
key=lambda a:(a[...,0].astype(int)<<16)|(a[...,1].astype(int)<<8)|a[...,2]
is_=lambda k,*c:np.isin(k,[int(x,16) for x in c])
RAISED=[(16,25,130,144),(18,28,135,148),(32,42,128,143),(18,28,135,148)]  # the shoe that is off the ground in each picture of the walk
def one(a,raised=None,front=True):
    H,W=a.shape[:2];k=key(a);solid=a[...,3]>0;YS,XS=np.mgrid[:H,:W]
    top=np.argmax(solid.any(1)); foot=H-1-np.argmax(solid.any(1)[::-1])
    badge=is_(k,'ceb075','f7dd9e')&(YS<top+12); by,bx=np.argwhere(badge).mean(0) if badge.any() else (top+4,W/2)
    side=not is_(k,'f6f2eb')[int(by)+20:int(by)+26].sum()>12
    face=is_(k,'d29b80','cf9b81','aa7964','e8baa2')&(YS<top+24); fx=np.argwhere(face)[:,1].mean()
    visor=(YS>=by+4)&(YS<=by+10)&(abs(XS-fx)<11) if not side else (YS>=by+3)&(YS<=by+10)&(XS<fx+4)
    white=is_(k,'f6f2eb')&(YS>by+18)&(YS<by+42)&(abs(XS-fx)<12); wx=np.argwhere(white)[:,1].mean() if white.any() else fx
    tie=(YS>=by+20)&(YS<=by+42)&(abs(XS-wx)<=4)
    if side: tie=(YS>=by+18)&(YS<=by+34)&(XS<=wx+3)&(XS>=wx-7)
    # a tie is black that the shirt lies beside, and what hangs on from it
    shoe=np.zeros_like(solid)
    lap=YS>=foot-13
    seed=is_(k,'1b2120','272d29','363737')&lap&solid
    allowed=is_(k,'1b2120','272d29','363737','222f2a','545653','7a776a','324038','2a3a33')&(YS>=foot-11)&solid
    shoe=ndi.binary_propagation(seed&(YS>=foot-9),mask=allowed)
    if raised:
        l,r,t,b=raised;box=(XS>=l)&(XS<r)&(YS>=t)&(YS<b)&solid;own=is_(k,'1b2120','272d29','363737','545653','7a776a')
        rows=np.flatnonzero((box&own).sum(1)>=(box&~own).sum(1)); shoe|=box&(YS>=rows[0])
    # the peak of his cap: the same shape in every picture, black all over, and nothing else on the cap is
    cap=np.zeros_like(solid)
    if front:
        skin=is_(k,*SKIN); low=next(y for y in range(int(by)+4,int(by)+14) if skin[y,int(fx)-5:int(fx)+6].sum()>=4)
        l,r=np.flatnonzero(solid[low-5:low-1].any(0))[[0,-1]]; mid=(l+r)/2-.5
        for y,half in ((low-4,5),(low-3,7),(low-2,8),(low-1,8.5),(low,8.5)): cap[y]=abs(XS[y]-mid)<=half
        cap&=solid&~skin; visor=cap&False
    zone=visor|tie|shoe
    out=a.copy()
    for g,r in GREEN.items():
        m=is_(k,g)&solid
        out[m,:3]=h(r)
    out[is_(k,'272d29','1b2120','222f2a')&solid,:3]=h('3a0611')
    blk=(zone&is_(k,'1b2120','272d29','363737','222f2a','545653','7a776a','324038','2a3a33'))
    out[blk]=a[blk]
    for g,b in (('222f2a','272d29'),('324038','363737'),('2a3a33','272d29')):
        out[blk&is_(k,g),:3]=h(b)
    out[(~zone)&is_(k,'363737')&solid&(YS>by+12),:3]=h('5a0a1a')
    for g,b in PEAK.items(): out[cap&is_(k,*g.split()),:3]=h(b)
    # grey in the cloth: the light on an edge of it
    around=ndi.uniform_filter((is_(k,*GREEN)&solid).astype(float),3)
    m=is_(k,'545653')&~zone&~cap&solid&(around>.4); out[m,:3]=h('8b1229')
    return out
if __name__=='__main__':
    import os
    for f in sorted(glob.glob(A+'/guard*.png')):
        n=os.path.basename(f)
        a=np.asarray(Image.open(f).convert('RGBA')); many={'guard-talk':4,'guard-palm-talk':4,'guard-walk':4}.get(n[:-4],1); w=a.shape[1]//many
        made=np.concatenate([one(a[:,i*w:(i+1)*w],RAISED[i] if 'walk' in n else None,'reach' not in n) for i in range(many)],1)
        if 'walk' in n: # in the last picture the other foot passes, or he would limp
            a4=made[:,3*w:]; a4[88:,:56]=a4[88:,:56][:,::-1].copy()
        k=key(made); white=is_(k,'f6f2eb')&(made[...,3]>0); reds=is_(k,*GREEN.values())&(made[...,3]>0)
        for y,x in np.argwhere(white&(ndi.convolve(reds.astype(int),np.ones((3,3)),mode='constant')>=5)&(ndi.convolve(white.astype(int),np.ones((3,3),int),mode='constant')<2)):
            around=made[y-1:y+2,x-1:x+2][reds[y-1:y+2,x-1:x+2]]; made[y,x]=np.median(around,0).astype(int) if False else around[len(around)//2]; print('  a white speck gone at',x,y)
        Image.fromarray(made).save(f'{OUT}/museum-{n}',optimize=True); print(n,len(np.unique(made[made[...,3]>0],axis=0)))
