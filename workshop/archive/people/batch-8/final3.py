"""Poses and gestures: python final3.py <gala art folder> <out of conv6> <where to>. Everything that a pose doesn't use keeps the pixels of the standing picture
(lock.py of batch-5), so nobody shifts. Nothing is drawn."""
import sys; ART,SRC,TO=sys.argv[1:4]; ARGS=sys.argv[:]; import re,os,numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0,'FILES/art/converter/batch-5'); os.makedirs('/tmp/m5',exist_ok=True); import lock as L
rd=lambda p:np.array(Image.open(p).convert('RGBA')).astype(np.int16)
def on(p,w,h,sole,hx):
    """The new picture on the canvas of the old ones, wide enough, its feet and head in the same place."""
    ys,xs=np.nonzero(p[...,3]); top=ys.min(); r=xs[ys<top+18]; x0=(np.percentile(r,2)+np.percentile(r,98))/2; o=np.zeros((h,w,4),np.int16); Y=ys-ys.max()+sole; X=np.floor(xs-x0+hx+.5).astype(int); k=(Y>=0)&(Y<h)&(X>=0)&(X<w)
    if (~k).sum(): print('LOST',(~k).sum())
    o[Y[k],X[k]]=p[ys[k],xs[k]]; return o
def widen(a,w): g=(w-a.shape[1])//2; o=np.zeros((a.shape[0],w,4),np.int16); o[:,g:g+a.shape[1]]=a; return o
def head(a): ys,xs=np.nonzero(a[...,3]); r=xs[ys<ys.min()+18]; return (np.percentile(r,2)+np.percentile(r,98))/2
def pose(base,sheet,name,w=None,low=.57,flip=False,lockit=True,near=30):
    b=rd(f'{ART}/{base}.png'); w=w or b.shape[1]; b=widen(b,w); p=rd(f'{SRC}/{sheet}.png'); p=p[:,::-1] if flip else p
    q=on(p,w,b.shape[0],np.nonzero(b[...,3])[0].max(),head(b)); dx=dy=0
    if lockit:
        L.LOW=low; L.NEAR=near; dx,dy,keep,path=L.lock(b,q); q=np.where(keep[...,None],b,L.move(q,dx,dy))
    Image.fromarray(q.astype(np.uint8)).save(f'{TO}/{name}.png'); d=((b!=q).any(2)&((b[...,3]>0)|(q[...,3]>0))).sum()/(b[...,3]>0).sum(); print(f'{name:28s} {w}x{b.shape[0]} shift {dx},{dy} changes {100*d:.0f}%'); return b,q
if __name__=='__main__':
    R=[]
    R.append(pose('captain','C26-5','captain-startled',84)); R.append(pose('captain','C26-4','captain-hat-in-hand')); R.append(pose('captain','C26-3','captain-seize',84)); R.append(pose('captain','C26-1','captain-asks',84))
    R.append(pose('dealer','C30-4','dealer-glove')); R.append(pose('dealer','C30-2','dealer-loupe')); R.append(pose('dealer','C30-1','dealer-explain',84)); R.append(pose('dealer','C30-3','dealer-bow',84))
    R.append(pose('auctioneer','M6-2','auctioneer-raise'))
    R.append(pose('admirer','M7-4','admirer-startled')); R.append(pose('admirer','M7-5','admirer-cuff'))
    R.append(pose('guard','C28-6','guard-startled')); R.append(pose('guard','C28-5','guard-reach'))
    R.append(pose('curator','C32-1','curator-explains')); R.append(pose('curator','C32-2','curator-grip-new',84))
    S=Image.new('RGB',(8*90*2,((len(R)+3)//4)*160),(206,206,210))
    for i,(b,q) in enumerate(R):
        for j,a in enumerate((b,q)): a=Image.fromarray(a.astype(np.uint8)); S.paste(a,((i%4)*360//1*1+j*90,i//4*160),a) if False else S.paste(a,((i%4)*184+j*90,i//4*160),a)
    S=S.crop((0,0,4*184,S.height)); S.resize((S.width*2,S.height*2),0).save('/tmp/b6/look/final3.png')
