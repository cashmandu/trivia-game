"""python guestfix.py <repo>: scraps of the first colours in the guests' clothes.
All guests of one body have the same outline. A pixel that never changes from guest to guest, though it lies in their clothes and had the
colour of those clothes, was missed when they were dressed: it gets the colour next to it, in each guest's own clothes."""
import sys,os,re,numpy as np
sys.path.insert(0,'/tmp/m5')
from bodies import bodies
from PIL import Image
from scipy import ndimage as N
from skimage.color import rgb2lab
A=sys.argv[1]+'/scenarios/gala/art/'; show=[]; total=0
VIEWS=['','-quarter','-side','-quarter-back','-back','-quarter-laugh','-quarter-lift','-quarter-sip','-quarter-talk','-quarter-blink']
rd=lambda f:np.array(Image.open(f).convert('RGBA'))
def nearest_colour(a,bad,good,Lwant=None):
    """The closest good pixel's colour, among the nearest ones the one whose lightness fits best."""
    ys,xs=np.nonzero(good); L=rgb2lab(a[...,:3]/255.)[...,0]; out=[]
    for y,x in zip(*np.nonzero(bad)):
        d=(ys-y)**2+(xs-x)**2; k=np.argsort(d)[:6]; k=k[d[k]<=d[k[0]]+4]
        j=k[0] if Lwant is None else k[np.argmin(np.abs(L[ys[k],xs[k]]-Lwant))]; out.append((y,x,a[ys[j],xs[j]].copy()))
    for y,x,v in out: a[y,x]=v
