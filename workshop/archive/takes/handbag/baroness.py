"""The baroness out of Cashus's pictures B2 and B3: her gown is laid over the moving cloth of cloth.c like a printed fabric, arms, head
and feet are bent at the joints. Nothing is drawn; every pixel comes from the pictures. The skeleton is lady.py's."""
import sys,numpy as np
from functools import lru_cache
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from skimage.color import rgb2lab,lab2rgb
from skimage.measure import find_contours
from hound import Piece,poly,seg,bleed,rot,angle,along,stiff,crisp,shrink,L as WARP,fp,ip,V
from gowns import G
DENS=150/1.8; FINE=4; M=DENS*FINE; CH=9; DIM=.87      # the stage lamps make everything a good tenth brighter; so her satin keeps its folds in their light
@lru_cache(None)
def cut(fig):
    a=np.asarray(Image.open(f'out/fig/{fig}.png')).astype(np.float32); rgb,on=a[...,:3],a[...,3]>127; on=on&~(rgb.min(-1)>205)&~((rgb.min(-1)>150)&~ndi.binary_erosion(on,iterations=3)); lab=rgb2lab(rgb/255.); on=on&~((np.hypot(lab[...,1],lab[...,2])<11)&(lab[...,0]>30)&~ndi.binary_erosion(on,iterations=3)); q,n=ndi.label(on); z=np.bincount(q.ravel()); z[0]=0; on=z[q]>60
    red=ndi.gaussian_filter(lab[...,1],1.)>32; return rgb,on,lab,red
def walk(c,a,b,avoid):
    """Along the closed outline c from a to b, the way that does not pass avoid."""
    near=lambda p:int(np.hypot(*(c-V(p)).T).argmin()); i,j,k=near(a),near(b),near(avoid); n=len(c); f=[(i+s)%n for s in range((j-i)%n+1)]; g=[(i-s)%n for s in range((i-j)%n+1)]; return c[g if k in f else f]
def smooth(p,s=5):
    q=np.stack([ndi.gaussian_filter1d(p[:,i],s,mode='nearest') for i in(0,1)],-1); q[0],q[-1]=p[0],p[-1]; return q
def marks(path,pts):
    """The path as a function of the row number, which is known at some of its points."""
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(path,axis=0).T))]; k=[]; last=0
    for p in pts: i=int(np.hypot(*(path[last:]-V(p)).T).argmin())+last; k.append(d[i]); last=i
    k[0]=0; k[-1]=d[-1]; return d,k
KEYS=(118,175,250,322,652)
def edge(path,pts,rows):
    d,k=marks(path,pts); s=np.interp(rows,KEYS,k); return np.stack([np.interp(s,d,path[:,i]) for i in(0,1)],-1)
@lru_cache(None)
def gown(fig):
    r=G[fig]; e=r['edge']; rgb,on,lab,red=cut(fig); sh=on.shape; skin=np.zeros(sh,bool)
    for k in('near','far'):
        if k in r: skin|=poly(r[k]['p'],sh)&~red
    if 'bare' in r: skin|=poly(r['bare'],sh)&(lab[...,1]<34)
    skin|=poly(r['head']['p'],sh)&~red; low=np.indices(sh)[0]>(min(e['eb'][1],e['ef'][1])-60 if fig[:2]=='B2' else 0); feet=low&(lab[...,1]<24)&~red&(ndi.gaussian_filter(lab[...,0],1.5)<48) if fig[:2]=='B2' else poly([(212,205),(232,196),(290,170),(290,250),(230,250)],sh)&~red
    m=on&~skin&~feet&(red|(np.indices(sh)[0]>e['nb'][1]-6)); m=ndi.binary_opening(m,iterations=1); clean=ndi.binary_erosion(m,iterations=2); cover=poly(r['cover'],sh); clean&=~ndi.binary_dilation(cover,iterations=5); m|=cover; q,n=ndi.label(m); z=np.bincount(q.ravel()); z[0]=0; m=q==z.argmax(); m=ndi.binary_fill_holes(m)
    # under the arm: the cloth beside it
    f,(i,j)=ndi.distance_transform_edt(~clean,return_indices=True); near=rgb[i,j]; soft=np.stack([ndi.gaussian_filter(near[...,c],6) for c in range(3)],-1); k=np.clip(f/7,0,1)[...,None]; tex=np.where((cover|~clean)[...,None],near*(1-k)+soft*k,rgb)
    line=m&~clean&~ndi.binary_dilation(cover,iterations=2); tex=np.where(line[...,None],rgb,tex)      # her drawn outline stays
    p=find_contours(np.pad(ndi.gaussian_filter(m.astype(float),1.),3),.5); c=max(p,key=len)[:-1,::-1]-3+.5
    B=smooth(walk(c,e['nb'],e['eb'],e['ef'])); F=smooth(walk(c,e['nf'],e['ef'],e['eb'])); H=smooth(walk(c,e['eb'],e['ef'],e['nb']),3)
    return dict(tex=np.ascontiguousarray(np.dstack([bleed(tex,m,1),m.astype(np.float32)]).astype(np.float32)),m=m,B=B,F=F,H=H,b=[e[k] for k in('nb','cb','wb','hb','eb')],f=[e[k] for k in('nf','cf','wf','hf','ef')],k=M/r['ppm'])
