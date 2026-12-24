"""C19 to C32 and M6 to M9 at the size and in the colours each person already has.
python conv6.py <gala art folder> <out> [sheets]"""
import sys,os
sys.path.insert(0,'/tmp/art2'); HERE=os.getcwd(); os.chdir('/tmp/art2')
import warnings; warnings.filterwarnings('ignore')
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.color import rgb2lab
import px
os.chdir(HERE)
W='/tmp/b6'
def get(n,i,gaps=True):
    L,T,q,t=np.load(f'{W}/crop/{n}-{i}.npy'); rgb=np.asarray(Image.open(f'{W}/crop/{n}-{i}.png').convert('RGB')).astype(np.float32)/255
    a=np.asarray(Image.open(f'{W}/cut/{n}-{i}.png').convert('RGBA'))[...,3].astype(np.float32)/255; a=px.settle_alpha(a,'auto',rgb)
    if gaps: a=px.open_gaps(a,rgb)
    p,_=ndi.label(a>.5,np.ones((3,3))); s=np.bincount(p.ravel()); s[0]=0
    return rgb,np.where((s[p]>400)|(a<=.5),a,0),(L-q,T-t)
def palette(art,names,least=3):
    c=[]
    for n in names: i=np.asarray(Image.open(f'{art}/{n}.png').convert('RGBA')); c.append(i[i[...,3]>0][:,:3])
    u,k=np.unique(np.concatenate(c),axis=0,return_counts=True); return rgb2lab(u[k>least][None]/255.)[0]
class Fixed:
    P=None
    def __init__(s,*a,**k): pass
    def fit(s,x): s.cluster_centers_=Fixed.P; return s
px.KMeans=Fixed
def head_of(a,o,cell):
    ys,xs=np.nonzero(a>.5); top=ys.min(); tall=150*cell; c=np.median(xs[ys<top+.05*tall]); m=(ys<top+.15*tall)&(np.abs(xs-c)<.1*tall)
    return c+o[0],((xs[m].min()+o[0])/px.UNIT,(top+o[1])/px.UNIT,(xs[m].max()+1+o[0])/px.UNIT,(top+o[1]+.15*tall)/px.UNIT)
def pixels(rgb,a,o,cell,pal,anchor=None,head=True,search=True,calm=1.2):
    """One picture, with its anchor column and the lowest pixel. Returns the pixels and the column the anchor fell on."""
    Fixed.P=pal; hx,box=head_of(a,o,cell); fx,fy=px.feet(a,o)
    v=dict(x=dict(rgb=rgb,alpha=a,origin=o,anchor=(hx if anchor is None else anchor,fy),head=box if head else None))
    i=np.asarray(px.make(v,cell,colours=len(pal),skin=0,accents=0,search=search,calm=calm)['x']); return i
SHEETS={ # sheet: (who, cell, pictures the colours come from)
 'C19':('concierge',4.42,['concierge','concierge-cross','concierge-reach','concierge-talk']),
 'C20':('concierge',4.38,['concierge','concierge-cross','concierge-reach']),
 'C21':('buyer',3.42,None),'C22':('buyer',3.75,None),'C23':('buyer',3.34,None),
 'C24':('captain',3.79,['captain','captain-leave','captain-cross','captain-raise','captain-point']),
 'C25':('captain',3.42,['captain','captain-leave','captain-cross','captain-raise','captain-point']),
 'C26':('captain',3.36,['captain','captain-leave','captain-cross','captain-raise','captain-point']),
 'C27':('valet',4.21,['valet','valet-leave','valet-cross','valet-palm','valet-look-back']),
 'C28':('guard',4.34,['guard','guard-palm','guard-reach','guard-walk']),
 'C29':('dealer',4.10,['dealer','dealer-leave','dealer-cross','dealer-raise','dealer-explain']),
 'C30':('dealer',4.13,['dealer','dealer-leave','dealer-cross','dealer-raise','dealer-explain']),
 'C31':('curator',3.7,['curator','curator-talk','curator-surrender','curator-smile','curator-grip']),
 'C32':('curator',3.73,['curator','curator-talk','curator-surrender','curator-smile','curator-grip']),
 'M6':('auctioneer',3.77,['auctioneer','auctioneer-raise','auctioneer-leave','auctioneer-throw','auctioneer-laugh']),
 'M7':('admirer',4.22,['admirer','admirer-leave','admirer-scoff','admirer-cross','admirer-bow']),
 'M8':('guest-man-1',4.24,['guest-man-1','guest-man-1-quarter']),
 'M9':('guest-woman-1',4.31,['guest-woman-1','guest-woman-1-quarter','guest-woman-1-side']),
}
def pal_of(art,sheet):
    who,_,names=SHEETS[sheet]
    if names: return palette(art,names)
    p=palette(art,['buyer','buyer-leave','buyer-smug','buyer-grip','buyer-cross'])
    c=palette(art,['brass-case','brass-case-end'],25); return np.concatenate([p,c])
N=dict(C19=6,C20=4,C21=4,C22=4,C23=5,C24=4,C25=5,C26=5,C27=4,C28=6,C29=4,C30=4,C31=2,C32=3,M6=6,M7=5,M8=4,M9=5)
if __name__=='__main__':
    art,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True)
    for s in sys.argv[3:] or SHEETS:
        who,cell,_=SHEETS[s]; pal=pal_of(art,s)
        for i in range(1,N[s]+1):
            if not os.path.exists(f'{W}/cut/{s}-{i}.png'): continue
            rgb,a,o=get(s,i); im=pixels(rgb,a,o,cell,pal); Image.fromarray(im).save(f'{out}/{s}-{i}.png'); print(s,i,im.shape,len(pal))
