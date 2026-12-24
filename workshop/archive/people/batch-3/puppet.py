"""New movement frames from the pictures we have: cut a person into pieces at their joints, turn the pieces, shrink the result on the same grid and in the same colours.

Same(rgb, alpha, art): finds how a source picture was turned into the game's picture, so that a changed source gives the same pixels wherever nothing changed."""
from srcs import *
from skimage.color import rgb2lab,lab2rgb
from skimage.draw import polygon as poly
from skimage.restoration import inpaint_biharmonic
ART='/tmp/base/scenarios/gala/art/'
def art(name,k=0,of=1):
    i=Image.open(ART+name+'.png').convert('RGBA'); w=i.width//of; return np.asarray(i.crop((k*w,0,(k+1)*w,i.height)))
def palette_of(*names):
    p=np.concatenate([ (lambda a:a[a[...,3]>0][:,:3])(np.asarray(Image.open(ART+n+'.png').convert('RGBA'))) for n in names]); u,c=np.unique(p,axis=0,return_counts=True); return u
class Same:
    def __init__(s,rgb,alpha,target,palette,cell,contrast=1.12,lift=10,calm=1.2):
        s.t=target; s.h,s.w=target.shape[:2]; s.cell=cell; s.pal=palette; s.plab=rgb2lab(palette[None]/255.)[0]; s.contrast,s.lift,s.calm=contrast,lift,calm; s.pad=200
        ys,xs=np.nonzero(alpha>.5); ty,tx=np.nonzero(target[...,3]>0)
        x0=(xs.min()+xs.max()+1)/2-((tx.min()+tx.max()+1)/2)*cell; y0=ys.max()+1-(ty.max()+1)*cell; best=None
        P=s.pad; r=np.pad(rgb,((P,P),(P,P),(0,0)),mode='edge'); a=np.pad(alpha,P); solid=(a>.5).astype(np.float32); lab=rgb2lab(px.clean_edges(r,a)).astype(np.float32)*solid[...,None]
        ims=[Image.fromarray(lab[...,i]) for i in range(3)]+[Image.fromarray(solid)]; tl=rgb2lab(target[...,:3]/255.); ton=target[...,3]>0
        L=(tl[...,0]-50)/contrast+50
        def score(x,y):
            b=(x+P,y+P,x+P+s.w*cell,y+P+s.h*cell); v=[np.asarray(i.resize((s.w,s.h),Image.BOX,box=b)) for i in ims]; cov=v[3]; on=(cov>.5)&ton
            return np.abs(v[0]/np.maximum(cov,.01)-L)[on].mean()+np.abs(v[1]/np.maximum(cov,.01)-tl[...,1])[on].mean()+30*((cov>.5)!=ton).mean()
        for step,span in ((cell/3,1.7),(cell/12,.4)):
            c=best[1:] if best else (x0,y0)
            for dy in np.arange(-span*cell,span*cell+.01,step):
                for dx in np.arange(-span*cell,span*cell+.01,step):
                    e=score(c[0]+dx,c[1]+dy)
                    if best is None or e<best[0]: best=(e,c[0]+dx,c[1]+dy)
        s.at=best[1:]; s.err=best[0]
    def small(s,rgb,alpha):
        P=s.pad; r=np.pad(rgb,((P,P),(P,P),(0,0)),mode='edge'); a=np.pad(alpha,P); lab=rgb2lab(px.clean_edges(r,a)).astype(np.float32); solid=(a>.5).astype(np.float32)
        b=(s.at[0]+P,s.at[1]+P); box=(b[0],b[1],b[0]+s.w*s.cell,b[1]+s.h*s.cell)
        if box[0]<0 or box[1]<0 or box[2]>a.shape[1] or box[3]>a.shape[0]: raise ValueError('pad')
        small,cov=px.shrink_crisply(lab,solid,box,(s.w,s.h),s.cell,1.0)
        l=50+(small[...,0]-50)*s.contrast; small[...,0]=np.clip(l+s.lift*(1-np.clip(l,0,100)/100)**2,0,100); return small,cov
    def make(s,rgb,alpha,least=12):
        small,cov=s.small(rgb,alpha); solid=px.fill_pinholes(px.tidy_outline(cov>=.5,least),small,9)
        ch=px.settle(small,solid,s.plab,np.full(solid.shape,s.calm,np.float32),np.zeros(solid.shape,bool),0,len(s.pal))
        out=np.zeros((s.h,s.w,4),np.uint8); out[solid,:3]=s.pal[ch[solid]]; out[solid,3]=255; return out