@lru_cache(None)
def arm(fig,side):
    r=G[fig][side]; rgb,on,lab,red=cut(fig); m=poly(r['p'],on.shape)&on&~ndi.binary_erosion(red,iterations=1); m=ndi.binary_opening(m,iterations=1); q,n=ndi.label(m); z=np.bincount(q.ravel()); z[0]=0; m=q==z.argmax(); m=ndi.binary_fill_holes(m); m=ndi.binary_dilation(m,iterations=1)&on
    s,e,w,f=map(V,r['j']); full=m
    if side=='far': g,d=seg(np.stack(np.indices(on.shape)[::-1],-1)+.5,s+(e-s)*.06,s+(e-s)*.45); full=m|(d<9)      # its root lies behind the gown
    core=ndi.binary_erosion(m,iterations=2)&~red; tx=np.where(m[...,None],rgb,bleed(rgb,core,0)); return Piece(tx,full,[('root',s-(e-s)*.1,s+(e-s)*.04,7,'all'),('up',s+(e-s)*.2,e,7,'bone'),('low',e,w,6,'bone'),('hand',w+(f-w)*.25,f+(f-w)*2,14,'all')],None,0),(s,e,w,f)
@lru_cache(None)
def head(fig):
    r=G[fig]['head']; rgb,on,lab,red=cut(fig); m=poly(r['p'],on.shape)&on&~red; m=ndi.binary_opening(m,iterations=1); q,n=ndi.label(m); z=np.bincount(q.ravel()); z[0]=0; m=q==z.argmax(); m=ndi.binary_dilation(ndi.binary_fill_holes(m),iterations=1)&on
    b=V(r['base']); below=ndi.binary_dilation(m&(np.indices(on.shape)[0]>b[1]-8),iterations=5)|m; core=ndi.binary_erosion(m,iterations=2); tx=np.where(m[...,None],rgb,bleed(rgb,core&(lab[...,0]>25),0))
    return Piece(tx,below,[('neck',b+V((-22,2)),b+V((22,2)),8,'all'),('head',r['top'],(0,0),0,'area')],None,0),b,V(r['skull'])
@lru_cache(None)
def leg():
    r=G['B3-5']['leg']; rgb,on,lab,red=cut('B3-5'); m=poly(r['p'],on.shape)&on&~ndi.binary_erosion(red,iterations=1); m=ndi.binary_opening(m,iterations=1); k,a,t=map(V,r['j']); core=ndi.binary_erosion(m,iterations=1)&~red
    return Piece(np.where((m&~red)[...,None],rgb,bleed(rgb,core,0)),m,[('shin',k+(a-k)*.3,a,8,'bone'),('shoe',a+V((-4,14)),t,11,'all')],None,0),k,a,V(r['sole'])
