"""The captain runs: sixteen pictures from the one running picture that was sent (M2, the last figure). Same method as the buyer's run in batch-4/stride.py."""
import sys; sys.path[:0]=['/tmp/w','/tmp/new26']; ARG=sys.argv[1:]; sys.argv=['x']
from stride import *
from scipy.interpolate import CubicSpline
from conv import palette as pal_of
N_=16
def captain():
    z=np.load('/tmp/m5/src-M2-run.npz'); rgb,a=z['rgb'].astype(np.float32),z['a'].astype(np.float32); a=np.where(a>.5,a,a*.5)
    rgb=px.clean_edges(rgb,a).astype(np.float32); r_,c_=ndi.distance_transform_edt(a<.9,return_indices=True)[1]; rgb=rgb[r_,c_]; P=90
    rgb=np.pad(rgb,((P,P),(P,P),(0,0)),mode='edge'); a=np.pad(a,P); sh=a.shape; Q=lambda *p:mask(sh,[(x+P,y+P) for x,y in p]); at=lambda x,y:(x+P,y+P); y,x=np.indices(sh)
    hem=np.interp(np.arange(sh[1])-P,[0,115,120,134,150,180,205,221,232,240,340],[262,262,271,277,281,283,283,284,288,288,288])+P; below=y>hem[None]
    arm=a*Q((168,74),(174,96),(172,120),(160,134),(141,145),(118,152),(108,182),(108,245),(60,245),(60,180),(70,130),(90,112),(140,86))
    far=a*Q((259,104),(275,104),(275,120),(340,120),(340,214),(262,214),(244,196),(250,176),(261,146),(263,125))
    S0=at(152,104); arm=arm*~((np.hypot(x-S0[0],y-S0[1])>22)&((x-S0[0])*60-(y-S0[1])*38>0)); cap=a*(np.hypot(x-S0[0],y-S0[1])<30)*(x>S0[0]-12)
    front=Q((146,276),(222,276),(262,338),(258,372),(210,372),(196,350),(180,330))
    thigh=a*(front|Q((150,270),(222,270),(222,300),(160,300)))*below; shin=a*Q((196,338),(262,338),(292,462),(252,480),(244,474),(206,372)); foot=a*Q((246,474),(262,470),(286,452),(340,452),(340,505),(246,505)); 
    K=at(232,356); kn=np.hypot(x-K[0],y-K[1]); thigh=thigh*((y<K[1])|(kn<29)); shin=shin*((y>K[1])|(kn<29))
    shoe=rgb.mean(-1)<.23                       # the turn-up covers the top of the shoe
    known=(a>.95)&Q((180,110),(236,190),(226,265),(150,265),(146,170),(172,150)); back=Q((172,84),(150,96),(143,120),(141,180),(136,210),(170,214),(178,100))&~below; gone=ndi.binary_dilation(arm>0,iterations=5)
    trgb=np.where((back&gone&(cap==0))[...,None],fill(rgb,known&~gone,np.ones(sh,bool)),rgb); ta=np.maximum(np.maximum(a*~below*(arm==0)*(far==0),(back&gone).astype(np.float32)),cap)
    lrgb=fill(rgb,(a>.95)&ndi.binary_erosion(below,iterations=4)&front,np.ones(sh,bool)); 
    S,E,W=at(152,104),at(92,142),at(88,208); FS,FE=at(250,126),at(268,186); H=at(186,272); A=at(268,470); Hr=H
    cell=519/154; s=Same.__new__(Same); s.t=None; s.w,s.h=124,155; s.cell=cell; s.pal=pal_of_rgb(); s.plab=rgb2lab(s.pal[None]/255.)[0]; s.contrast,s.lift,s.calm=1.12,10,1.2; s.pad=200; s.err=0
    g=ground(rgb,a); s.at=(at(196,0)[0]-s.w/2*cell,g-154*cell)
    key=np.array([0,.12,.24,.34,.48,.62,.78,.9]); per=lambda v:CubicSpline(np.r_[key,1],np.r_[v,v[0]],bc_type='periodic')
    TH=per([32,16,-8,-26,-22,10,44,44]); FL=per([16,34,24,12,70,100,78,30]); FT=per([4,-4,-16,-46,-58,-38,-8,6]); an=lambda p,q:np.degrees(np.arctan2(q[0]-p[0],q[1]-p[1])); r1,r2=an(H,K),an(K,A); c=cell; print('rest',r1,r2)
    def limb(ph,shade,up):
        ph%=1; th,sn,ft=float(TH(ph)),float(TH(ph)-FL(ph)),float(FT(ph)); h=(H[0],H[1]-up); t1=th-r1; t2=sn-r2
        k=move(H,t1)(K); k=(k[0],k[1]-up); q=move(K,t2)(A); an_=(k[0]+q[0]-K[0],k[1]+q[1]-K[1])
        o=turn(rgb,foot,A,ft-16+min(0,sn)*.6,an_,shade); o=over(o,turn(rgb,shin,K,t2,k,shade)); return over(o,turn(lrgb,thigh,H,t1,h,shade))
    out=[]; info=[]
    for i in range(N_):
        ph=i/N_; up=c*(1.4+3.0*np.cos(4*np.pi*(ph-.43))); sw=26-30*np.cos(2*np.pi*ph); fo=18-26*np.cos(2*np.pi*(ph-.05)); fa=-26+30*np.cos(2*np.pi*ph); ff=-10+12*np.cos(2*np.pi*(ph-.05)); U=lambda p:(p[0],p[1]-up)
        z=(np.zeros_like(rgb),np.zeros_like(a))
        # the far arm bends a little at the elbow too
        ax,ay=FS[0]-FE[0],FS[1]-FE[1]; n_=np.hypot(ax,ay); t_=((x-FE[0])*ax+(y-FE[1])*ay)/n_; e=U(move(FS,fa)(FE)); z=over(z,turn(rgb,far*(x>FE[0]-6)*((y>FE[1]-24)|(x>FE[0]+22)),FE,fa+ff,e)); z=over(z,turn(rgb,far*(x<FE[0]+12),FS,fa,U(FS)))
        z=over(over(z,limb(ph+.5,.8,up)),limb(ph,1.,up)); z=over(z,turn(trgb,ta,S,0,U(S)))
        e=U(move(S,sw)(E)); ax,ay=S[0]-E[0],S[1]-E[1]; n_=np.hypot(ax,ay); t_=((x-E[0])*ax+(y-E[1])*ay)/n_
        z=over(z,turn(rgb,arm*(t_<12),E,fo+sw*.4,e)); z=over(z,turn(rgb,arm*(t_>-12),S,sw,U(S)))
        info.append(round((ground(*z)-g)/c,1)); out.append(z)
    drop=max(info)*c; s.at=(s.at[0],s.at[1]+drop); print('lowest',[float(v) for v in info]); return [s.make(*z) for z in out],s.make(rgb,a)
def pal_of_rgb():
    c=[]
    for n in ['captain','captain-leave','captain-cross','captain-raise','captain-point']: i=np.asarray(Image.open('/tmp/g5/scenarios/gala/art/'+n+'.png').convert('RGBA')); c.append(i[i[...,3]>0][:,:3])
    u,k=np.unique(np.concatenate(c),axis=0,return_counts=True); return u[k>3]
if __name__=='__main__':
    r,o=captain(); Image.fromarray(np.concatenate(r,1)).save('/tmp/m5/out/captain-run-strip.png'); sheet([[o]+r+[o]],'/tmp/m5/s-run.png',2,6)
