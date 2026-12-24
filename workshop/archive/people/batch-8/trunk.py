"""The brass case of C21 and C22 in the place of the old tan bag, in every picture of the buyer and the captain: python trunk.py <gala art folder> <out>
The bag is found and the hand kept as in new-plot/buyer-turns/brass.py. Nothing is drawn."""
import sys; ART,OUT=sys.argv[1:3]
from walk6 import *
sys.path.insert(0,'FILES/new-plot/buyer-turns'); sys.argv=['x','/tmp/g11','/tmp/b6/out','x']; import brass, json, math
TRUNK={'front':('C21',2,[(417,489),(420,413),(436,406),(462,408),(500,412),(534,419),(537,426),(531,494),(514,503),(430,494)],(480,411),3.42),
       'end':('C22',1,[(257,428),(268,423),(300,424),(340,439),(341,543),(290,548),(257,519)],(300,431),3.75)}
pal=palette(ART,['brass-case','brass-case-end'],12); made={}
def trunk(side,lean,scale=1):
    key=(side,lean)
    if key in made: return made[key],(50,50)
    s,i,out,mid,cell=TRUNK[side]; rgb,a,o=pad(get(s,i)); body=poly(a.shape,o,out)*(a>.3); lab=rgb2lab(rgb)
    y,x=np.indices(a.shape); X,Y=x+o[0],y+o[1]; near=(np.abs(X-mid[0])<32)&(Y<mid[1]+8)&(Y>mid[1]-20)
    grip=near&(a>.5)&(rgb.max(-1)<.5)&(rgb[...,0]>rgb[...,2]*1.25); grip=ndi.binary_opening(grip,iterations=1)
    m=np.maximum(body,grip.astype(np.float32)); r=turned(spread_colour(rgb,m),m,o,mid,-lean,mid,a.shape,o); H=W_=50
    p=shrink(r[0],r[1],mid[0]-o[0],mid[1]-o[1]+50*cell,50,100,cell,PAL,(0,0)); made[key]=Image.fromarray(p[:100,:100]); return made[key],(50,50)
b=palette(ART,['buyer-grip'],3); brown=b[(b[:,1]>8)&(b[:,0]<45)]; PAL=np.concatenate([pal,brown,rgb2lab(np.array([[[80,48,38],[58,36,30]]])/255.)[0]])
brass.case=trunk
JOBS={'buyer-grip':'front','buyer-blink':'front','buyer-grip-talk':'front','buyer-quarter':'front','buyer-quarter-left':'front','buyer-side':'front','buyer-quarter-back':'front','buyer-smug':'front','buyer-tie':'front','buyer-raise':'front','buyer-swung':'front','buyer-leave-case':'end',
 'captain-grip':'front','captain-badge':'front','captain-radio':'front','captain-radio-talk':'front','captain-raise-case':'front'}
WIDE={'captain':68,'buyer':104}
def raised(one):
    """He holds it out in front of him, with the handle toward his hand."""
    global TAN; old=brass.TAN; brass.TAN=old|{(248,227,162)}|YELLOW; keep=brass.case; empty=Image.new('RGBA',(100,100)); brass.case=lambda *a:(empty,(50,50)); got=brass.swap(one,'front'); brass.case,brass.TAN=keep,old
    a=np.array(got[0]); src=np.array(one); q=a.astype(int); yy,xx=np.indices(q.shape[:2]); a[(xx>66)&(yy>30)&(yy<68)&(q[...,0]-q[...,2]>38)&(q[...,0]>90)&(q[...,1]<200)&(q[...,1]-q[...,2]>18)]=0; p=np.array(trunk('front',-57)[0]); at=(66,46)
    c=src.astype(int); y,x=np.indices(c.shape[:2]); hand=(c[...,3]>0)&(c[...,0]>c[...,1]*1.2)&(c[...,0]>c[...,2]*1.35)&(x>54)&(x<69)&(y>36)&(y<51)&(c[...,1]<175)
    for v,u in zip(*np.nonzero(p[...,3])):
        Y,X=v-50+at[1],u-50+at[0]
        if 0<=Y<a.shape[0] and 0<=X<a.shape[1] and not hand[Y,X]: a[Y,X]=p[v,u]
    a[hand]=src[hand]; return Image.fromarray(a),-57,at,0
_i=np.array(Image.open(f'{ART}/buyer-raise.png').convert('RGBA'))[30:66,56:96]; _c=_i[...,:3].astype(int); YELLOW={tuple(int(q) for q in v) for v,o in zip(_c.reshape(-1,3),_i[...,3].reshape(-1)) if o and v[0]>200 and v[1]-v[2]>45}; print('yellow',YELLOW)
def swap_all(names=JOBS):
    out={}
    for n in names:
        im=Image.open(f'{ART}/{n}.png').convert('RGBA'); w=WIDE[n.split('-')[0]]; k=im.width//w; g=84 if n.startswith('captain') else 124 if n=='buyer-swung' else w; new=Image.new('RGBA',(g*k,im.height)); told=[]
        for i in range(k):
            one=Image.new('RGBA',(g,im.height)); one.paste(im.crop((i*w,0,i*w+w,im.height)),((g-w)//2,0)); got=raised(one) if n=='buyer-raise' else brass.swap(one,JOBS[n],brass.LOW.get(n,99)); told.append('none' if not got else (got[1],round(got[2][0]),round(got[2][1]),got[3])); new.paste(got[0] if got else one,(i*g,0))
        out[n]=new; print(n,k,told)
    return out
if __name__=='__main__':
    import os; os.makedirs(OUT,exist_ok=True); r=swap_all()
    for n,i in r.items(): i.save(f'{OUT}/{n}.png')
    W=[]; 
    for n,i in r.items():
        k=i.width//(84 if n.startswith('captain') else 104); W+= [i.crop((0,0,i.width//k,i.height))]
    S=Image.new('RGB',(9*106,2*160),(206,206,210))
    for j,i in enumerate(W): S.paste(i,(j%9*106,j//9*160),i)
    S.resize((S.width*2,S.height*2),0).save('/tmp/b6/look/trunk.png')
