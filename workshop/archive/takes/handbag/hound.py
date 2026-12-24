"""The Great Dane out of Cashus's pictures D1 to D3: each figure is cut at the joints and its pieces are bent like cloth over the
bones of the skeleton in dog.py. Nothing is drawn; every pixel comes from the pictures."""
import ctypes,sys,numpy as np
from functools import lru_cache
from PIL import Image,ImageDraw
from scipy import ndimage as ndi, sparse
from scipy.sparse.linalg import splu
from skimage.color import rgb2lab,lab2rgb
from rigs import F,FLAT
PPM=285.; DENS=150/1.8; FINE=4; SC=DENS*FINE/PPM; STEP=3; DIM=.88      # charcoal in the light of the stage lamps, too
L=ctypes.CDLL('./warp.so'); fp=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); ip=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_int))
V=lambda p:np.array(p,float)
def poly(pts,shape):
    i=Image.new('1',(shape[1],shape[0])); ImageDraw.Draw(i).polygon([tuple(p) for p in pts],fill=1); return np.array(i)
def seg(P,a,b):
    """How far along a-b each point is (0 to 1 and beyond) and how far from it."""
    d=b-a; n=max(d@d,1e-6); t=((P-a)@d)/n; q=a+np.clip(t,0,1)[...,None]*d; return t,np.hypot(*(np.moveaxis(P-q,-1,0)))
def bleed(rgb,m,n=1):
    core=ndi.binary_erosion(m,iterations=n) if n else m; _,(r,c)=ndi.distance_transform_edt(~core,return_indices=True); return np.where(core[...,None],rgb,rgb[r,c])
class Piece:
    """A part of a picture with bones. bones: list of (name, a, b, radius of the stiff core, kind)."""
    def __init__(s,rgb,mask,bones,alpha=None,z=0.):
        h,w=mask.shape; s.bones=bones; s.z=z
        soft=mask.astype(np.float32) if alpha is None else alpha*mask; tex=np.dstack([bleed(rgb,mask,1),soft]).astype(np.float32); s.tex=np.ascontiguousarray(tex); s.shape=(h,w)
        big=ndi.binary_dilation(mask,iterations=STEP+1); gy,gx=np.mgrid[0:h+STEP:STEP,0:w+STEP:STEP]; on=big[np.minimum(gy,h-1),np.minimum(gx,w-1)]; idx=-np.ones(on.shape,int); idx[on]=np.arange(on.sum()); s.src=np.stack([gx[on],gy[on]],-1).astype(np.float32); n=len(s.src)
        a,b,c,d=idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]; ok1=(a>=0)&(b>=0)&(c>=0); ok2=(a>=0)&(c>=0)&(d>=0); s.tri=np.ascontiguousarray(np.r_[np.stack([a[ok1],b[ok1],c[ok1]],1),np.stack([a[ok2],c[ok2],d[ok2]],1)],np.int32)
        # who moves each point: stiff cores near the bones, evenly shared in between
        P=s.src.astype(float); own=-np.ones(n,int)
        for i,(name,p,q,r,kind) in enumerate(bones):
            if kind=='area': own[poly(p,mask.shape)[np.minimum(P[:,1].astype(int),h-1),np.minimum(P[:,0].astype(int),w-1)]]=i; continue
            t,dist=seg(P,V(p),V(q)); own[(dist<r)&((t>.12)&(t<.88) if kind=='bone' else True)]=i
        e=np.concatenate([np.stack([x[m],y[m]],1) for x,y in((idx[:-1],idx[1:]),(idx[:,:-1],idx[:,1:])) for m in[(x>=0)&(y>=0)]]); W=sparse.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); D=sparse.diags(np.asarray(W.sum(1)).ravel()+1e-6); free=own<0; w_=np.zeros((n,len(bones))); w_[~free,own[~free]]=1
        if free.any(): A=(D-W).tocsr(); lu=splu(A[free][:,free].tocsc()); w_[free]=lu.solve(-(A[free][:,~free]@w_[~free])+1e-9)
        w_=np.maximum(w_,0); w_/=np.maximum(w_.sum(1,keepdims=True),1e-6); s.w=w_
    def draw(s,moves,out,zb,dz=None):
        """moves: for every bone (matrix, from, to)."""
        P=s.src.astype(float); Q=np.zeros_like(P); 
        for i,(M,a,b) in enumerate(moves): Q+=s.w[:,i:i+1]*((P-a)@M.T+b)
        z=np.full(len(P),s.z,np.float32) if dz is None else (s.z+s.w@np.asarray(dz)).astype(np.float32); Q=np.ascontiguousarray(Q,np.float32); src=np.ascontiguousarray(s.src,np.float32); h,w=zb.shape
        o=np.zeros((h,w,4),np.float32); zz=np.full((h,w),-1e9,np.float32); L.warp(len(s.tri),ip(s.tri),fp(src),fp(Q),fp(z),s.shape[1],s.shape[0],fp(s.tex),w,h,fp(o),fp(zz)); return o,Q
