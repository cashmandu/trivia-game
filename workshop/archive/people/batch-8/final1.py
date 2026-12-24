"""The walks and runs at the size of the game's own strips: python final1.py <gala art folder> <out folder of walk6/runs6> <where to>
Every strip takes the place of the old one: same height, same ground, the head as far from the middle as before."""
import sys
from runs6 import *
ART,SRC,TO=sys.argv[1:4]
os.makedirs(TO,exist_ok=True)
rd=lambda n:np.array(Image.open(f'{ART}/{n}.png').convert('RGBA'))
def heads(f):
    on=f[...,3]>0; ys,xs=np.nonzero(on); top=ys.min(); r=xs[ys<top+18]; return (np.percentile(r,2)+np.percentile(r,98))/2
def like(name,n):
    a=rd(name); w=a.shape[1]//n; F=[a[:,k*w:(k+1)*w] for k in range(n)]; return a.shape[0],max(np.nonzero(f[...,3])[0].max() for f in F),np.mean([heads(f) for f in F])-w/2
def fit(fs,h,sole,off,name):
    """All of them on one canvas, as narrow as they allow, with the middle of the head where it was."""
    low=[np.nonzero(f[...,3])[0].max() for f in fs]; hx=np.mean([heads(f) for f in fs]); mid=hx-off; l=min(np.nonzero(f[...,3])[1].min() for f in fs); r=max(np.nonzero(f[...,3])[1].max() for f in fs)
    half=int(np.ceil(max(mid-l,r+1-mid)))+1; mid=int(round(mid)); out=[]
    for f,b in zip(fs,low):
        o=np.zeros((h,2*half,4),np.uint8); ys,xs=np.nonzero(f[...,3]); Y=ys+sole-int(np.median(low)); X=xs-mid+half; k=(Y>=0)&(Y<h)&(X>=0)&(X<2*half); 
        if (~k).sum(): print('LOST',name,(~k).sum())
        o[Y[k],X[k]]=f[ys[k],xs[k]]; out.append(o)
    print(name,len(out),(2*half,h),'low',low,'off',round(off,1)); return out
def save(name,fs): Image.fromarray(np.concatenate(fs,1)).save(f'{TO}/{name}.png')
def even(fs): # a head that stays the same size and shape in every picture
    return list(headlock(np.stack(fs)))
if __name__=='__main__':
    S={}
    for sheet,who in [('C24','captain'),('C27','valet'),('C29','dealer')]:
        h,s,o=like(who+'-cross',8); S[who+'-cross']=fit(even(np.load(f'{SRC}/{sheet}-walk.npy')),h,s,o,who+'-cross')
    # the captain's run: his long stride with the other arm in front is his third picture on the legs of the second
    pal=pal_of(ART,'C25'); cell=SHEETS['C25'][1]; two,three=pad(get('C25',2)),pad(get('C25',3))
    def both():
        rgb,a,o=two; R,A,O=three; dx,dy=261,8; y,x=np.indices(a.shape); sx,sy=x+o[0]-O[0]+dx,y+o[1]-O[1]+dy; ok=(sx>=0)&(sx<A.shape[1])&(sy>=0)&(sy<A.shape[0]); u=np.zeros_like(a); ur=rgb.copy(); u[ok]=A[sy[ok],sx[ok]]; ur[ok]=R[sy[ok],sx[ok]]
        return rgb,a,u,ur,o
    rgb,a,u,ur,o=both(); y,x=np.indices(a.shape); Y,X=y+o[1],x+o[0]
    hem=np.interp(X,[330,480,540,620],[430,432,438,438]); up=np.where(Y<hem,u,0); legs=np.where(Y>=hem-14,a,0)*np.where(Y<hem,(u>.5),1); m=np.maximum(up,legs); c=np.where((up>.5)[...,None],ur,rgb)
    def one(rgb,a,half,cell=cell,pal=pal,plain=False):
        if plain: # the gold on his shoulders and sleeves, which he has nowhere else, in the blue beside it
            top=np.nonzero(a>.5)[0].min(); g=(rgb[...,0]-rgb[...,2]>.1)&(rgb[...,0]<.95)&(a>.3); yy=np.indices(a.shape)[0]; hx=head_x(a,cell); g&=(yy>top+24*cell)&(yy<top+52*cell); skin=(rgb[...,0]>.55); g&=~ndi.binary_opening(skin,iterations=3); g=ndi.binary_dilation(g,iterations=3)&(a>.3); rgb=spread_colour(rgb,1-g.astype(np.float32))
        ax,ay=head_x(a,cell),np.nonzero(a>.5)[0].max()+1; off,lab=best_offset(rgb,a,ax,ay,half,158,cell); return shrink(rgb,a,ax,ay,half,158,cell,pal,off,lab)
    F=[one(*two[:2],72),one(*pad(get('C25',1))[:2],72),one(c,m,72),one(*three[:2],72)]; F=list(headlock(np.stack(F),0,which=[1]))[:2]+list(headlock(np.stack(F),3,which=[2]))[2:]
    h,s,o=like('captain-run',8); S['captain-run']=fit(F,h,s,o,'captain-run')
    F=[one(*pad(get('C25',i))[:2],44,plain=True) for i in (4,5)]; h,s,o=like('captain-leave',8); S['captain-hurry-away']=fit(F,h,s,o,'captain-hurry-away')
    h,s,o=like('buyer-cross',8); F=list(np.load(f'{SRC}/C21-run.npy')[:2]); S['buyer-cross']=fit(even(F),h,s,o,'buyer-cross')
    h,s,o=like('buyer-away',8); S['buyer-away']=fit(list(np.load(f'{SRC}/C22-away.npy')),h,s,o,'buyer-away')
    h,s,o=like('guard-walk',8); S['guard-walk']=fit(list(np.load(f'{SRC}/C28-walk.npy')),h,s,o,'guard-walk')
    for k,v in S.items(): save(k,v)
    rows=[np.stack(v) for v in S.values()]; show(rows,'final1')
