"""New gestures for the baron and the baroness, from M8 and M9: python guests6.py <gala art folder> <where to>
The person on the sheet is the one whose body they have. Every part of the picture (skin, hair, jacket, gown, shirt) gets that part's colours of theirs,
dark for dark and light for light, and then lock.py keeps all pixels of their resting picture but the arm and the head."""
from conv6 import *
import sys; ART,TO=sys.argv[1:3]
_v=sys.argv[:]; sys.argv=["x",ART,"/tmp/b6/out",TO]; import final3 as F; sys.argv=_v
from final3 import on,head,L
rd=F.rd
def match(src,sm,dst,dm):
    """Colours of dst's part, in the order of lightness, for the pixels of src's part."""
    la=rgb2lab(src[...,:3]/255.)[...,0]; lb=rgb2lab(dst[...,:3]/255.)[...,0]; a=np.argsort(np.argsort(la[sm]+np.linspace(0,1e-3,sm.sum()))); v=dst[dm][np.argsort(lb[dm])]; u,inv,n=np.unique(v,axis=0,return_inverse=True,return_counts=True); v=v[n[inv.ravel()]>=10] if (n[inv.ravel()]>=10).sum()>60 else v; out=src.copy(); out[sm]=v[(a*(len(v)-1)/max(1,sm.sum()-1)).round().astype(int)]; return out
def sheet(s,i,k,cell,cols=40):
    rgb,a,o=get(s,i); lab=rgb2lab(rgb[a>.5][::7][None])[0]; from sklearn.cluster import KMeans as K
    import sklearn.cluster as sc; pal=sc.KMeans(cols,n_init=2,random_state=0).fit(lab).cluster_centers_; return pixels(rgb,a,o,cell,pal).astype(np.int16)
def big(m,near=None):
    l,n=ndi.label(m,np.ones((3,3))); z=np.bincount(l.ravel()); z[0]=0; return l==z.argmax()
def parts(a,sex,hair,neck):
    """1 skin, 2 hair, 4 jacket or gown, 0 everything else, which keeps its own colours."""
    f=a[...,:3]/255.; lab=rgb2lab(f); s=a[...,3]>0; l,A,B=lab[...,0],lab[...,1],lab[...,2]; C=np.hypot(A,B); h=np.degrees(np.arctan2(B,A))%360; y,x=np.indices(l.shape); y=y-np.nonzero(s)[0].min(); hx=head(a); out=np.zeros(l.shape,int)
    H=s&(y<neck)&(abs(x-hx)<13); hr=H&((l>62)&(C<14) if hair=='white' else (l<29)); hr=big(hr); hr|=H&(y<3)
    if hair!='white': hr|=ndi.binary_fill_holes(ndi.binary_closing(np.pad(hr,4),iterations=3)[4:-4,4:-4])&H&(l<46)&(y<13)
    else: hr|=H&(y<9)&(l>45)&(C<16)
    warm=(h>18)&(h<88)&(C>8); H&=~((y>16)&(l<32)&~warm)
    if sex=='man':
        skin=s&~hr&(H|warm&(l>14)); jac=s&(y>=neck-3)&(y<83)&(l<50)&~warm&~((abs(x-hx-2)<5)&(y<neck+7)&(l<20)&(C<9)); out[jac]=4; hem=86 if hair=='white' else 83; out[s&(y>=hem)&~warm&((y<141)&(C>7)|(y<136))]=5
        glass=(h>66)&(l>40)&(y>neck+10)&(C>14); skin&=~glass
    else:
        gown=s&(y>=neck)&((C>46)|(y>62)&~(warm&(C<43)&(x>hx+9)&(y<92))) if hair!='dark2' else s&(y>=neck)&((C>33)|(y>62)&~(warm&(C<33)&(x>hx+9)&(y<92))); skin=s&~hr&~gown&(H|warm&(l>12)&(C<47)); glass=(h>66)&(l>45)&(y>neck+4); skin&=~glass; out[gown]=4
    out[skin]=1; out[hr]=2; return out
def seat(p,base): # on the canvas of the picture they rest in
    b=rd(f'{ART}/{base}.png'); return b
JOBS=[('guest-man-42-quarter','M8',3,'guest-man-42-quarter-watch','man','white',24),('guest-man-42-quarter','M8',4,'guest-man-42-quarter-aside','man','white',24),
      ('guest-woman-23-quarter','M9',3,'guest-woman-23-quarter-hair','woman','dark2',24),('guest-woman-23-quarter','M9',4,'guest-woman-23-quarter-aside','woman','dark2',24)]
if __name__=='__main__':
    im=[]
    for base,s,i,name,sex,hair,neck in JOBS:
        b=rd(f'{ART}/{base}.png'); p=sheet(s,i,0,4.24*156.5/153 if s=='M8' else 4.31*147.5/148); pp=parts(p,sex,'dark',neck); bp=parts(b,sex,hair,neck); q=p.copy()
        for k in (1,2,4,5):
            q=match(q,pp==k,b,bp==k) if False else np.where((pp==k)[...,None],match(p,pp==k,b,bp==k),q)
        w=max(b.shape[1],74); B=F.widen(b,w); Q=on(q,w,b.shape[0],np.nonzero(b[...,3])[0].max(),head(B)); L.LOW=.53 if sex=='man' else .6; L.NEAR=26; dx,dy,keep,path=L.lock(B,Q); R=np.where(keep[...,None],B,L.move(Q,dx,dy)); R[R[...,3]==0]=0
        Image.fromarray(R.astype(np.uint8)).save(f'{TO}/{name}.png'); print(name,R.shape,dx,dy,[int((pp==k).sum()) for k in (1,2,4)],[int((bp==k).sum()) for k in (1,2,4)])
        vis=np.zeros(p.shape,np.uint8); vis[...,3]=p[...,3]; vis[pp==1,:3]=(230,170,120); vis[pp==2,:3]=(120,80,200); vis[pp==4,:3]=(40,140,140); im+=[B.astype(np.uint8),vis,q.astype(np.uint8),R.astype(np.uint8)]
    from gridlib import grid
    ims=[Image.fromarray(i) for i in im]; S=Image.new('RGB',(8*78,2*160),(206,206,210))
    for j,i in enumerate(ims): S.paste(i,(j%8*78,j//8*160),i)
    S.resize((S.width*3,S.height*3),0).save('/tmp/b6/look/g4.png')
