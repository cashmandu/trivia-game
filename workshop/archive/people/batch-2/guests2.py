"""The eight guests (G1 to G8) and the gestures (A1, A2): one size and palette each, and which part every pixel belongs to."""
import sys,os,pickle
from lib import *
from skimage.color import rgb2lab
DENSITY=150/1.8
M=dict(G1=1.84,G2=1.78,G3=1.82,G4=1.76,G5=1.70,G6=1.76,G7=1.84,G8=1.64)
VIEWS=('front','quarter','side','quarter-back','back')
def big(m,n): 
    p,c=ndi.label(m); s=np.bincount(p.ravel()); s[0]=0; return s[p]>=n
def parts(g,k,rgb,a):
    lab=rgb2lab(rgb); L,A,B=[ndi.gaussian_filter(lab[...,i],.8) for i in range(3)]; on=a>.5
    ys,xs=np.nonzero(on); top,tall=ys.min(),np.ptp(ys)+1; y,x=np.indices(on.shape); t=(y-top)/tall
    wine=big(on&(B>22)&(L>55)&(A<12)&(A>-8)&(t>.02)&(t<.5),25) if g!='G8' else big(on&(B>18)&(L>62)&(A<4)&(t>.2)&(t<.4),40)
    glass=ndi.binary_dilation(wine,iterations=3 if g=='G4' and k in('front','quarter') else 9)
    warm=(A>5)&(B>6)&(B<A*3.2)
    p={}
    if g in('G1','G3','G5','G7'):
        skin=on&warm&(L>34)&~wine&((t<.17)|((t>.2)&(t<.66)))
        shoes=t>(.925 if k=='side' else .94)
        if g=='G1': cloth=on&~skin&(t>.13)&(L<34)&(B<-3.0)&~shoes; hair=on&(t<.125)&~skin&(L<48)&(B>-4)
        if g=='G3': cloth=on&(A<-5)&(t>.12)&(t<.62); hair=None
        if g=='G5': cloth=on&(A>7)&(B<3)&(t>.12)&(t<.62)&~skin; hair=None
        if g=='G7': cloth=on&~skin&(t>.12)&(L>(28 if k in('front','quarter','side') else 17))&(L<72)&(np.hypot(A,B)<7)&~shoes&~glass; hair=None
        cloth=ndi.binary_closing(big(cloth,60),iterations=2)&on&~skin
        if g in('G1','G7'):                                   # creases, pockets and seams belong to the cloth around them
            dark=on&~skin&~shoes&~glass&(t>.36)&(L<34)&(np.hypot(A,B)<22); cloth|=dark
            q,c=ndi.label(on&~cloth&~skin&~glass&(L<40)&(t>.15)); n=np.bincount(q.ravel()); n[0]=9999; cloth|=n[q]<260
        if g in('G3','G5'):
            legs=on&(t>.48)&~shoes&~skin&~cloth&(L<40)&(np.abs(A)<6); p['jacket']=cloth; p['trousers']=big(legs,400)
        else: hem=.548; p['jacket']=cloth&(t<hem); p['trousers']=cloth&(t>=hem)
        p['skin']=big(skin,40)
        if hair is not None:
            q,c=ndi.label(ndi.binary_opening(hair,iterations=2)); n=np.bincount(q.ravel()); n[0]=0     # the hair, not the eyes and brows
            h=ndi.binary_dilation(q==n.argmax(),iterations=3)&on&~skin&(t<.125); h=ndi.binary_closing(h,iterations=4)&on
            p['skin']&=~h; p['hair']=h
    else:
        if g=='G2': dress=on&(A>32)&(t>.1); skin=on&~dress&warm&(L>38)&(t<.62)&~wine; hair=on&(t<.13)&~skin&(L<48)&~dress
        if g=='G4': dress=on&(t>.12)&(L>22)&(np.hypot(A,B)<8)&(t<.965)&~glass; skin=on&~dress&warm&(L>38)&(t<.6)&~wine; hair=None
        if g=='G6': dress=on&(A<-7); skin=on&~dress&warm&(L>26)&(t<.6)&~wine; hair=None
        if g=='G8': dress=on&(t>.33)&(B>16)&(L>30)&~glass; gl=on&(L>62)&(B<20)&(t>.33)&(t<.62)&~glass; dress&=~gl; p['gloves']=big(gl,40); p['shawl']=ndi.binary_closing(big(on&(t>.14)&(t<.42)&(L<42)&~glass,300),iterations=6)&on&~gl&~glass&(L<62); skin=on&warm&(L>45)&(t<.4)&~p['shawl']&~wine&~dress; hair=None
        dress=ndi.binary_closing(big(dress,60),iterations=2)&on&~skin&~p.get('gloves',np.zeros_like(on))
        waist={'G2':.385,'G4':.535,'G6':.36,'G8':.0}[g]
        p['top']=dress&(t<waist); p['skirt']=dress&(t>=waist); p['skin']=big(skin,40)
        if hair is not None:
            q,c=ndi.label(ndi.binary_opening(hair,iterations=2)); n=np.bincount(q.ravel()); n[0]=0
            h=ndi.binary_dilation(q==n.argmax(),iterations=3)&on&~skin&(t<.13); h=ndi.binary_fill_holes(ndi.binary_closing(h,iterations=4)&on)
            p['skin']&=~h; p['hair']=h
    return p
