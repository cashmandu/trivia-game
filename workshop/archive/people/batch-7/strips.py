"""python3 strips.py <game>/shared/art [folder for the two hands of Lot 13]
Writes carter-<left|right>-<grip|hold>.png from Cashus's pictures C15 to C18 into the game. The open hands have to be there already."""
import sys
import numpy as np
from PIL import Image
from save import save
import conv
from conv import placed,flip,W,H,WY,GOLD
from scipy import ndimage as ndi
def clean(a):
    """No skin at the edge of the cuff, no loose specks, no holes the size of a pixel."""
    c=a.astype(int);on=c[...,3]>0;l,n=ndi.label(on);s=ndi.sum(on,l,range(1,n+1));on&=l==1+int(np.argmax(s))
    warm=on&(c[...,0]-c[...,2]>14)
    y=np.arange(H)[:,None]*np.ones((1,W));gold=(np.abs(y-103)<11)&warm&(c[...,0]>60)
    bad=warm&~gold;glove=on&~warm;at=ndi.distance_transform_edt(~glove,return_indices=True)[1]
    a=a.copy();a[bad,:3]=a[at[0][bad],at[1][bad],:3]
    # threads that hang under the cuff
    low=on.copy();wide=ndi.binary_opening(on[WY+15:],np.ones((2,4)));on[WY+15:]&=ndi.binary_dilation(wide,iterations=1)
    a[~on]=0;return a
def wrist(hand,arm,at=WY):
    """The fingers and palm of one picture on the wrist and cuff of another."""
    a=hand.copy();a[at:]=arm[at:];return a
SEAM=100
conv.SIZE.update({n:.92 for n in('R-relaxed','R-spread','R-curl','R-closed','R-letgo','L-half','L-fist')})
def same(hand,open_,seam=None):
    """The bracelet and the cuff of the open hand on another one, so that only the hand itself changes from picture to picture."""
    a=hand.copy();c=open_.astype(int);gold=(c[...,3]>0)&(c[...,0]-c[...,2]>14);x=np.nonzero(gold.any(0))[0]
    if len(x):
        top=np.full(W,0);top[x]=gold.argmax(0)[x];top[:x[0]]=top[x[0]];top[x[-1]:]=top[x[-1]]
    else:top=np.full(W,seam)
    low=np.arange(H)[:,None]>=top;h=a.astype(int);own=(h[...,3]>0)&(h[...,0]-h[...,2]>14)&~low
    glove=(a[...,3]>0)&~own&~low;at=ndi.distance_transform_edt(~glove,return_indices=True)[1]
    a[own]=a[at[0][own],at[1][own]];a[low]=open_[np.broadcast_to(low,open_.shape[:2])];return a
def closed(a,most=60):
    """Small gaps inside a closed hand, through which the room would show as a speck, take the colours beside them."""
    from scipy import ndimage as nd
    a=a.copy();off=a[...,3]==0;lab,n=nd.label(off);near=nd.distance_transform_edt(off,return_distances=False,return_indices=True)
    for k in range(1,n+1):
        m=lab==k
        if m.sum()<=most and not(m[0].any() or m[-1].any() or m[:,0].any() or m[:,-1].any()):a[m]=a[near[0][m],near[1][m]]
    return a
def bare_of(hand):
    """The same without the bracelet, which she wears on the right only: the glove beside it takes its place."""
    a=hand.copy();c=a.astype(int);gold=(c[...,3]>0)&(c[...,0]-c[...,2]>10)&(np.abs(np.arange(H)[:,None]-GOLD)<11);gold=ndi.binary_dilation(gold)&(c[...,3]>0)
    out=a.copy()
    for x in np.nonzero(gold.any(0))[0]:
        y=np.nonzero(gold[:,x])[0];n=y[-1]-y[0]+1
        for k,i in enumerate(range(y[0],y[-1]+1)): # half from above, half from below
            j=y[0]-1-k if k<n/2 else y[-1]+n-k
            if 0<=j<H and a[j,x,3]:out[i,x,:3]=a[j,x,:3]
            else:out[i,x]=0
    return out
def strips(art):
    P={n:clean(placed(n,{'R-letgo':'R-curl'}.get(n))) for n in('R-reach','R-relaxed','R-spread','R-curl','R-closed','R-letgo','R-push','R-flat','L-open','L-hook2','L-take','L-half','L-fist')}
    out={}
    out['right-grip']=[P['R-reach'],P['R-spread'],P['R-relaxed'],P['R-curl'],P['R-curl'],P['R-closed']]
    bare=P['R-letgo']
    out['left-grip']=[P['L-open'],flip(wrist(P['R-spread'],bare)),flip(wrist(P['R-relaxed'],bare)),flip(bare),flip(bare),flip(wrist(P['R-closed'],bare))]
    was=lambda n:np.asarray(Image.open(f'{art}/carter-{n}.png').convert('RGBA'))[:,:W]
    out['right-grip']=[same(a,was('right-open')) for a in out['right-grip']]
    out['left-grip']=[same(a,was('left-open'),SEAM) for a in out['left-grip']]
    h,f=[flip(P[n]) for n in('L-half','L-fist')]
    out['left-hold']=[bare_of(flip(a)) for a in (h,h,f,f,f,f)]
    out['right-hold']=[h,h,f,f,f,f] # what she holds stays in a closed hand until just before she lets go
    return{k:[closed(a) for a in v] for k,v in out.items()}
def lot13():
    """Single pictures: the right hand with something thin between finger and thumb, and the left with something on its palm."""
    return{n:closed(clean(placed(k)))for n,k in(('carter-right-lipstick','R-pinch'),('carter-left-compact','L-cup'))}
if __name__=='__main__':
    for n,fr in strips(sys.argv[1]).items():print(n,save(np.concatenate(fr,1),f'{sys.argv[1]}/carter-{n}.png'),'colours')
    for n,a in(lot13().items() if len(sys.argv)>2 else()):print(n,save(a,f'{sys.argv[2]}/{n}.png'),'colours')
