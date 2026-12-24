"""Mouths for the new poses, from each person's own talking pictures: python mouths6.py <gala art folder> <where final3 saved>"""
import sys; from gridlib import *; from scipy import ndimage as ndi; from skimage.color import rgb2lab
ART,TO=sys.argv[1:3]
def L(p,k=1): a=np.array(Image.open(p).convert('RGBA')); w=a.shape[1]//k; return [a[:,i*w:(i+1)*w].copy() for i in range(k)]
def save(n,fs): Image.fromarray(np.concatenate(fs,1)).save(f'{TO}/{n}.png')
def skinny(f): l=rgb2lab(f[...,:3]/255.); h=np.degrees(np.arctan2(l[...,2],l[...,1])); return (f[...,3]>0)&(np.hypot(l[...,1],l[...,2])>9)&(h>5)&(h<75)
# the auctioneer with his gavel up: his usual face, so that it stays the same man when the arm goes up
def headof(f,x0,x1,y0,y1): # everything above the collar
    m=np.zeros(f.shape[:2],bool); m[y0:y1,x0:x1]=f[y0:y1,x0:x1,3]>0; return m
new=L(f'{TO}/auctioneer-raise.png')[0]; base=L(f'{ART}/auctioneer.png')[0]; talk=L(f'{ART}/auctioneer-talk.png',3)
def bow(f): # middle and top of the bow tie: the dark blue between the white
    l=rgb2lab(f[...,:3]/255.); m=(f[...,3]>0)&(l[...,0]<30)&(np.hypot(l[...,1],l[...,2])<14); m[:30]=0; m[42:]=0; m[:,:30]=0; m[:,60:]=0; lab,n=ndi.label(m); return lab
print('new head',np.argwhere(skinny(new)[:34,34:58]).min(0),np.argwhere(skinny(new)[:34,34:58]).max(0),'base',np.argwhere(skinny(base)[:34,30:58]).min(0),np.argwhere(skinny(base)[:34,30:58]).max(0))
def put(face,to,dx,dy,x0,x1,y1):
    o=to.copy(); m=np.zeros(to.shape[:2],bool); m[:y1+dy,x0+dx-2:x1+dx+2]=1; keep=o.copy(); o[m]=0; src=np.zeros(face.shape[:2],bool); src[:y1,x0:x1]=face[:y1,x0:x1,3]>0; ys,xs=np.nonzero(src); o[ys+dy,xs+dx]=face[ys,xs]; return o
if __name__=='__main__':
    DX,DY=int(sys.argv[3]),int(sys.argv[4]); R=[put(f,new,DX,DY,34,52,33) for f in [base]+talk]
    grid([new[:60]]+[r[:60] for r in R],'/tmp/b6/look/m1.png',5)
    save('auctioneer-raise',R[:1]); save('auctioneer-raise-talk',R[1:])
    hat=L(f'{TO}/captain-hat-in-hand.png')[0]; T=L(f'{ART}/captain-talk.png',3); d=[(abs(t.astype(int)-T[0]).max(-1)>0) for t in T]
    for k in (1,2): p=np.argwhere(d[k]); print('captain mouth',k,len(p),p.min(0),p.max(0))
    dark=lambda f:(f[...,3]>0)&(rgb2lab(f[...,:3]/255.)[...,0]<33)
    def lip(f,y0,y1): # the middle of the moustache
        m=dark(f); m[:y0]=0; m[y1:]=0; m[:,:25]=0; m[:,44:]=0; l,n=ndi.label(m,np.ones((3,3))); z=np.bincount(l.ravel()); z[0]=0; p=np.argwhere(l==z.argmax()); return p.max(0)[0],p[:,1].mean(),z.max()
    print(lip(T[0],17,24),lip(hat,20,29))
    grid([t[:45,16:54] for t in T]+[hat[:45,16:54]],'/tmp/b6/look/m2.png',10)
    # the captain's mouth under his moustache: the same two colours as when he talks with his cap on
    inside,lip_=T[2][21,16+21].copy(),T[2][22,16+21].copy(); H=[hat.copy() for _ in range(3)]; H[1][27,32:35]=inside; H[2][27,32:35]=inside; H[2][28,32:35]=inside; H[2][29,32:35]=lip_
    save('captain-hat-in-hand-talk',H); grid([h[:45,16:54] for h in H],'/tmp/b6/look/m2.png',6)
