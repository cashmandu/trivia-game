"""The new pictures at the size and in the colours the person already has."""
import sys; sys.path.insert(0,'/tmp/art2')
import os; os.chdir('/tmp/art2')
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.color import rgb2lab
import px
G='/tmp/g5/scenarios/gala/art/'; O='/tmp/m5/out/'
def get(n,k,gaps=True):
    l,t,L,T=np.load(f'/tmp/m5/crop/{n}-{k}.npy'); rgb=np.asarray(Image.open(f'/tmp/m5/crop/{n}-{k}.png').convert('RGB')).astype(np.float32)/255
    a=np.asarray(Image.open(f'/tmp/m5/cut/{n}-{k}.png').convert('RGBA'))[...,3].astype(np.float32)/255; a=px.settle_alpha(a,'auto',rgb)
    if gaps: a=px.open_gaps(a,rgb)
    p,_=ndi.label(a>.5,np.ones((3,3))); s=np.bincount(p.ravel()); s[0]=0; return rgb,np.where((s[p]>400)|(a<=.5),a,0),(l-L,t-T)
def palette(names):
    c=[]
    for n in names: i=np.asarray(Image.open(G+n+'.png').convert('RGBA')); c.append(i[i[...,3]>0][:,:3])
    u,k=np.unique(np.concatenate(c),axis=0,return_counts=True); return rgb2lab(u[k>3][None]/255.)[0]
class Fixed:
    P=None
    def __init__(s,*a,**k): pass
    def fit(s,x): s.cluster_centers_=Fixed.P; return s
px.KMeans=Fixed
def head(a,o,tall):
    ys,xs=np.nonzero(a>.5); top=ys.min(); c=np.median(xs[ys<top+.05*tall]); m=(ys<top+.15*tall)&(np.abs(xs-c)<.1*tall); return c,(( xs[m].min()+o[0])/px.UNIT,(top+o[1])/px.UNIT,(xs[m].max()+1+o[0])/px.UNIT,(top+o[1]+.15*tall)/px.UNIT)
def convert(n,keys,pal,tall_px,canvas,bottom,like=None,name=None,gaps=True):
    """tall_px: how tall the standing person is in the game; bottom: the row of their soles."""
    Fixed.P=palette(pal); views={}; first=None
    for k in keys:
        rgb,a,o=get(n,k,gaps); ys,xs=np.nonzero(a>.5)
        if first is None: first=np.ptp(ys)+1
        fx,fy=px.feet(a,o); hx,box=head(a,o,first); hx+=o[0]; run=k in('run','run-a','look-back')
        views[k]=dict(rgb=rgb,alpha=a,origin=o,anchor=(hx if run else (fx+hx)/2,fy),head=box)
    art=px.make(views,first/tall_px,colours=28,skin=0,accents=0); w,h=canvas; out={}
    for k,i in art.items():
        i=np.asarray(i); H,W=i.shape[:2]; c=np.zeros((h,max(w,W+W%2),4),np.uint8); ys=np.flatnonzero(i[...,3].any(1)); y0=bottom-ys.max(); x0=(c.shape[1]-W)//2
        for y in range(H):
            if 0<=y+y0<h: c[y+y0,x0:x0+W]=i[y]
        X=np.flatnonzero(c[...,3].any(0)); 
        if c.shape[1]>w and X.min()>=(c.shape[1]-w)//2 and X.max()<(c.shape[1]+w)//2: d=(c.shape[1]-w)//2; c=c[:,d:d+w]
        out[k]=c; Y=np.flatnonzero(c[...,3].any(1)); print(n,k,c.shape,'x',np.flatnonzero(c[...,3].any(0))[[0,-1]],'y',Y[[0,-1]])
        Image.fromarray(c).save(O+f'{name}-{k}.png')
    return out
JOBS={'captain':('M2',['quarter','side','quarterBack','run'],['captain','captain-leave','captain-cross','captain-raise','captain-point'],154,(68,155),153),
 'buyer':('M3',['quarter','side','quarterBack','look-back'],['buyer-grip','buyer','buyer-leave','buyer-cross','buyer-raise'],156,(104,156),155),
 'dealer':('M4',['quarter','side','quarterBack','startled'],['dealer','dealer-leave','dealer-cross','dealer-raise','dealer-explain'],152,(70,152),151),
 'valet':('M5',['quarter','side','quarterBack','startled'],['valet','valet-leave','valet-cross','valet-palm','valet-look-back'],150,(76,151),149)}
if __name__=='__main__':
    rows=[]
    for who in sys.argv[1:] or JOBS:
        n,keys,pal,tall,canvas,bottom=JOBS[who]; o=convert(n,keys,pal,tall,canvas,bottom,name=who); front=np.asarray(Image.open(G+('buyer-grip' if who=='buyer' else who)+'.png').convert('RGBA')); back=np.asarray(Image.open(G+who+'-leave.png').convert('RGBA'))[:,:canvas[0]]
        rows.append([front,*o.values(),back])
    W=max(sum(f.shape[1] for f in r) for r in rows); s=Image.new('RGBA',(W,156*len(rows)),(120,130,120,255))
    for j,r in enumerate(rows):
        x=0
        for f in r: im=Image.fromarray(f); s.paste(im,(x,j*156),im); x+=f.shape[1]
    s.resize((s.width*2,s.height*2),0).convert('RGB').save('/tmp/m5/conv.png'); print(s.size)
