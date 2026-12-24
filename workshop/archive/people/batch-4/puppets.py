"""In-between pictures, made on the finished pictures: every part of someone is moved whole, from one pose to the next.
No new colours and nothing drawn; what an arm uncovers comes from the other picture of the same person."""
import sys; sys.path.insert(0,'/tmp/w')
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from joints import J
ART='/tmp/base/scenarios/gala/art/'; WIDTH={n:Image.open('/tmp/base/scenarios/gala/art/'+n+'.png').width for n in('admirer','dealer','captain','auctioneer','valet','curator','guard','buyer','concierge')}
CASE={'buyer-raise':(12,(58,28,95,66)),'buyer-swung':(15,(0,36,37,72))}
CLEAN={'auctioneer':'auctioneer-laugh','buyer':'buyer','dealer':'dealer','captain':'captain','valet':'valet','guard':'guard','admirer':'admirer','curator':'curator','concierge':'concierge'}
GLASS={'gm':[(38,43,43,64)],'gm-laugh':[(38,43,43,64)],'gm-talk':[(38,43,43,64)],'gm-lift':[(37,17,42,27),(41,28,46,38)],'gm-sip':[(39,14,45,24),(46,25,52,31)],
 'gw':[(35,36,40,57)],'gw-laugh':[(35,36,40,57)],'gw-talk':[(35,36,40,57)],'gw-lift':[(36,17,42,27),(41,33,46,38)],'gw-sip':[(37,15,43,24),(44,27,50,32)]}
