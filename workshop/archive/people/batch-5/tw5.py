import sys; sys.path.insert(0,'/tmp/w')
from tweens import *
O='/tmp/m5/out/'; rows=[]
for a,b in (('dealer','dealer-startled'),('valet','valet-startled'),('valet-knees','valet-startled'),('valet-palm','valet-startled')):
    A,o,B=tween(a,b,TS); Image.fromarray(np.concatenate(o,1)).save(O+name(a,b)+'.png'); rows.append([A.p,*o,B.p])
show(rows,'/tmp/m5/z.png',2)
# the buyer walking off with his case: the top half of the picture that has it, the steps of the one that walks
import away as W
from away import *
OLD='/tmp/old/scenarios/gala/art/'; L.A=OLD; p,b=W.art('buyer-away'),W.art('buyer-leave'); y,x=np.indices(p.shape[:2]); on=p[...,3]>0; m=on&(y>=86)&((x<66)|((y>112)&(x<68))); body=only(p,on&~m)
sm=(b[...,3]>0)&(y>=85)&(x>35)&(x<68); stand=only(b,sm); X=np.flatnonzero(stand[...,3].any(0)); mid=int(X.min()+X.max()); fs=[]
for i in range(16):
    one,dx,up=legs_between(stand,sm,86,(mid+1)/2,146,8,i/16,only(p,m),101,peak=2,bob=2); fs.append(paste(paste(np.zeros_like(p),only(one,y>=60)),body,dx,-up))
Image.fromarray(strip(fs)).save(O+'buyer-leave-case.png'); show([fs[:8]],'/tmp/m5/z2.png',2)
