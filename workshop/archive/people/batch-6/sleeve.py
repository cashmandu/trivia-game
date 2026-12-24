"""Carter's sleeves, to go with the black polo neck in Granite's portrait. The sleeve of the woman of the Finnish
delegation, seen from behind (M1, first figure), whose arm hangs straight and free in close-fitting black:
cut out and straightened. Nothing is drawn. python3 sleeve.py <game>/shared/art"""
import sys
import numpy as np;from PIL import Image;from scipy import ndimage as ndi
M1='PICTURES/M1-Finnish-delegation-walking-away.png'
X0,Y0,X1,Y1=230,180,300,420
WRIST,PER=230,344.          # the row her wrist is in, and pixels in a metre
SLIM=1.02
TUCKED=.84                  # the sleeve goes into the cuff of the glove
TINT=(1.0,1.0,1.06)         # the polo neck is a cold black
SHEEN=.85
LIGHT,PLAY=1.15,.82          # knitted cloth shines less than velvet
ARMPIT,WIDE=130,27          # above this row the arm lies against the dress, and goes on this many pixels wide
def cut():
    im=np.asarray(Image.open(M1).convert('RGB')).astype(float)[Y0:Y1,X0:X1]
    dark=(im.min(2)<185)&(im[...,2]-im[...,0]<22)        # neither the background nor the sash
    l=np.full(len(im),np.nan);r=l.copy()
    for y in range(len(im)):
        x=np.flatnonzero(dark[y])
        if not len(x):continue
        gaps=np.flatnonzero(np.diff(x)>1);l[y]=x[0];r[y]=x[gaps[0]]+1 if len(gaps) else x[-1]+1
    rows=np.arange(len(im));f=lambda y:l[y]+np.interp(y,[ARMPIT-45,ARMPIT],[WIDE,r[ARMPIT]-l[ARMPIT]]);r=np.where(rows<ARMPIT,f(rows),r)
    good=(rows>52)&(rows<228)
    f=lambda e:ndi.gaussian_filter1d(np.interp(rows,rows[good],e[good]),2.5,mode='nearest')
    return im,f(l),f(r)
def limb(per,wide=.139,tall=262/460.,above=14/460.,ss=4):
    im,l,r=cut();mid=np.median(im[60:220,20:40].reshape(-1,3),0)
    soft=np.stack([ndi.gaussian_filter(im[...,k],(9,5)) for k in range(3)],-1)       # the seam of the shoulder and the folds of the armpit, fainter
    far=1/(1+np.exp((np.arange(len(im))-118)/5.))[:,None,None];im=im*(1-far)+soft*far
    inside=(np.arange(im.shape[1])>l[:,None]+4)&(np.arange(im.shape[1])<r[:,None]-4)
    row=(im.mean(2)*inside).sum(1)/inside.sum(1);row=np.where(far[:,0,0]>.02,np.median(row[130:224])/row,1);im=im*ndi.gaussian_filter1d(row,3)[:,None,None]
    # velvet shines along its edges and knitted cloth does not: take out what is the same all along the arm, keep the folds
    u=(np.arange(im.shape[1])+.5-l[:,None])/(r-l)[:,None];v=im.mean(2);at=np.linspace(.06,.94,23)
    along=np.array([np.interp(at,u[y],v[y]) for y in range(100,224)]).mean(0);im=im*((along.mean()/np.interp(u,at,along))**SHEEN)[...,None]
    im=LIGHT*mid*(np.maximum(im,1)/mid)**PLAY*np.array(TINT)
    W,H=round(wide*per),round(tall*per)
    y,x=np.mgrid[0:H*ss,0:W*ss];s=(y+.5)/ss/per-above;row=WRIST-s*PER
    L,R=[np.interp(row,np.arange(len(e)),e) for e in (l,r)]
    slim=SLIM*np.interp(s,[.09,.14],[TUCKED,1])
    col=(L+R)/2-((x+.5)/ss-W/2)/per*PER/slim
    inside=(col>L)&(col<R);c=np.clip(col,L+4,R-4);row=np.clip(row,52,226)
    ink=np.stack([ndi.map_coordinates(im[...,k],[row,c-.5],order=1,mode='nearest') for k in range(3)],-1)
    box=lambda v:v.reshape(H,ss,W,ss,-1).mean((1,3))
    n=box(inside.astype(float));return box(ink*inside[...,None])/np.maximum(n,1e-6),n[...,0]
if __name__=='__main__':
    o,c=limb(460);z=np.dstack([np.clip(o,0,255),(c>=.5)*255]).astype(np.uint8)
    Image.fromarray(z).save(sys.argv[1]+'/carter-arm-left.png',optimize=True);Image.fromarray(z[:,::-1]).save(sys.argv[1]+'/carter-arm-right.png',optimize=True)