PROP={'captain-grip':[('L',(0,89,23,122))],'buyer-grip':[('L',(24,88,57,116))],'buyer-smug':[('L',(20,86,42,116))],'buyer-tie':[('L',(17,87,42,117))],'curator-grip':[('L',(7,50,14,98)),('R',(50,50,60,104))]}
def load(name,k=0,of=None):
    i=Image.open(ART+name+'.png').convert('RGBA')
    if of is None: of=max(1,i.width//WIDTH[name.split('-')[0]]) if name.split('-')[0] in WIDTH else 1
    w=i.width//of; return np.asarray(i.crop((k*w,0,(k+1)*w,i.height))).copy()
def runs(row):
    e=np.flatnonzero(np.diff(np.r_[0,row.astype(int),0])); return list(zip(e[::2],e[1::2]))
def P_near(f,P): return P[1]-6<f[1]<P[1]+12
def legs_of(p,P,clear=0):
    """Middle of each leg, from the rows below the hem."""
    on=p[...,3]>0; h=on.shape[0]; low=np.flatnonzero(on.any(1)).max(); got=[]
    def pair(y):
        r=[q for q in runs(on[y]) if q[1]-q[0]>3 and abs((q[0]+q[1])/2-P[0])<34]
        if len(r)>=2:
            r=sorted(sorted(r,key=lambda q:q[0]-q[1])[:2]); return [(a+b-1)/2 for a,b in r]
        a,b=r[0] if r else (P[0]-14,P[0]+14); return [a+(b-a)*.27,a+(b-a)*.73]
    ank=low-10; ys=[P[1]+3,round((P[1]+ank)/2),ank]; xs=[pair(int(max(y,clear))) for y in ys]; toe=pair(low-3)
    return tuple(tuple((xs[i][s],ys[i]) for i in range(3))+((toe[s],low),) for s in (0,1))
def seg(q,a,b):
    """How far each point is from a bone, and how far along it."""
    a,b=np.array(a,float),np.array(b,float); d=b-a; n=max(d@d,1e-6); t=((q[...,0]-a[0])*d[0]+(q[...,1]-a[1])*d[1])/n; u=np.clip(t,0,1)
    return np.hypot(q[...,0]-a[0]-u*d[0],q[...,1]-a[1]-u*d[1]),t
WIDE={'upper':6.6,'fore':5.6,'hand':6.2}
class Pic:
    def __init__(s,key,pic=None,wide={}):
        name,_,k=key.partition('#'); s.key=key; s.j=dict(J[key if key in J else name]); s.p=pic if pic is not None else load(name,int(k or 0))
        s.on=s.p[...,3]>0; h,w=s.on.shape; y,x=np.indices((h,w)); q=np.stack([x,y],-1).astype(float); s.q=q; s.w=w; s.h=h
        if s.j['legs'] is None: s.j['legs']=legs_of(s.p,s.j['P'],max([f[1]+4 for f in (s.j['L'][3],s.j['R'][3]) if P_near(f,s.j['P'])],default=0))
        best=np.full((h,w),1.0); part=np.full((h,w),-1); W={**WIDE,**wide}
        for i,(side) in enumerate('LR'):
            S,E,Wr,F=s.j[side]
            for k,(a,b,r) in enumerate(((S,E,W['upper']),(E,Wr,W['fore']),(Wr,F,W['hand']))):
                d,t=seg(q,a,b); far=np.hypot(*np.subtract(F,Wr)); r=max(r,W.get('prop',{}).get((name,side),r)) if k==2 else r
                d=np.where(d<r,d/r*(1,.8,.6)[k],9); m=d<best; best[m]=d[m]; part[m]=10+i*3+k
        N,C,P=s.j['N'],s.j['C'],s.j['P']; dh,th=seg(q,N,C); head=(y<=N[1]+(0))&(dh<13)&(th>-.02)
        handy=(part>=10)&(best<.95); ishand=(part==12)|(part==15)
        part=np.where(head&~(handy&ishand)&s.on,1,part)
        l0,r0=s.j['L'][0],s.j['R'][0]; near=np.full((h,w),1e9); which=np.zeros((h,w),int)
        for i,side in enumerate('LR'):
            for k in range(3): d,_=seg(q,s.j[side][k],s.j[side][k+1]); m=d<near; near[m]=d[m]; which[m]=10+i*3+k
        far=(part<0)&s.on&(near<16)&((x<np.minimum(l0[0],P[0]-12)-3)|(x>np.maximum(r0[0],P[0]+12)+3))&(y<P[1]+4); far|=(part<0)&s.on&(near<16)&(y<min(l0[1],r0[1])-9)&(np.abs(x-N[0])>12); part=np.where(far,which,part)
        rest=part<0; low=y>P[1]; part=np.where(rest&~low,0,part)
        (lh,lk,la,lt),(rh,rk,ra,rt)=s.j['legs']; mid=lambda yy:np.interp(yy,[lh[1],lk[1],la[1],lt[1]],[(lh[0]+rh[0])/2,(lk[0]+rk[0])/2,(la[0]+ra[0])/2,(lt[0]+rt[0])/2])
        for i,(H,K,A_,T) in enumerate(s.j['legs']):
            mine=rest&low&((x<mid(y)) if i==0 else (x>=mid(y)))
            for k,(a,b) in enumerate(((H,K),(K,A_),(A_,T))): part=np.where(mine&((k==0)|(y>a[1])),20+i*3+k,part)
        s.part=np.where(s.on,part,-1)
        code=(s.p[...,0].astype(int)<<16)|(s.p[...,1].astype(int)<<8)|s.p[...,2]      # cloth beside a hand isn't hand
        for own,(at) in (((s.part>=20)&(y>P[1]+22),'legs'),((s.part==0)&(y>N[1]+12),'body')):
            v,c=np.unique(code[own],return_counts=True); cloth=np.isin(code,v[c>.006*max(own.sum(),1)]) if len(v) else np.zeros((h,w),bool)
            m=cloth&((s.part==12)|(s.part==15)); m&=(y>P[1]) if at=='legs' else (y<=P[1])
            hull=(x>l0[0]+1)&(x<r0[0]-1)
            s.part[m]=np.where(x<mid(y),20,23)[m] if at=='legs' else np.where(hull,0,s.part-1)[m]
        if name in CASE:
            a_,(k_,box)=s.p.astype(int),CASE[name]; m=s.on&(a_[...,1]-a_[...,2]>26)&(x>=box[0])&(x<=box[2])&(y>=box[1])&(y<=box[3]); m=ndi.binary_closing(m,iterations=2)&s.on; s.part[m]=k_
        if name.startswith('gw'):      # bare arms: what has the colour of the gown isn't arm
            v,c=np.unique(code[(s.part==0)&(y>N[1]+12)],return_counts=True); m=np.isin(code,v[c>.004*c.sum()])&(s.part>=10)&(s.part<20); s.part[m]=0
        for x0,y0,x1,y1 in GLASS.get(name,[]): box=s.on&(x>=x0)&(x<=x1)&(y>=y0)&(y<=y1); s.part[box]=12
        for side,(x0,y0,x1,y1) in PROP.get(name,[]):
            box=s.on&(x>=x0)&(x<=x1)&(y>=y0)&(y<=y1); s.part[box]=30 if side=='L' else 31
        s.heal()
    def heal(s):
        """A leg behind a hand: its edge runs straight on, in the cloth beside it."""
        s.p=s.p.copy(); top=int(s.j['P'][1])+1; legs=(s.part>=20)&(s.part<30); hand=(s.part>=10)&(s.part<20); s.legs=s.p.copy(); s.extra=np.full(s.part.shape,-1)
        rows=[y for y in range(top,min(top+45,s.h)) if hand[y].any()]
        if not rows: return
        end=min(max(rows)+2,s.h-1); t=np.flatnonzero(s.part[top-3]==0); b=np.flatnonzero(legs[end])
        if not len(t) or not len(b): return
        for y in range(top,end):
            f=(y-top)/(end-top); on=np.flatnonzero(legs[y])
            if not len(on): continue
            for lo,hi,src in((t.min()*(1-f)+b.min()*f+ (1 if f<1 else 0),on.min(),on.min()),(on.max(),t.max()*(1-f)+b.max()*f-1,on.max())):
                for x in range(int(round(lo)),int(round(hi))+1):
                    if not legs[y,x] and hand[max(y-6,0):y+7,max(x-6,0):x+7].any(): s.legs[y,x]=s.p[y,src]; s.extra[y,x]=s.part[y,src]
    def bones(s): return bones(s.j)
def bones(j):
    b={0:((j['N'][0],(j['L'][0][1]+j['R'][0][1])/2),j['P']),1:(j['N'],j['C'])}
    for i,side in enumerate('LR'):
        S,E,W,F=j[side]; b[10+i*3],b[11+i*3],b[12+i*3]=(S,E),(E,W),(W,F)
        H,K,A,T=j['legs'][i]; b[20+i*3],b[21+i*3],b[22+i*3]=(H,K),(K,A),(A,T)
    return b
def mixpt(a,b,t): return tuple(np.array(a)*(1-t)+np.array(b)*t)
def chain(a,b,t,turns=(None,None,None),tt=None):
    """A limb between two poses: its joints swing round, they don't slide."""
    out=[mixpt(a[0],b[0],t)]
    for i in range(3):
        u,v=np.subtract(a[i+1],a[i]),np.subtract(b[i+1],b[i]); A,B=np.arctan2(u[1],u[0]),np.arctan2(v[1],v[0]); d=(B-A+np.pi)%(2*np.pi)-np.pi
        if turns[i] and np.sign(d)!=turns[i]: d+=2*np.pi*turns[i]
        l=np.hypot(*u)*(1-t)+np.hypot(*v)*t; g=A+d*t; out.append((out[-1][0]+l*np.cos(g),out[-1][1]+l*np.sin(g)))
    return tuple(out)
def mix(a,b,t,turns={},arm=None):
    s=t if arm is None else arm; j=dict(N=mixpt(a['N'],b['N'],t),P=mixpt(a['P'],b['P'],t)); j['C']=mixpt(a['C'],b['C'],t)
    for k in 'LR': j[k]=chain(a[k],b[k],s,turns.get(k,(None,)*3)); 
    for k in 'LR':  # the shoulder stays on the body
        d=np.subtract(mixpt(a[k][0],b[k][0],t),j[k][0]); j[k]=tuple(tuple(np.add(q,d)) for q in j[k])
    j['legs']=tuple(tuple(mixpt(p,q,t) for p,q in zip(l,m)) for l,m in zip(a['legs'],b['legs'])); return j
def carry(q,src,dst,rigid=False):
    """For points on the new picture, where in the old one they come from: the bone src has become dst."""
    a,b=[np.array(v,float) for v in src]; A,B=[np.array(v,float) for v in dst]; l,L=max(np.hypot(*(b-a)),1),max(np.hypot(*(B-A)),1); u,U=(b-a)/l,(B-A)/L; v,V=np.array([-u[1],u[0]]),np.array([-U[1],U[0]])
    k=1 if rigid else l/L; dx,dy=q[...,0]-A[0],q[...,1]-A[1]; s=(dx*U[0]+dy*U[1]); s=np.where((s<0)|(s>L),np.where(s<0,s,l+s-L),s*k); c=dx*V[0]+dy*V[1]; return a[0]+s*u[0]+c*v[0],a[1]+s*u[1]+c*v[1]
def turned(a,b): u,v=np.subtract(a[1],a[0]),np.subtract(b[1],b[0]); return abs((np.arctan2(v[1],v[0])-np.arctan2(u[1],u[0])+np.pi)%(2*np.pi)-np.pi)
def round_joints(pic,k):
    a,b=bones(pic.j)[k]; _,t=seg(pic.q,a,b); near=lambda p:np.hypot(pic.q[...,0]-p[0],pic.q[...,1]-p[1])<=4.6; d,_=seg(pic.q,a,b); return (pic.part==k)&(d<7.2)&((t>=0)|near(a))&((t<=1)|near(b))
def draw(a,j,b=None,front=('L','R'),use={},size=None):
    """Picture a with its joints moved to j. b: another picture of them, for what an arm uncovers. use: parts to take from another Pic."""
    h,w=size or (a.h,a.w); out=np.zeros((h,w,4),np.uint8); y,x=np.indices((h,w)); q=np.stack([x,y],-1).astype(float); dst=bones(j)
    def put(pic,k,mask=None,vertical=False,img=None):
        src=bones(pic.j)[k]; d=dst[k]
        if k in(22,25): d0=np.subtract(d[0],src[0]); sx,sy=q[...,0]-d0[0],q[...,1]-d0[1]      # a shoe keeps its shape
        elif vertical:      # the body and legs only lean and stretch, their rows stay level
            (x0,y0),(x1,y1)=src; (X0,Y0),(X1,Y1)=d; t=(q[...,1]-Y0)/((Y1-Y0) or 1); sy=np.where(t<0,y0+q[...,1]-Y0,np.where(t>1,y1+q[...,1]-Y1,y0+t*(y1-y0))); u=(sy-y0)/((y1-y0) or 1); g=np.clip((pic.j['R'][0][0]-pic.j['L'][0][0])/max(j['R'][0][0]-j['L'][0][0],1),.75,1.3) if k==0 else 1; g=g+(1-g)*np.clip(t,0,1); sx=(q[...,0]-(X0+np.clip(t,-.3,1.3)*(X1-X0)))*g+(x0+np.clip(u,-.3,1.3)*(x1-x0))
        else: sx,sy=carry(q,src,d,rigid=k in(1,12,15))
        X,Y=np.round(sx).astype(int),np.round(sy).astype(int); ok=(X>=0)&(Y>=0)&(X<pic.w)&(Y<pic.h); m=np.zeros((h,w),bool); own=(round_joints(pic,k) if turned(src,d)>.6 and k in(10,11,13,14) else pic.part==k) if mask is None else mask; m[ok]=own[Y[ok],X[ok]]
        out[m]=(pic.p if img is None else img)[Y[m],X[m]]
    for i in(0,1):
        for k in(0,1,2):
            g=use.get(20+i*3+k,a); put(g,20+i*3+k,mask=g.extra==20+i*3+k,vertical=True,img=g.legs); put(g,20+i*3+k,vertical=True)
    # cloth behind the arms: the same row of the body, as far out as the shoulders and hips go
    body=use.get(0,a); put(body,0,mask=behind(body),vertical=True,img=body.fill)
    put(body,0,vertical=True)
    
    put(use.get(1,a),1)
    for side in front:
        i='LR'.index(side)
        for k in(0,1,2):
            g=use.get(10+i*3+k,a)
            if k==2 and (g.part==30+i).any():      # what hangs from a hand keeps hanging
                d=np.round(np.subtract(j[side][2],g.j[side][2])).astype(int); ys,xs=np.nonzero(g.part==30+i); Y,X=ys+d[1],xs+d[0]; ok=(X>=0)&(X<w)&(Y>=0)&(Y<h); out[Y[ok],X[ok]]=g.p[ys[ok],xs[ok]]
            put(g,10+i*3+k)
    return tidy(out)
def behind(pic):
    """The body with the arms off it: fills the picture in place, once, and says where."""
    if hasattr(pic,'back'): return pic.back
    j=pic.j; own=pic.part==0; y,x=np.indices(own.shape); l0,r0=j['L'][0],j['R'][0]; bottom=j['P'][1]; row=[q for q in runs(pic.part[int(bottom)-2]==0)] ; a,b=(min(q[0] for q in row),max(q[1] for q in row)-1) if row else (l0[0],r0[0])
    long=bottom>100; a=a if long else max(a,l0[0]-2); b=b if long else min(b,r0[0]+2)
    left=np.interp(y,[l0[1],(l0[1]+bottom)/2,bottom],[l0[0]-1,l0[0]+3,a]); right=np.interp(y,[r0[1],(r0[1]+bottom)/2,bottom],[r0[0]+1,r0[0]-3,b])
    want=(x>=left)&(x<=right)&(y>=min(l0[1],r0[1])-3)&(y<=bottom)&(pic.part>=10)&(pic.part<20)
    known=ndi.binary_erosion(own,iterations=1)|(own&~ndi.binary_dilation((pic.part>=10)&(pic.part<20),iterations=1)); _,(ry,rx)=ndi.distance_transform_edt(~known,sampling=(3,1),return_indices=True)
    pic.back=want; pic.fill=pic.p[ry,rx]; return want
def tidy(out):
    on=out[...,3]>0
    for g in(1,2,3,4):      # a seam that opened between two parts
        gap=~on; run=gap.copy()
        for y in range(1,out.shape[0]-g):
            m=on[y-1]&on[y+g]&(~on[y:y+g]).all(0)
            if m.sum()>=3:
                for r in range(g): out[y+r,m]=out[y-1 if r<g/2 else y+g,m]
                on=out[...,3]>0
    g,n=ndi.label(out[...,3]>0,np.ones((3,3))); c=np.bincount(g.ravel()); out[(c[g]<40)&(g>0)]=0
    on=out[...,3]>0; n=ndi.convolve(on.astype(int),np.array([[1,1,1],[1,0,1],[1,1,1]]),mode='constant'); out[on&(n<=1)]=0
    hole=~on&(ndi.convolve(on.astype(int),np.array([[0,1,0],[1,0,1],[0,1,0]]),mode='constant')>=3)
    if hole.any(): _,(ry,rx)=ndi.distance_transform_edt(~on,return_indices=True); out[hole]=out[ry[hole],rx[hole]]
    return out

def covered(p):
    """How much of the body and the head their own arms hide."""
    behind(p); N,C=p.j['N'],p.j['C']; y,x=np.indices(p.on.shape); hand=(p.part>=10)&(p.part<20); face=(np.abs(x-(N[0]+C[0])/2)<9)&(y>C[1]+2)&(y<N[1]); return (p.back&hand&(np.abs(x-N[0])<13)).sum()*2,(face&hand).sum()