def rot(deg): a=np.radians(deg); return np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
def angle(a,b): return np.degrees(np.arctan2(b[1]-a[1],b[0]-a[0]))
def along(a,b,a2,b2,k,lo=.72,hi=1.35):
    """The move that lays a-b onto a2-b2: turned, stretched along itself, as thick as before."""
    a,b,a2,b2=map(V,(a,b,a2,b2)); n,n2=np.hypot(*(b-a)),np.hypot(*(b2-a2)); st=np.clip(n2/max(n*k,1e-6),lo,hi); t0,t1=angle(a,b),angle(a2,b2); mid=(a2+b2)/2; M=rot(t1)@np.diag([k*st,k])@rot(-t0); return M,(a+b)/2,mid
def stiff(a,a2,k,deg): return rot(deg)*k,V(a),V(a2)
def cut(fig):
    a=np.asarray(Image.open(f'out/fig/{fig}.png')).astype(np.float32); return a[...,:3],a[...,3]>127
@lru_cache(None)
def pieces(fig):
    """The body with its upper legs, the lower legs on our side, the legs behind the body, and the tail."""
    r=F[fig]; rgb,on=cut(fig); on&=~(rgb.min(-1)>214); sh=on.shape; yy,xx=np.indices(sh); G=np.stack([xx+.5,yy+.5],-1).astype(float); out={}; nears=r.get('near',('RF','RH')); solid=r.get('solid')
    if 'drop' in r: on&=~poly(r['drop'],sh)
    far=np.zeros(sh,bool)
    for k in('LFp','LHp','RFp','RHp'):
        if k in r and k[:2] not in nears: far|=poly(r[k],sh)
    tail=poly(r['tailp'],sh)&~far if 'tailp' in r else far&False; body=on&~far&~tail; C,H,R,S=V(r['C']),V(r['H']),V(r['R']),V(r['S']); M=(C+H)/2
    sole=lambda k,w,p:[('sole',p+V((-5,-7)),p+V((9,-5)),8,'all')] if k in FLAT.get(fig,()) else []
    if not solid:
        for k in nears:
            j,e,w,p=map(V,r[k]); t,_=seg(G,e,w); n=np.hypot(*(w-e)); al=t*n; _,d1=seg(G,e,w); _,d2=seg(G,w,p); near=np.minimum(d1,d2)<30
            if k+'p' in r: near&=poly(r[k+'p'],sh)
            else: _,db=seg(G,H,C); near&=(np.minimum(d1,d2)<db)      # nearer to this leg than to the body
            f0,f1=r.get(k+'a',(-20,-7) if k[1]=='F' else (-14,-4)); zone=near&(al>f0)&on&~far&~tail; q,n_=ndi.label(zone)
            if n_>1: at=q[tuple(np.clip(np.round((e+w)/2)[::-1].astype(int),0,np.array(sh)-1))]; s_=np.bincount(q.ravel()); s_[0]=0; zone=q==(at or s_.argmax())
            alpha=np.clip((al-f0)/(f1-f0),0,1).astype(np.float32); body&=~(zone&(al>(5 if k[1]=='H' else f1+3)))
            out[k]=dict(piece=Piece(rgb,zone,[('up',j*.5+e*.5,e,8,'bone'),('low',e,w,9,'bone'),('hand',w,p-(p-w)*.25,7,'bone')]+sole(k,w,p),alpha,3),j=(j,e,w,p),near=1)
    if 'fill' in r:      # the belly behind the elbow, which the leg hides: the coat next to it
        f=poly(r['fill'],sh)&~far; leg=ndi.binary_dilation(out['RF']['piece'].tex[...,3]>0,iterations=3); clean=body&~leg&~f|(body&~leg&f); rgb=np.where((f&(leg|~on))[...,None],bleed(rgb,clean,1),rgb); body|=f
    src=rgb
    if 'tailtop' in r:   # the coat under a tail that hangs in front of it
        f=poly(r['tailtop'],sh)&ndi.binary_dilation(tail,iterations=2)&~far; src=np.where(f[...,None],bleed(rgb,body&~ndi.binary_dilation(tail,iterations=4)&(ndi.gaussian_filter(rgb.mean(-1),2)>102),0),rgb); body|=f
    q,n_=ndi.label(body); s_=np.bincount(q.ravel()); s_[0]=0; body=q==s_.argmax(); view=r.get('view')
    if view=='front': B=[('chest',C-V((0,25)),C+V((0,30)),30,'all')]
    elif view=='back': B=[('hips',H-V((0,10)),H+V((0,30)),26,'all')]
    else: B=[('hips',H-(C-H)*.18,M,20,'bone'),('chest',M,C,24,'bone')]
    B+=[('neck',R,R+(S-R)*.8,10,'bone'),('head',r['head'],(0,0),0,'area')]
    if solid: B+=[(k,V(r[k][0])*.6+V(r[k][3])*.4,V(r[k][3]),8,'all') for k in('RF','LF')]+[('seat',r['seat'],(0,0),0,'area')]
    else: B+=[(k,V(r[k][0]),V(r[k][0])*(.3 if 'fill' in r else 0)+V(r[k][1])*(.7 if 'fill' in r else 1),6,'bone') if k[1]=='F' else (k,V(r[k][0]),V(r[k][1]),10,'bone') for k in nears]
    if fig in('D1-3','D2-4','D3-3','D3-4'): B+=[('LF',V(r['LF'][0])*.7+V(r['LF'][1])*.3,V(r['LF'][0])*.25+V(r['LF'][1])*.75,6,'all')]      # the far shoulder goes with its leg
    out['body']=dict(piece=Piece(src,body,B,None,2),names=[x[0] for x in B])
    for k in('LF','LH','RF','RH'):
        if solid or k in nears or k in r.get('nofar',()): continue
        j,e,w,p=map(V,r[k]); m=poly(r[k+'p'],sh)&on; _,d2=seg(G,j,e+(e-j)*-.1); ext=(d2<(17 if k[1]=='H' else 13))&(not view); full=m|(ext&(((G-e)@(j-e))>-2)); inner=m&~ndi.binary_dilation(on&~poly(r[k+'p'],sh),iterations=7 if not view else 2);
        if view=='front': full=m|np.roll(m,5 if j[0]<C[0] else -5,1)|np.roll(m,9 if j[0]<C[0] else -9,1)      # a little of what the front legs hide
        tex=bleed(rgb,ndi.binary_erosion(inner,iterations=3),0); tx=np.where(inner[...,None],rgb,tex)
        out[k]=dict(piece=Piece(tx,full,[('up',j,e,8,'bone'),('low',e,w,8,'bone'),('hand',w,p-(p-w)*.25,7,'bone')]+sole(k,w,p),None,0),j=(j,e,w,p),near=0)
    if 'tail' in r:
        t=[V(p) for p in r['tail']]; root=t[0]+(t[0]-t[1])*.15+(H-t[0])*.25; m=tail&on; _,d=seg(G,t[0],root); full=m|((d<6) if 'tailtop' not in r else m); near0=np.hypot(*np.moveaxis(G-t[0],-1,0))<14; core=ndi.binary_erosion(m,iterations=2)&~near0; tx=np.where((m&~(near0 if 'tailtop' not in r else m&False))[...,None],rgb,bleed(rgb,core,0)); out['tail']=dict(piece=Piece(tx,full,[(f't{i}',a,b,4,'bone') for i,(a,b) in enumerate(zip(t,t[1:]))],None,1),j=t)
    return out