def grid(tex,src,dst,size,front=0):
    R,C=src.shape[:2]; i=np.arange(R*C).reshape(R,C); a,b,c,d=i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]; tri=np.ascontiguousarray(np.r_[np.stack([a,b,c],-1).reshape(-1,3),np.stack([a,c,d],-1).reshape(-1,3)],np.int32); w,h=size
    o=np.zeros((h,w,4),np.float32); zz=np.full((h,w),-1e9,np.float32); s=np.ascontiguousarray(src.reshape(-1,2),np.float32); q=np.ascontiguousarray(dst.reshape(-1,2),np.float32); z=np.repeat((np.linspace(0,1,R) if front else np.linspace(1,0,R)),C).astype(np.float32); WARP.warp(len(tri),ip(tri),fp(s),fp(q),fp(z),tex.shape[1],tex.shape[0],fp(tex),w,h,fp(o),fp(zz)); return o
def ik(a,b,l1,l2,way):
    d=b-a; n=np.hypot(*d); g=max(1,min(n/((l1+l2)*.995),1.1)); l1*=g; l2*=g; n2=min(max(n,abs(l1-l2)+1e-3),(l1+l2)*.999); u=d/max(n,1e-6); c=(l1*l1+n2*n2-l2*l2)/(2*l1*n2); s=np.sqrt(max(0,1-c*c)); v=np.array([-u[1],u[0]])*way; return a+u*c*l1+v*s*l1,a+u*n2
