"""Carter's bare arms. The arm of the guest in the vermilion gown, seen from behind (G2, fifth figure), whose sleeveless
arm hangs straight and free: cut out, straightened, and given the skin of Carter's own forearm (C2). Nothing is drawn."""
import numpy as np;from PIL import Image;from scipy import ndimage as ndi
G2='PICTURES/G2-Vermilion-gown.png'
X0,Y0,X1,Y1=1088,170,1156,452
def cut():
    im=np.asarray(Image.open(G2).convert('RGB')).astype(int)[Y0:Y1,X0:X1]
    r,g,b=im[...,0],im[...,1],im[...,2]
    back=(im.max(2)-im.min(2)<16)&(im.min(2)>185)
    red=(r-g>95)&(g<115)
    a=~back&~red
    a=ndi.binary_opening(a,iterations=1);l,k=ndi.label(a);s=np.bincount(l.ravel());s[0]=0
    return im.astype(float),l==s.argmax()
SLIM=.86                    # her arm is a little slimmer than the guest's
DEEP,PLAY=.8,1.05          # how light the skin is, and how strong its lights and darks: the lamps of the game add light of their own
WRIST,PER=214,304.          # the row her wrist is in, and pixels in a metre
def edges(a):
    """Left and right edge of the arm in each row. Above the armpit the arm goes on as wide as below it."""
    rows=np.arange(a.shape[0]);l=np.full(len(rows),np.nan);r=l.copy()
    for y in rows:
        x=np.flatnonzero(a[y])
        if len(x):l[y],r[y]=x.min(),x.max()+1
    for y in range(20,104):r[y]=np.interp(y,[20,57,95,104],[43,41.5,46.5,47])
    good=(rows>36)&(rows<222)
    f=lambda e:ndi.gaussian_filter1d(np.interp(rows,rows[good],e[good]),2.5,mode='nearest')
    return f(l),f(r)
def tone(im,a,to):
    """The same painting in another skin: every colour channel keeps its lights and darks around a new middle."""
    m=ndi.binary_erosion(a,iterations=3);o=im*(np.array(to)/np.median(im[m],0));return DEEP*np.array(to)*(np.maximum(o,1)/np.array(to))**PLAY
def carter():
    """The middle of the skin of Carter's own forearm, where she tugs at her glove."""
    im=np.asarray(Image.open('/tmp/C2-Carter-five-hand-poses.png').convert('RGB')).astype(int)[625:725,285:400];r,g,b=im[...,0],im[...,1],im[...,2]
    m=(r-b>30)&(r>150);return np.median(im[m],0)
def limb(per,wide=.139,tall=262/460.,above=14/460.,ss=4):
    """Her left arm, hand end up, as float colours and coverage at `per` pixels a metre."""
    im,a=cut();im=tone(im,a,carter())
    soft=np.stack([ndi.gaussian_filter(im[...,k]*a,4)/np.maximum(ndi.gaussian_filter(a.astype(float),4),1e-3) for k in range(3)],-1)
    near=np.exp(-((np.arange(len(a))-137)/11.)**2)[:,None,None]*.7;im=im*(1-near)+soft*near   # the crease of the elbow, fainter: it looks like a graze when only half the arm is in sight
    l,r=edges(a);W,H=round(wide*per),round(tall*per)
    y,x=np.mgrid[0:H*ss,0:W*ss];s=(y+.5)/ss/per-above;row=WRIST-s*PER          # metres below the wrist
    L,R=[np.interp(row,np.arange(len(e)),e) for e in (l,r)]
    col=(L+R)/2-((x+.5)/ss-W/2)/per*PER/SLIM                                  # turned half round, so the hand is up
    inside=(col>L)&(col<R);c=np.clip(col,L+2.6,R-3)
    ink=np.stack([ndi.map_coordinates(im[...,k],[row,c-.5],order=1,mode='nearest') for k in range(3)],-1)
    box=lambda v:v.reshape(H,ss,W,ss,-1).mean((1,3))
    n=box(inside.astype(float));return box(ink*inside[...,None])/np.maximum(n,1e-6),n[...,0]
if __name__=='__main__':
    import sys
    o,c=limb(460);z=np.dstack([np.clip(o,0,255),(c>=.5)*255]).astype(np.uint8)          # python3 limb.py <game>/shared/art
    Image.fromarray(z).save(sys.argv[1]+'/carter-arm-left.png',optimize=True);Image.fromarray(z[:,::-1]).save(sys.argv[1]+'/carter-arm-right.png',optimize=True)