def compose(layers):
    o=layers[0]*0
    for l in layers: a=l[...,3:]; o[...,:3]=l[...,:3]*a+o[...,:3]*(1-a); o[...,3:]=np.maximum(o[...,3:],a)
    return o
def order_of(fig):
    r=F[fig]; near=r.get('near',('RF','RH')); far=[k for k in('LH','LF','RH','RF') if k not in near and k not in r.get('nofar',())]; back=r.get('view')=='back'
    if r.get('solid'): return ('tail','body')
    if back: far=[k for k in far]; return (*far,'body',*near,'tail')
    if 'tailtop' in r: return ('LF','LH','body','tail','RF','RH')
    return (*far,'tail','body','RH','RF') if near==('RF','RH') else (*far,'body',*near)
def place(fig,J,k,size,lowers=None,order=None):
    """J: where each joint goes, in fine canvas pixels, facing right: T,S,R,C,M,H, head (turn in degrees, up is negative), legs and tail."""
    p=pieces(fig); r=F[fig]; J_=J; J=dict(J); h,w=size; zb=np.zeros((h,w)); lay=[]; lowers=lowers or {}; C,H=V(r['C']),V(r['H']); M=(C+H)/2; turn=J['head']+r['pitch']; view=r.get('view'); order=order or order_of(fig)
    if view=='back': hipm=stiff(H,J['H'],k,J.get('roll',0))
    elif view=='front': hipm=stiff(C,J['C'],k,J.get('roll',0))
    else: hipm=along(H,M,J['H'],J['M'],k)
    ha,hb=(V(r['S']),J['S']) if view=='back' else (V(r['T']),J['T']); S2=rot(turn)@(V(r['S'])-ha)*k+hb
    names=p['body']['names']; mv=[]
    for name in names:
        if name=='hips' or (name=='chest' and view): mv.append(hipm)
        elif name=='chest': mv.append(along(M,C,J['M'],J['C'],k))
        elif name=='neck' and view: q=J['R']-S2; q=np.degrees(np.arctan2(-q[0],abs(q[1])+8*k)); mv.append(stiff((V(r['R'])+V(r['S']))/2,(J['R']+S2)/2,k,float(np.clip(q*.6,-24,24))))
        elif name=='neck': mv.append(along(r['R'],r['S'],J['R'],S2,k))
        elif name=='head': mv.append(stiff(ha,hb,k,turn))
        elif name=='seat': mv.append(stiff((92,274),J['RH'][3],k,0))
        elif r.get('solid'): mv.append(along(r[name][0],r[name][3],J[name][0],J[name][3],k))
        else: mv.append(along(r[name][0],r[name][1],J[name][0],J[name][1],k))
    trunk,Qb=p['body']['piece'].draw(mv,None,zb,[dict(neck=.1,head=.5).get(n,0 if n in('hips','chest','seat') else .3) for n in names]); src_=p['body']['piece'].src
    def follow(q):      # where the body has taken a point of the picture
        d=np.hypot(*(src_-q).T); w_=np.exp(-(d/6)**2)+1e-9*(d==d.min()); return q*0+((Qb+(q-src_)*k)*w_[:,None]).sum(0)/w_.sum()
    J_['ring']=[follow(V(q or r['ring'][1])) for q in r['ring']]
    if view:            # what is behind him stays behind him, however he is turned
        for n in('LF','LH','RF','RH'):
            if n in p['body']['names'] or n not in p: continue
            o_=C if view=='front' else H; o2=J['C'] if view=='front' else J['H']; q=[V(x) for x in r[n]]; J[n]=[(q[0]-o_)*k+o2,(q[1]-o_)*k+o2,None,None]; s0=(q[3]-o_)*k+o2; foot=J_[n][3]; foot=np.array([np.clip(foot[0],s0[0]-22,s0[0]+22),min(foot[1],s0[1]+30)]); u=np.clip((foot[1]-J[n][1][1])/max(s0[1]-J[n][1][1],1),.55,1.3); J[n][3]=foot; J[n][2]=J[n][1]+(foot-J[n][1])*.6; J[n][2][0]+=(q[2][0]-(q[1][0]*.4+q[3][0]*.6))*k
    for part in order:
        if part=='body': o=trunk
        elif part=='tail':
            if 'tail' not in p: continue
            q=pieces(lowers.get('tail',fig))['tail']; pts=J['tail']; s=np.linspace(0,1,len(pts)); m=len(q['j']); own=[V(x) for x in r['tail']]; base=follow(own[0]);
            if r.get('solid'): pts=np.array([base+rot(J.get('wag',0))@((x-own[0])*k*(1,.55)) for x in own]); s=np.linspace(0,1,len(pts))
            pts=pts-pts[0]+base; pts[:,1]=np.minimum(pts[:,1],J.get('ground',1e9)); d=np.r_[0,np.cumsum([np.hypot(*(b-a)) for a,b in zip(q['j'],q['j'][1:])])]; d/=d[-1]; to=np.stack([np.interp(d,s,pts[:,i]) for i in(0,1)],-1); go=np.diff(to,axis=0); n_=np.hypot(*go.T); least=np.array([np.hypot(*(b-a)) for a,b in zip(q['j'],q['j'][1:])])*k*.72; way=np.zeros(2); line=[to[0]]
            for g_,l_ in zip(go,least): way=g_+way*.6*l_; way=way/max(np.hypot(*way),1e-6); line.append(line[-1]+way*max(np.hypot(*g_),l_))
            to=np.array(line); to[:,1]=np.minimum(to[:,1],J.get('ground',1e9))
            o,_=q['piece'].draw([along(a,b,a2,b2,k,.4,1.5) for a,b,a2,b2 in zip(q['j'],q['j'][1:],to,to[1:])],None,zb)
        else:
            src=lowers.get(part,fig); q=pieces(src)[part]; a=q['j']; b=J[part]; n=0
            mv=[along(a[i],a[i+1],b[i],b[i+1],k) for i in range(n,3)]; mv+=[stiff(a[3],b[3],k,-J.get(part+'paw',0))]*(part in FLAT.get(src,())); o,_=q['piece'].draw(mv,None,zb)
        lay.append(o)
    return compose(lay)