def over_(o,l): a=l[...,3:]; return np.dstack([l[...,:3]*a+o[...,:3]*(1-a),np.maximum(o[...,3:],a)])
def draw(pose,look,size,origin,skel):
    """look: which figure gives the skirt (gown), the bodice (bust), the head, the near and the far arm. skel: lady.draw(want='grid')."""
    from lady import ROWS,PIN,bend
    w,h=size[0]*FINE,size[1]*FINE; ox,oy=origin; px=skel['px']; old=skel['grid']; zb=np.zeros((h,w)); lay=[]; rows=np.minimum(ROWS.astype(float),652); U=np.linspace(0,1,CH); fine=np.linspace(118,652,60); seam=int(np.searchsorted(fine,248)); bust=look.get('bust',look['gown'])
    line,t=bend([(r,p) for r,p in skel['body']]+[(400,skel['hip']+(skel['hip']-skel['waist'])*1.1)],fine); t=t/np.maximum(np.hypot(*t.T),1e-6)[:,None]
    ob,of=(np.stack([np.interp(fine,rows,old[:,c,i]) for i in(0,1)],-1) for c in(0,-1))
    if pose.get('cloth') is not None:
        fr,bk=(np.stack([ox*FINE+e[:,0]*M,oy*FINE-e[:,1]*M],-1) for e in pose['cloth'])
        for o,e in((ob,bk),(of,fr)):
            for i in(0,1): o[:,i]=np.where(fine>=rows[PIN],np.interp(fine,rows[PIN:],e[:,i]),o[:,i])
    mix=np.clip((fine-235)/(rows[PIN]-235),0,1); mix=(mix*mix*(3-2*mix))[:,None]
    def sheet(fig):
        """The gown of one picture: its rows there, where they go, and her back in it."""
        g=gown(fig); k=g['k']; B,F=edge(g['B'],g['b'],fine),edge(g['F'],g['f'],fine); aa=np.stack([np.interp(fine,KEYS[:4],[(V(p)+V(q))[i]/2 for p,q in zip(g['b'][:4],g['f'][:4])]) for i in(0,1)],-1); ts=np.gradient(aa,axis=0); ts[fine>300]=ts[np.searchsorted(fine,300)-1]; ts=ndi.gaussian_filter1d(ts,2,axis=0); ts/=np.maximum(np.hypot(*ts.T),1e-6)[:,None]
        def carry(P):       # torso: as wide and as slanted as in the picture, along her own back
            d=P-aa; a,b=(d*ts).sum(1),d[:,0]*-ts[:,1]+d[:,1]*ts[:,0]; return line+t*(a*k)[:,None]+np.stack([-t[:,1],t[:,0]],-1)*(b*k)[:,None]
        db,df=carry(B)*(1-mix)+ob*mix,carry(F)*(1-mix)+of*mix; return g,k,B,F,db,df,aa,ts
    g,k,B,F,db,df,aa,ts=sheet(look['gown'])
    if bust!=look['gown']: g1,k1,B1,F1,db1,df1,aa1,ts1=sheet(bust); q=np.clip((fine-200)/50,0,1)[:,None]; q1=np.clip((fine-248)/60,0,1)[:,None]; db,df=db1*(1-q1)+db*q1,df1*(1-q1)+df*q1
    lay_=lambda a,b:a[:,None]*(1-U)[None,:,None]+b[:,None]*U[None,:,None]
    src=lay_(B,F); dst=lay_(db,df)
    H=g['H']; d=np.r_[0,np.cumsum(np.hypot(*np.diff(H,axis=0).T))]; hem=np.stack([np.interp(U*d[-1],d,H[:,i]) for i in(0,1)],-1); bulge=hem-(H[0]*(1-U)[:,None]+H[-1]*U[:,None]); v=np.clip((fine-322)/(652-322),0,1); v=(v**2)[:,None,None]; src=src+bulge[None]*v
    turn=angle(db[-1],df[-1])-angle(H[0],H[-1]); b2=bulge@rot(turn).T*k; floor=oy*FINE-(pose.get('floor',0))*M+3; room=np.maximum(floor-dst[-1,:,1],0); over=np.maximum(b2[:,1],1e-3); s=min(1,float(np.min(np.where(b2[:,1]>1,room/over,1)))); dst=dst+(b2*np.array([s,s]))[None]*v
    dst[...,1]=np.minimum(dst[...,1],floor)
    if bust==look['gown']: cloth=grid(g['tex'],src,dst,(w,h),look['gown']=='B3-1')
    else: cloth=over_(grid(g1['tex'],lay_(B1,F1)[:seam+2],dst[:seam+2],(w,h)),grid(g['tex'],src[seam:],dst[seam:],(w,h),look['gown']=='B3-1')); aa,ts,k=aa1,ts1,k1
    # what is stuck to the torso: shoulders and neck keep their place against the gown
    def onbody(q):
        q=V(q); i=int(np.hypot(*(aa[fine<250]-q).T).argmin()); d=q-aa[i]; a,b=d@ts[i],d[0]*-ts[i][1]+d[1]*ts[i][0]; return line[i]+t[i]*a*k+np.array([-t[i][1],t[i][0]])*b*k,angle((0,0),t[i])-angle((0,0),ts[i])
    def put(fig,side,sh,target,way,lean):
        p,(s_,e_,w_,f_)=arm(fig,side); kk=M/G[fig]['ppm']; l1,l2=np.hypot(*(e_-s_))*kk,np.hypot(*(f_-e_))*kk; el,f2=ik(sh,target,l1,l2,way); r=(np.hypot(*(w_-e_))/np.hypot(*(f_-e_))); wr=el+(f2-el)*r; o,_=p.draw([stiff(s_,sh,kk,lean*.6+.4*((angle(sh,el)-angle(s_,e_)+180)%360-180)),along(s_,e_,sh,el,kk),along(e_,w_,el,wr,kk),stiff(w_,wr,kk,angle(el,f2)-angle(e_,w_)+look.get('twist',0)*(side=='near'))],None,zb); return o
    own=lambda fig,side:G[fig][side]['j'][0]; shade=lambda o,s:np.dstack([o[...,:3]*np.array(s,np.float32),o[...,3]])
    if pose.get('hand2') is not None:
        sh,ln=onbody(G[bust]['far']['j'][0] if 'far' in G[bust] else (V(G[bust]['edge']['nf'])*.7+V(G[bust]['edge']['cf'])*.3-V((6,0)))); lay.append(shade(put(look['far'],'far',sh,px(pose['hand2']),pose.get('elbow2',1),ln),(.92,.9,.9)))
    p,kn,an,so=leg(); kk=M/G['B3-5']['ppm']
    for i,sh_ in((1,(.8,.78,.78)),(0,(1,1,1))):
        f=pose['near' if i==0 else 'far']; knee,_,pitch=skel['feet'][i]; q=px(f[:2]); a2=q+rot(pitch+11)@((an-so)*kk); o,_=p.draw([along(kn,an,knee+(a2-knee)*.12,a2,kk,.6,1.5),stiff(an,a2,kk,pitch+11)],None,zb); lay.append(shade(o,sh_))
    p,b,sk=head(look['head']); kk=M/G[look['head']]['ppm']; b2,lean=onbody((V(G[bust]['head']['base'])) if 'head' in G[bust] else aa[0]); top=np.degrees(skel['top']); face=top+pose.get('head',0)+look.get('nod',0); up=lean; up=float(np.clip(up,face-32,face+32)); s2=b2+rot((up*.45+face*.55))@((sk-b)*kk); o,_=p.draw([stiff(b,b2,kk,up),stiff(sk,s2,kk,face)],None,zb); lay.append(o); lay.append(cloth)
    if pose.get('hand') is not None: sh,ln=onbody(own(bust,'near')); lay.append(put(look['near'],'near',sh,px(pose['hand']),pose.get('elbow',1),ln))
    o=lay[0]*0
    for l in lay: a=l[...,3:]; o[...,:3]=l[...,:3]*a+o[...,:3]*(1-a); o[...,3:]=np.maximum(o[...,3:],a)
    return o