def see_through(g,k,rgb,a):
    """The empty top of a glass held out in front of the backdrop: only its rim stays. Backdrop caught between locks of hair goes."""
    lab=rgb2lab(rgb); L,A,B=[ndi.gaussian_filter(lab[...,i],.8) for i in range(3)]; on=a>.5
    ys,xs=np.nonzero(on); top,tall=ys.min(),np.ptp(ys)+1; t=(np.indices(on.shape)[0]-top)/tall
    pale=on&(L>78)&(np.hypot(A,B)<6)
    wine=big(on&(B>22)&(L>55)&(A<12)&(A>-8)&(t<.5)&(t>.02),25)
    p,n=ndi.label(wine); 
    if n and not(g=='G4' and k in('front','quarter')):
        s=np.bincount(p.ravel()); s[0]=0; wine=p==s.argmax(); edge=ndi.binary_dilation(~on,iterations=5)
        wy,wx=np.nonzero(wine); near=ndi.binary_dilation(wine,iterations=30)&(np.indices(on.shape)[0]<wy.max()-3)
        q,m=ndi.label(pale&near)
        for i in range(1,m+1):
            S=q==i
            if S.sum()<120 or not (S&edge).any() or not (ndi.binary_dilation(S,iterations=4)&wine).any(): continue
            S=ndi.binary_fill_holes(ndi.binary_closing(S,iterations=2))&on&~wine
            ring=S&~ndi.binary_erosion(S|wine,iterations=4)
            a=np.where(S&~ring,0,a); rgb=np.where(ring[...,None],np.array([.70,.75,.77]),rgb)
    if g=='G6':       # dark curls: whatever is light and grey between them is backdrop
        bright=on&(L>50)&(np.hypot(A,B)<13)&(t<.27)&~ndi.binary_dilation(wine,iterations=34); a=np.where(ndi.binary_dilation(bright,iterations=3),0,a)
    if g=='G7': a=np.where(ndi.binary_dilation(pale&(t<.3)&~ndi.binary_dilation(wine,iterations=34),iterations=1),0,a)
    return rgb.astype(np.float32),a
def run(g):
    views={}; first=None
    for sheet,names in ((g,VIEWS),)+(((f'A{g[1]}',('rest','lift','sip','laugh','talk')),) if g in('G1','G2') else ()):
        r=1; 
        for k in names:
            rgb,a,o=get(sheet,k,gaps=False); 
            p=parts(g,k,rgb,a); rgb,a=see_through(g,k,rgb,a); ys,xs=np.nonzero(a>.5); tall=np.ptp(ys)+1; first=first or tall
            b=px.open_gaps(a.copy(),rgb); q,c=ndi.label((a>.5)&(b<.5)); mid=(xs.min()+xs.max())/2
            for i,s in enumerate(ndi.find_objects(q),1):
                h=((s[0].start+s[0].stop)/2-ys.min())/tall
                if .3<h<.43 and s[0].stop-s[0].start>14 and g not in('G4','G8') : a=np.where(ndi.binary_dilation(q==i,iterations=2),0,a)
            top=ys.min(); cx=np.median(xs[ys<top+.05*tall]); fx,fy=px.feet(a,o)
            m=(ys<top+.13*tall)&(np.abs(xs-cx)<.1*tall)
            ax=(fx+cx+o[0])/2 if k in('front','back') else cx+o[0]
            if g in('G2','G6','G8'): w=xs[(ys>top+.3*tall)&(ys<top+.45*tall)]; ax=cx+o[0]
            views[k]=dict(rgb=rgb,alpha=a,origin=o,anchor=(ax,fy),head=tuple(v/px.UNIT for v in(xs[m].min()+o[0],top+o[1],xs[m].max()+1+o[0],top+.13*tall+o[1])),parts=p)
    art=px.make(views,first/(M[g]*DENSITY),colours=34,skin=.35)
    out=f'/tmp/new26/out/{g}'; os.makedirs(out,exist_ok=True)
    pickle.dump({k:(np.asarray(i),views[k]['which'],list(views[k]['parts'])) for k,i in art.items()},open(f'{out}.pkl','wb'))
    w,h=i0=next(iter(art.values())).size; n=len(art); print(g,w,h)
    pal=np.array([[0,0,0],[255,60,60],[60,90,255],[255,200,60],[60,220,90],[220,90,240]],np.uint8)
    s=Image.new('RGBA',(w*n,h*2),(120,130,120,255))
    for j,(k,i) in enumerate(art.items()):
        s.paste(i,(j*w,0),i); which=views[k]['which']; m=np.dstack([pal[which],(np.asarray(i)[...,3])]); m=Image.fromarray(m.astype(np.uint8)); s.paste(m,(j*w,h),m)
    s.resize((s.width*2,s.height*2),0).save(f'/tmp/new26/g-{g}.png')
for g in sys.argv[1:]: run(g)