def bent(q): return (angle(q[2],q[3])-angle(q[1],q[2])+180)%360-180
def suited(fig,J,part,choices,slack=36):
    """The picture whose leg is bent most like this one; the figure's own when it is near enough."""
    b=bent(J[part]); own=abs(bent(F[fig][part])-b) if part in F[fig] and part not in F[fig].get('nofar',()) else 1e9; best=min(choices,key=lambda f:abs(bent(F[f][part])-b)); return fig if own<slack or own<=abs(bent(F[best][part])-b)+8 else best
# ------------------------------------------------------------------ his colours, and down to the game's pixels
def shrink(o):
    h,w=o.shape[:2]; f=FINE; a=o[...,3]; A=a.reshape(h//f,f,w//f,f).mean((1,3)); lab=o[...,:3]; c=(lab*a[...,None]).reshape(h//f,f,w//f,f,3).mean((1,3))/np.maximum(A,1e-3)[...,None]; return c,A
def crisp(c,A,much=.55):
    on=A>=.5; k=on.astype(np.float32); n=np.maximum(ndi.uniform_filter(k,3),1e-3); l=rgb2lab(np.clip(c/255.,0,1)).astype(np.float32); av=np.stack([ndi.uniform_filter(l[...,i]*k,3)/n for i in range(3)],-1); return l+much*(l-av),on
_pal=None
def palette(n=24):
    global _pal
    if _pal is None:
        import os
        if not os.path.exists('out/dogpal.npy'):
            from scipy.cluster.vq import kmeans2; X=[]
            for f in sorted(__import__('glob').glob('out/fig/D*.png')):
                im=np.asarray(Image.open(f)).astype(np.float32); h,w=im.shape[:2]; h2,w2=int(h*SC)//4*4+4,int(w*SC)//4*4+4; m=im[...,3]/255; pre=np.dstack([im[...,:3]*m[...,None],m]); q=np.stack([np.asarray(Image.fromarray(pre[...,i].astype(np.float32)).transform((w2,h2),Image.AFFINE,(1/SC,0,0,0,1/SC,0),Image.BILINEAR)) for i in range(4)],-1); q[...,:3]/=np.maximum(q[...,3:],1e-3); l,on=crisp(*shrink(q)); X.append(l[on])
            X=np.concatenate(X); W=np.array([1,1.6,1.6]); col=np.hypot(X[:,1],X[:,2]); X=np.concatenate([X]+[X[col>8]]*6); np.random.seed(0); ks=[kmeans2(X*W,n,minit='++',seed=i) for i in range(4)]; km=min(ks,key=lambda q:((X*W-q[0][q[1]])**2).sum())[0]; pal=np.round(np.clip(lab2rgb((km/W)[None])[0],0,1)*255).astype(np.uint8); np.save('out/dogpal.npy',np.unique(pal,axis=0))
        _pal=np.unique(np.r_[np.load('out/dogpal.npy'),[[132,102,56]]],axis=0).astype(np.uint8)      # and the amber of his eyes
    return _pal
def small(o):
    pal=palette(); PL=rgb2lab(pal[None]/255.)[0]; l,on=crisp(*shrink(o)); d=((l[...,None,:]-PL)*np.array([1,1.4,1.4]))**2; im=np.zeros((*on.shape,4),np.uint8); im[on,:3]=np.round(pal*DIM).astype(np.uint8)[d.sum(-1).argmin(-1)[on]]; im[on,3]=255
    q,n=ndi.label(on,np.ones((3,3))); z=np.bincount(q.ravel()); z[0]=0; im[(z[q]<12)&on]=0; return im
def rest(fig,size=(480,672),dx=0,dy=0):
    """The figure as Cashus sent it, through the same machinery."""
    r=F[fig]; at=lambda p:V(p)*SC+V((40+dx,80+dy)); C,H=V(r['C']),V(r['H']); J=dict(T=at(r['T']),R=at(r['R']),C=at(C),H=at(H),M=at((C+H)/2),S=at(r['S']),head=-r['pitch'],tail=np.array([at(p) for p in r.get('tail',[(0,0),(1,1)])])); 
    for k in('RF','RH','LF','LH'): 
        if k in r: J[k]=[at(p) for p in r[k]]
    return J
if __name__=='__main__':
    figs=sys.argv[1:] or [f for f in F]; o=[]; print('palette',palette().tolist())
    for f in figs:
        J=rest(f); im=small(place(f,J,SC,(480,672))); o.append(im)
    n=len(o); S=Image.new('RGB',(168*3,120*(-(-n//3))),(150,165,150))
    for i,a in enumerate(o): a=Image.fromarray(a); S.paste(a,(i%3*168,i//3*120),a)
    S.resize((S.width*3,S.height*3),0).save('out/rest.png')