_pal=None
def palette(n=28):
    """Her colours: skin, hair, satin, shoes, gold and white, from all her pictures."""
    global _pal
    if _pal is None:
        import os,glob
        if not os.path.exists('out/ladypal.npy'):
            from scipy.cluster.vq import kmeans2; X=[]
            for f in sorted(glob.glob('out/fig/B*.png')):
                s=M/dict(B1=360,B2=343,B3=267)[os.path.basename(f)[:2]]; im=np.asarray(Image.open(f)).astype(np.float32); h,w=im.shape[:2]; h2,w2=int(h*s)//4*4+4,int(w*s)//4*4+4; m=im[...,3]/255; pre=np.dstack([im[...,:3]*m[...,None],m]); q=np.stack([np.asarray(Image.fromarray(pre[...,i].astype(np.float32)).transform((w2,h2),Image.AFFINE,(1/s,0,0,0,1/s,0),Image.BILINEAR)) for i in range(4)],-1); q[...,:3]/=np.maximum(q[...,3:],1e-3); l,on=crisp(*shrink(q)); X.append(l[on])
            X=np.concatenate(X); red=X[:,1]>30; W=np.array([1,1.2,1.2]); np.random.seed(0); pal=[]
            for m,k_ in((red,11),(~red,17)):
                Y=X[m]; light=Y[:,0]>66; Y=np.concatenate([Y]+[Y[light]]*(5 if k_==17 else 0)); ks=[kmeans2(Y*W,k_,minit='++',seed=i) for i in range(4)]; km=min(ks,key=lambda q:((Y*W-q[0][q[1]])**2).sum())[0]; pal.append(km/W)
            pal=np.round(np.clip(lab2rgb(np.concatenate(pal)[None])[0],0,1)*255).astype(np.uint8); np.save('out/ladypal.npy',np.unique(pal,axis=0))
        _pal=np.load('out/ladypal.npy')
    return _pal
def small(o):
    pal=palette(); PL=rgb2lab(pal[None]/255.)[0]; l,on=crisp(*shrink(o)); d=((l[...,None,:]-PL)*np.array([1,1.2,1.2]))**2; im=np.zeros((*on.shape,4),np.uint8); im[on,:3]=np.round(pal*DIM).astype(np.uint8)[d.sum(-1).argmin(-1)[on]]; im[on,3]=255; q,n=ndi.label(on,np.ones((3,3))); z=np.bincount(q.ravel()); z[0]=0; im[(z[q]<10)&on]=0; return im
if __name__=='__main__':      # the gowns alone, with their rows, to check the marks
    ims=[]
    for f in [f for f in G if 'edge' in G[f]]:
        g=gown(f); t=g['tex']; im=Image.fromarray(np.where(t[...,3:]>0,t[...,:3],np.array([90,170,110])).clip(0,255).astype(np.uint8)).resize((t.shape[1]*2,t.shape[0]*2)); d=ImageDraw.Draw(im); r=np.linspace(118,652,28); B,F=edge(g['B'],g['b'],r),edge(g['F'],g['f'],r)
        for a,b in zip(B,F): d.line([*(a*2),*(b*2)],fill=(0,0,255))
        d.line([tuple(p*2) for p in g['H']],fill=(255,255,0),width=2); ims.append(im)
    S=Image.new('RGB',(sum(i.width for i in ims),max(i.height for i in ims))); x=0
    for i in ims: S.paste(i,(x,0)); x+=i.width
    S.save('out/gowns.png'); print(S.size,palette().tolist())
