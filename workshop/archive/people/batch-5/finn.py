"""The Finnish delegation walks away: M1, each of the three in the place they stand in from the front, sixteen pictures."""
import sys; sys.argv=['x']; sys.path[:0]=['/tmp/w','/tmp/m5']
from conv import *
import conv
def pieces():
    rgb,a,o=get('M1','group',False); p,n=ndi.label(a>.5,np.ones((3,3))); sz=np.bincount(p.ravel()); big=[i for i in np.argsort(-sz) if i and sz[i]>5000][:3]
    big.sort(key=lambda i:np.nonzero(p==i)[1].mean()); Fixed.P=palette(['delegation-finland']); v={}; tall=None
    for nme,i in zip(('w1','man','w2'),big):
        m=ndi.binary_dilation(p==i,iterations=2); al=np.where(m,a,0); ys,xs=np.nonzero(al>.5); c=np.median(xs[ys<ys.min()+30]); print(nme,ys.min(),ys.max(),xs.min(),xs.max())
        if nme=='man': tall=np.ptp(ys)+1
        v[nme]=dict(rgb=rgb,alpha=ndi.binary_fill_holes(al>.5)*1.0 if 0 else al,origin=o,anchor=(c+o[0],ys.max()+1+o[1]))
    return px.make(v,tall/154,colours=40,skin=0,accents=0)
r={k:np.asarray(i) for k,i in pieces().items()}
for k,i in r.items(): ys,xs=np.nonzero(i[...,3]); print(k,i.shape,xs.min(),xs.max(),ys.min(),ys.max()); Image.fromarray(i).save(f'/tmp/m5/out/finn-{k}.png')
f=np.asarray(Image.open(G+'delegation-finland-walk.png').convert('RGBA'))[:,:122]
s=Image.new('RGBA',(122+sum(i.shape[1] for i in r.values()),156),(120,130,120,255)); x=0
for q in (f,*r.values()): i=Image.fromarray(q); s.paste(i,(x,0),i); x+=i.width
s.resize((s.width*4,s.height*4),0).convert('RGB').save('/tmp/m5/z.png'); print(s.size)
import away as W
from away import dress,legs_between,only,paste,flip,close,strip
H,Wd=155,146; X0=12
def gaps(p,who):   # backdrop between an arm and the side of the body: lighter than anything there
    p=p.copy(); l=rgb2lab(p[...,:3]/255.); y,x=np.indices(p.shape[:2]); on=(p[...,3]>0)&(l[...,0]>50)
    spot={'w1':(x>=36)&(x<=43)&(y>50)&(y<74),'w2':((x>=40)&(x<=45)&(y>50)&(y<76))|((x<=15)&(x>=11)&(y>52)&(y<66)),'man':x<0}[who]; m=on&spot; print('gap',who,m.sum()); p[m]=0; return p
def place(p,cx,who): 
    p=gaps(p,who)

    o=np.zeros((H,Wd,4),np.uint8); ys,xs=np.nonzero(p[...,3]); o[ys+155-p.shape[0],xs-30+cx]=p[ys,xs]; return o
C=dict(w1=X0+14,man=X0+57,w2=X0+102)
w1,man,w2=(place(r[k],C[k],k) for k in('w1','man','w2')); y,x=np.indices((H,Wd)); c=C['man']
leg=(man[...,3]>0)&(y>=85)&(abs(x-c+.5)<16)&~((y<118)&((x<c-15)|(x>c+14)))
S_=only(man,leg); rest=only(man,~leg); mid=2*c-1; half=only(S_,x>=c); stand=close(paste(flip(half,mid),half),85,103,14); fs=[]
def frame(i,who='abc'):
    o=np.zeros((H,Wd,4),np.uint8); ph=i/16
    one,dx,up=legs_between(stand,stand[...,3]>0,85,c,143,7,ph,S_,mid); paste(o,one); paste(o,rest,dx,-up)
    paste(o,dress(w1,w1[...,3]>0,82,ph+.3)); paste(o,dress(w2,w2[...,3]>0,80,ph-.17)); return o
fs=[frame(i) for i in range(16)]; Image.fromarray(strip(fs)).save(O+'delegation-finland-leaving.png'); Image.fromarray(strip([rest*0+paste(rest.copy(),stand)])).save(O+'finn-stand.png')
s=Image.new('RGBA',(146*8,310),(120,130,120,255))
for k,q in enumerate(fs): i=Image.fromarray(q); s.paste(i,(k%8*146,k//8*155),i)
s.resize((s.width*2-0,620),0).convert('RGB').save('/tmp/m5/z3.png')
# turning round: one after the other, from walking toward us to walking off
f0=np.asarray(Image.open(G+'delegation-finland-walk.png').convert('RGBA'))[:,:122]; F=np.zeros((H,Wd,4),np.uint8); F[:,X0:X0+122]=f0
xx=x-X0; on=F[...,3]>0; who=np.where(xx>=80,2,np.where(xx>=np.where(y<92,35,37),1,0)); case=(y>85)&(y<120)
turned=[]
for n_ in (1,2,3):
    o=np.zeros((H,Wd,4),np.uint8); g=fs[4]
    ph=4/16; one,dx,up=legs_between(stand,stand[...,3]>0,85,c,143,7,ph,S_,mid)
    if n_>=2: paste(o,one); paste(o,rest,dx,-up)
    else: paste(o,only(F,on&(who==1)))
    paste(o,dress(w1,w1[...,3]>0,82,ph+.3))
    paste(o,dress(w2,w2[...,3]>0,80,ph-.17) if n_==3 else only(F,on&(who==2))); turned.append(o)
Image.fromarray(strip(turned)).save(O+'delegation-finland-turning.png')
s=Image.new('RGBA',(146*5,155),(120,130,120,255))
for k,q in enumerate([F]+turned+[fs[5]]): i=Image.fromarray(q); s.paste(i,(k*146,0),i)
s.resize((s.width*2,310),0).convert('RGB').save('/tmp/m5/z.png')
