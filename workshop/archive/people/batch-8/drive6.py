"""The Curator at the wheel, from C31: python drive6.py <gala art folder> <where to>. She drives on the left, so the picture is turned over: the ring goes
from the hand that is now her left one, and her gloves get the black they have in every other picture. Nothing is drawn."""
from conv6 import *
from walk6 import spread_colour,shrink,best_offset,pad,head_x
import sys; ART,TO=sys.argv[1:3]
rd=lambda n:np.array(Image.open(f'{ART}/{n}.png').convert('RGBA'))
CELL=9.35
def one(i):
    rgb,a,o=pad(get('C31',i),300); rgb=rgb.copy(); lab=rgb2lab(rgb); C=np.hypot(lab[...,1],lab[...,2]); h=np.degrees(np.arctan2(lab[...,2],lab[...,1])); y,x=np.indices(a.shape); top=np.nonzero(a>.5)[0].min(); hx=head_x(a,CELL)
    hands=(a>.3)&(y>top+30*CELL)&(y<top+48*CELL)&(x>hx+5*CELL)
    ring=hands&(lab[...,0]>55)&(lab[...,2]>18); ring=ndi.binary_dilation(ring,iterations=5)&hands; rgb=spread_colour(rgb,1-ring.astype(np.float32)); lab=rgb2lab(rgb); C=np.hypot(lab[...,1],lab[...,2]); h=np.degrees(np.arctan2(lab[...,2],lab[...,1]))
    glove=hands&(C>4)&(h>12)&~((lab[...,1]>17)&(h<40)&(lab[...,1]>lab[...,2]*1.1)); glove=ndi.binary_closing(ndi.binary_opening(glove,iterations=2),iterations=4)&hands; lab[glove,1:]*=.12; lab[glove,0]=lab[glove,0]*.95+2
    from skimage.color import lab2rgb
    rgb=np.where(glove[...,None],lab2rgb(lab).astype(np.float32),rgb); return rgb[:,::-1].copy(),a[:,::-1].copy()
if __name__=='__main__':
    pal=palette(ART,['curator','curator-talk','curator-surrender','curator-smile','curator-ring']); b=rd('curator'); ys,xs=np.nonzero(b[...,3]); T=ys.min(); r=xs[ys<T+18]; HX=(np.percentile(r,2)+np.percentile(r,98))/2; W=100; H=b.shape[0]; F=[]
    p=[one(1),one(2)]; ref=p[0]; hx=head_x(ref[1],CELL); top=np.nonzero(ref[1]>.5)[0].min(); best=None
    for k,(rgb,a) in enumerate(p):
        hx=head_x(a,CELL); top=np.nonzero(a>.5)[0].min(); ay=top+80*CELL
        off,lab=best_offset(rgb,a,hx,ay,50,80,CELL,part=.25); q=shrink(rgb,a,hx,ay,50,80,CELL,pal,off,lab); F.append(q); print(q.shape,off)
    # one body, two mouths: from the second only what is round the mouth
    A,B=F; best=(1e9,0,0)
    for dy in range(-3,4):
        for dx in range(-3,4):
            s=np.roll(B,(dy,dx),(0,1)); e=np.abs(s[:16].astype(int)-A[:16]).mean()
            if e<best[0]: best=(e,dy,dx)
    print(best); B=np.roll(B,best[1:],(0,1)); np.save('/tmp/b6/out/C31-drive.npy',np.stack([A,B]))
    out=np.zeros((2,H,W,4),np.uint8); dy=T-np.nonzero(A[...,3])[0].min(); g=abs(A[...,:3].astype(int)-B[...,:3]).max(-1)>0; yy,xx=np.indices(g.shape); hx0=head_x(A[...,3]/255.,1); g&=(yy>=12)&(yy<21)&(abs(xx-hx0)<8); M=A.copy(); M[g]=B[g]
    for k,q in enumerate((A,M)): ys,xs=np.nonzero(q[...,3]); out[k][ys+dy,xs-50+W//2+int(round(HX-34))]=q[ys,xs]
    Image.fromarray(out[0]).save(f'{TO}/curator-drive.png'); Image.fromarray(np.concatenate(list(out),1)).save(f'{TO}/curator-drive-talk.png'); print('mouth',int(g.sum())); A,B=out
    from gridlib import grid
    c=[A[:75],B[:75],b[:75]]; grid(c,'/tmp/b6/look/drive.png',6)