for body in bodies(A):
    for v in VIEWS:
        who=[n for n in body if os.path.exists(A+n+v+'.png')]
        if len(who)<4: continue
        S=[rd(A+n+v+'.png') for n in who]
        if len({s.shape for s in S})>1: print('sizes',v,who[:3]); continue
        S=np.stack(S); on=(S[...,3]>127).all(0); L=rgb2lab(S[...,:3]/255.); sd=np.sqrt((L.std(0)**2).sum(-1)); H=on.shape[0]
        const=on&(sd<2.5); var=on&(sd>=6); m=np.median(L,0); chroma=np.hypot(m[...,1],m[...,2])
        # clothes change a lot from guest to guest; skin and hair change little, and only between a few colours
        rows=np.arange(H)[:,None]/H; cloth=var&(rows>.2)&(rows<.97); bad=np.zeros_like(on)
        l,c=N.label(const,np.ones((3,3)))
        for z in range(1,c+1):
            q=l==z; s=int(q.sum()); ring=N.binary_dilation(q)&~q; ys,xs=np.nonzero(q); y=ys.mean()/H
            if not .2<y<.97: continue
            touch=(cloth&ring).sum()/max(ring.sum(),1); red=(m[...,1][q]>28).mean(); dark=(m[...,0][q]<26).mean()
            if red>.6 and s<=12 and (cloth&ring).any(): bad|=q                                    # vermilion, from the gown
            elif dark>.8 and (s<=40 and touch>.45 or s<=14 and touch>.2) and .24<y<.5 and (chroma[q]<16).mean()>.8: bad|=q # the dark between an arm and the body
        # the same red at the edge of the gown, which had been taken for skin
        hue=np.degrees(np.arctan2(L[...,2],L[...,1])); warm=on&((hue>5)&(hue<88)&(np.hypot(L[...,1],L[...,2])>7)).all(0)
        skin=on&(~cloth&(m[...,1]>9)&(m[...,2]>6)|warm); l,c=N.label(N.binary_dilation(skin,iterations=2),np.ones((3,3)))
        for z in range(1,c+1):
            q=(l==z)&skin
            if q.sum()<=14 and .38<np.nonzero(q)[0].min()/H and np.nonzero(q)[0].max()/H<.965 and (cloth&~q&N.binary_dilation(q)).any(): bad|=q
        Y,X=np.indices(on.shape); g1='guest-man-2' in body; dk=const&(m[...,0]<26)&(chroma<16)
        if g1 and v.startswith('-quarter') and 'back' not in v: bad|=dk&(Y<.5*H)&((Y>=32)|(X>=35)&(Y>=28))   # a black lapel under the bow tie, only from this side
        if g1 and v=='':
            l,c=N.label(const&(m[...,0]<42)&(m[...,0]>25)&(chroma<8)&(Y<.32*H)&(Y>.18*H),np.ones((3,3)))
            for z in range(1,c+1):
                q=l==z; ring=N.binary_dilation(q)&~q
                if 4<=q.sum()<=20 and (cloth&ring).sum()>.5*ring.sum(): bad|=q
        # single red pixels along the edge of the gown
        bad|=const&(m[...,1]>24)&(m[...,2]>15)&(Y>.4*H)&N.binary_dilation(cloth)&~N.binary_dilation(on&~cloth&~const&(m[...,1]>7)&(m[...,2]>4),iterations=2)
        # single light dots left at the gaps between arm and body
        ml=np.where(cloth,m[...,0],np.nan)
        for y,x in np.argwhere(cloth&(Y>.25*H)&(Y<.93*H)):
            w=ml[max(y-1,0):y+2,max(x-1,0):x+2]; w=np.sort(w[~np.isnan(w)])[::-1]
            if len(w)>=4 and ml[y,x]==w[0] and w[0]-w[2]>14 and w[0]-np.median(w)>17: bad[y,x]=1
        # skin that kept the first person's tone
        hue=np.degrees(np.arctan2(L[...,2],L[...,1])); allskin=on&~bad&(sd>=2.5)&((hue>15)&(hue<85)&(np.hypot(L[...,1],L[...,2])>9)).all(0)
        near=N.binary_dilation(allskin,iterations=3); tone=const&(m[...,1]>7)&(m[...,2]>4)&(m[...,2]<32)&(m[...,0]>35)&near&~bad
        if allskin.sum()<20: tone[:]=False
        shoe=np.zeros_like(on)
        if 'guest-woman-22' in body:                                                              # her second shoe had the colour of the trousers
            if v.startswith('-quarter') and 'back' not in v: shoe=on&(sd>=6)&(Y>=140)&(X>=29)&~((Y==140)&(X==31))
            if v=='-side': shoe=on&(sd>=6)&(Y>=139)&(X>=31)
            if v=='-quarter-back': shoe=on&(sd>=6)&(Y>=141)&(X>=35)
        arm=g1 and v in('-quarter-lift','-quarter-sip')
        slit='guest-man-24' in body and v in('','-quarter','-side'); hair=np.zeros_like(on); crumb=np.zeros_like(on)
        if 'guest-man-24' in body:                                                                  # his ponytail had been dyed with the jacket
            for y0,y1,x0,x1 in {'-quarter-back':[(18,22,13,20),(22,31,13,17),(27,29,12,13)],'-side':[(19,28,10,12),(29,32,9,10)],'-back':[(19,24,20,27),(24,28,20,24)],'-quarter':[(18,20,14,15)]}.get(v,[]): hair[y0:y1,x0:x1]=1
            hair&=on&(sd>=6)
            if v=='-side': crumb[35,9]=1
        if not (bad|tone|shoe).any() and not {'guest-man-40','guest-woman-4','guest-woman-7'}&set(body) and not arm and not slit and not hair.any(): continue
        cnt=[int(k.sum()) for k in(bad,tone,shoe)]; total+=sum(cnt)*len(who); print(who[0][:11],len(who),v or 'front','clothes %d skin %d shoe %d'%tuple(cnt))
        if tone.any():                                                                             # the guest whose own skin these pixels fit
            pal=[np.unique(L[k][allskin],axis=0) for k in range(len(who))]; T=m[tone]
            fit=[np.mean([np.sqrt(((p-t)**2).sum(1)).min() for t in T]) for p in pal]; ref=int(np.argmin(fit)); print('    skin fits',who[ref],round(fit[ref],1))
        if g1 and v=='-back': bad[67:72,13:16]|=on[67:72,13:16]&~warm[67:72,13:16]
        if 'guest-woman-2' in body:                                                                # bits of the first, green gown at her waist
            l,c=N.label(const&(m[...,0]<45)&(m[...,1]<-3)&(Y>45)&(Y<56),np.ones((3,3))); bad|=l>0
        fur=np.zeros_like(on); glove=fur.copy(); rim=fur.copy(); sleeve=fur.copy()
        if 'guest-woman-4' in body:
            glove=const&(m[...,0]>58)&(chroma<24)&(chroma>4)&(Y>44)&(Y<90); l,c=N.label(on&~cloth,np.ones((3,3)))   # fringes of the first, brown fur
            for z in range(1,c+1):
                q=l==z; ys=np.nonzero(q)[0]
                if q.sum()<=5 and (cloth&N.binary_dilation(q)).any() and 16<=ys.min() and ys.max()<=66: bad|=q
            out=N.binary_dilation(np.pad(~on,3,constant_values=True),iterations=3)[3:-3,3:-3]
            sleeve=cloth&~bad&N.binary_dilation(glove&~bad,np.ones((3,3)),iterations=2)&out&(Y>=50)&(Y<90)
        if 'guest-woman-7' in body and v in('-side','-quarter-back'): rim=cloth&((Y>=36)&(Y<=41)&(X>=37)|(Y>=56)&(Y<=58)&(X>=42)&(v=='-quarter-back'))     # the rim of her glass
        G=cloth&~bad; olds=S.copy(); wantL=m[...,0]
        for k,(a,name) in enumerate(zip(S,who)):
            red=bad&(m[...,1]>20); rest=bad&~red
            if red.any(): nearest_colour(a,red,G)
            if rest.any(): nearest_colour(a,rest,G,Lwant=0)                                        # the dark ones: the deepest shade beside them
            if tone.any():
                ys,xs=np.nonzero(allskin); LR=L[ref][allskin]
                for y,x in np.argwhere(tone):
                    d=((LR-m[y,x])**2).sum(1); near_=d<=d.min()+1; c,n=np.unique(olds[k][ys[near_],xs[near_]],axis=0,return_counts=True); a[y,x]=c[n.argmax()]
            if shoe.any():
                g=[(0x65,0x5d,0x57),(0x8d,0x8a,0x88),(0xa1,0x9f,0x9f),(0xb4,0xb3,0xb4),(0xc9,0xc9,0xca)]; r=wantL[shoe]; lo,hi=r.min(),r.max()
                for y,x in np.argwhere(shoe): a[y,x,:3]=g[int(round((wantL[y,x]-lo)/max(hi-lo,1)*4))]
            if g1 and v=='-back':                                                                  # the hollow of the hand had the colour of the jacket
                R=np.zeros_like(on); R[78:88,8:16]=1; h=R&warm; q=R&cloth&~warm&(Y>=80)&(X>=10)&(X<=14)
                ys,xs=np.nonzero(h); o=np.argsort(L[k][...,0][h]); pick=a[ys[o[len(o)//4]],xs[o[len(o)//4]],:3].copy(); a[q,:3]=pick
            if rim.any(): a[rim,:3]=(0xc9,0xc9,0xca)
            if sleeve.any():                                                                       # the shade under her white gloves
                g=[(0xb3,0x9c,0x84),(0xcb,0xbb,0xa4)]; md=np.median(wantL[sleeve])
                for y,x in np.argwhere(sleeve): a[y,x,:3]=g[int(wantL[y,x]>md)]
            if slit:                                                                               # on a light jacket: the dark between arm and body, the shirt aside
                lk=L[k]; j=cloth&~bad&(Y>.25*H)&(Y<.45*H)&(lk[...,1]<9); jl=lk[...,0]
                if np.median(jl[j])>45:
                    q=on&(jl<32)&(np.hypot(lk[...,1],lk[...,2])<9)&(Y>=30)&(Y<.4*H)&(X>4); l,c=N.label(q); sizes=[(l==z).sum() for z in range(1,c+1)]; big=1+int(np.argmax(sizes))
                    keep=[z for z in range(1,c+1) if v=='-side' and np.nonzero(l==z)[1].mean()>28 and np.ptp(np.nonzero(l==z)[0])>8]
                    d=(a[j&(jl<=np.percentile(jl[j],8))][:,:3].mean(0)*.85).round().astype(np.uint8)
                    for z in range(1,c+1):
                        if (z not in keep) if v=='-side' else (z!=big and sizes[z-1]>=5): a[l==z,:3]=d
                a[crumb]=0
            if hair.any():
                g=[(0x1b,0x1a,0x19),(0x26,0x24,0x21),(0x34,0x2f,0x2a),(0x46,0x41,0x3d)]; r=wantL[hair]; lo,hi=r.min(),r.max()
                for y,x in np.argwhere(hair): a[y,x,:3]=g[int(round((wantL[y,x]-lo)/max(hi-lo,1)*3))]
            if 'guest-man-40' in body and v in('','-quarter','-side'):                             # black under his forearm, on a coloured jacket
                lk=L[k]; j=cloth&~bad&(Y>.25*H)&(Y<.5*H); q=on&(lk[...,0]<17)&(np.hypot(lk[...,1],lk[...,2])<9)&(Y>=55)&(Y<72)&(X<36)
                if np.median(lk[...,0][j])>15: a[q,:3]=(a[j&(lk[...,0]<=np.percentile(lk[...,0][j],6))][:,:3].mean(0)*.8).round().astype(np.uint8)
            if arm:                                                                                # the deep shade under the raised arm, black on every jacket
                j=cloth&~bad&(Y>.25*H)&(Y<.45*H); jl=L[k][...,0]; 
                if np.median(jl[j])>24:
                    q=on&(jl<15)&(np.hypot(L[k][...,1],L[k][...,2])<9)&(Y>=36)&(Y<.45*H)&(X>8)
                    d=a[j&(jl<=np.percentile(jl[j],6))][:,:3].mean(0)*.78; a[q,:3]=d.round().astype(np.uint8)
            if '--write' in sys.argv: Image.fromarray(a).save(A+name+v+'.png')
            if name in('guest-man-35','guest-man-24','guest-man-29','guest-woman-42','guest-woman-22','guest-man-36','guest-man-44') and v in('','-quarter','-side','-back','-quarter-back','-quarter-sip','-quarter-lift'): show+=[olds[k],a]
print(total)
h=160; W=[np.pad(np.where(x[...,3:]>0,x[...,:3],(92,100,112)).astype(np.uint8),((h-x.shape[0],0),(0,3),(0,0))) for x in show]
if W:
    R=[];r=[];w=0
    for i in range(0,len(W),2):
        p=np.concatenate(W[i:i+2],1)
        if w+p.shape[1]>620: R.append(r); r=[]; w=0
        r.append(p); w+=p.shape[1]
    R.append(r); R=[np.concatenate(r,1) for r in R]; M=max(r.shape[1] for r in R); im=np.concatenate([np.pad(r,((0,0),(0,M-r.shape[1]),(0,0))) for r in R]); Image.fromarray(im).resize((im.shape[1]*3,im.shape[0]*3),0).save('/tmp/m5/guestfix.png'); print(im.shape)