def mask(shape,pts):
    m=np.zeros(shape,bool); r,c=poly([p[1] for p in pts],[p[0] for p in pts],shape); m[r,c]=1; return m
def fill(rgb,known,want):
    """Cloth that was hidden: the nearest cloth we can see, softened a little."""
    f,(r,c)=ndi.distance_transform_edt(~known,return_indices=True); out=rgb[r,c]; soft=np.stack([ndi.gaussian_filter(out[...,i],4) for i in range(3)],-1); near=np.clip(f/10,0,1)[...,None]
    return np.where((want&~known)[...,None],out*(1-near)+soft*near,rgb)
def turn(rgb,a,about,degrees,to=None,shade=1.,squash=1.):
    """A piece turned about a joint and moved so that the joint lands on `to`. Positive degrees swing its lower end forward (right)."""
    t=np.radians(degrees); to=to or about; c,s=np.cos(t),np.sin(t)
    H,W=a.shape; M=np.array([[c,-s],[s,c]])          # out(x,y) -> in
    y,x=np.indices((H,W),dtype=np.float32); X,Y=x-to[0],(y-to[1])/squash
    sx=c*X-s*Y+about[0]; sy=s*X+c*Y+about[1]
    f=lambda v:ndi.map_coordinates(v,[sy,sx],order=1,mode='constant',cval=0)
    aa=f(a); pre=np.stack([f(rgb[...,i]*a) for i in range(3)],-1); return np.clip(pre/np.maximum(aa,1e-3)[...,None],0,1)*shade,aa
def over(base,top):
    (r,a),(R,A)=base,top; o=A+a*(1-A); return (R*A[...,None]+r*(a*(1-A))[...,None])/np.maximum(o,1e-4)[...,None],o
def move(p,degrees):   # where a point below a joint goes
    t=np.radians(degrees); return lambda q:(p[0]+np.cos(t)*(q[0]-p[0])+np.sin(t)*(q[1]-p[1]),p[1]-np.sin(t)*(q[0]-p[0])+np.cos(t)*(q[1]-p[1]))

import json
def same(key,rgb,a,target,pal,**how):
    """Same, with the best of a few cell sizes, remembered in fits.json."""
    f='/tmp/new26/fits.json'; got=json.load(open(f)) if os.path.exists(f) else {}
    if key in got:
        c,x,y=got[key]; s=Same.__new__(Same); s.t=target; s.h,s.w=target.shape[:2]; s.cell=c; s.pal=pal; s.plab=rgb2lab(pal[None]/255.)[0]; s.contrast,s.lift,s.calm=how.get('contrast',1.12),how.get('lift',10),how.get('calm',1.2); s.pad=200; s.at=(x,y); s.err=0; return s
    ty=np.nonzero((target[...,3]>0).any(1))[0]; ys=np.nonzero((a>.5).any(1))[0]; c0=(np.ptp(ys)+1)/(np.ptp(ty)+1)
    b=min((Same(rgb,a,target,pal,c0*k,**how) for k in (.985,.99,.995,1,1.005,1.01,1.015)),key=lambda s:s.err)
    got=json.load(open(f)) if os.path.exists(f) else {}; got[key]=[float(b.cell),float(b.at[0]),float(b.at[1])]; json.dump(got,open(f,'w')); return b
def close(m,t):
    on=(m[...,3]>0)|(t[...,3]>0); d=np.abs(m.astype(int)-t).max(-1)[on]; return 'equal %.2f close %.2f'%((d==0).mean(),(d<20).mean())
