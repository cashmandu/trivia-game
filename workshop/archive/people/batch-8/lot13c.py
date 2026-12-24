"""The buyer running with empty hands: C21 without the case. What was behind it is carried on from beside it, dark trousers only. python lot13c.py <gala art> <art-src> <out>"""
from lot13 import *
from scipy import ndimage as ndi
keep=brass.case; empty=Image.new('RGBA',(100,100))
def bare(name):
    im=Image.open(f'{ART}/{name}.png').convert('RGBA'); w=im.width//2; o=[]
    for i in range(2):
        one=im.crop((i*w,0,i*w+w,im.height)); brass.case=lambda *a:(empty,(50,50)); g=np.array(swap(one,'front')[0]); brass.case=keep; a=np.array(one); y,x=np.indices(a.shape[:2])
        new=(a!=g).any(2); c=g[...,:3].astype(int); dark=c.max(-1)<75; g[new&~dark]=0
        k=np.array([[hue(tuple(v))[2]>62 and hue(tuple(v))[1]>14 or (v.max()<110 and v[0]-v[2]>22) for v in r] for r in g[70:125,:,:3].astype(int)]); m=np.zeros(new.shape,bool); m[70:125]=k; box=ndi.binary_dilation(new,iterations=3); m&=box&(g[...,3]>0); 
        # the back of his thigh, from under the jacket to the knee that shows
        (x0,y0),(x1,y1)=[((41,89),(29,115)),((42,91),(33,114))][i]; edge=x0+(y-y0)*(x1-x0)/(y1-y0); xs_=x if name.endswith('cross') else w-1-x; g[new&dark&(xs_<edge)&(y>=y0-3)&(y<=y1)]=0
        l,n=ndi.label(g[...,3]>0,np.ones((3,3))); z=np.bincount(l.ravel()); z[0]=0; g[(l!=z.argmax())]=0
        # what is left of the handle in his fist takes the colour of the fingers
        skin=(g[...,3]>0)&(g[...,0]>g[...,1]*1.2)&(g[...,0]>g[...,2]*1.3)&(g[...,0]>125); m&=(g[...,0]>g[...,2]+18)
        if m.any() and skin.any(): _,(iy,ix)=ndi.distance_transform_edt(~skin,return_indices=True); d=np.hypot(iy-y,ix-x); t=m&(d<4); g[t]=g[iy[t],ix[t]]; g[m&~t]=0; on=(g[...,3]>0); near=ndi.convolve(on.astype(int),np.ones((3,3),int),mode='constant'); g[t&(near<6)]=0
        o.append(Image.fromarray(g))
    s=Image.new('RGBA',(w*2,im.height)); [s.paste(q,(i*w,0)) for i,q in enumerate(o)]; return s
a,b=bare('buyer-cross'),bare('buyer-cross-left'); a.save(f'{OUT}/buyer-run.png'); b.save(f'{OUT}/buyer-run-left.png')
s=Image.new('RGB',(a.width*2,156),(206,206,210)); s.paste(a,(0,0),a); s.paste(b,(a.width,0),b); s.resize((s.width*3,s.height*3),0).save('/tmp/b6/look/nocase.png'); print(a.size)
