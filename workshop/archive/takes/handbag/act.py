"""What the baroness does, picture by picture. World metres; she faces left (falling z)."""
import json,sys,numpy as np
import lady; from lady import *; from plan import *; import baroness
dog=json.load(open('out/dog.json')); collar=np.array(dog['collar'],float)
END=188; T=np.arange(END+1); sm=lambda k:np.clip(k,0,1)**2*(3-2*np.clip(k,0,1))
# the steps: she is drawn in front of the step that her lower foot is on, and rises as each leg stretches
rx=keys({0:(GAP,),28:(GAP,),31:(-62.12,),38.4:(-62.12,),40.3:(-62.50,),41:(-62.55,),43.2:(-62.56,),44.8:(-62.90,),45.5:(-62.94,),46.8:(-62.945,),49:(-63.35,),51:(-63.62,),53:(PLANE,),142:(PLANE,),156:(-63.45,),166:(-63.12,),END:(-63.12,)}); ry=keys({0:(0,),36.6:(0,),40.2:(.30,),42:(.355,),44.4:(.64,),46.2:(.70,),49:(1,),END:(1,)})
UP=1/3.
def spine(lean,bow):
    """From hip to shoulder, metres, forward and up."""
    a,b=np.radians(lean),np.radians(bow); up=lambda x:np.array([np.sin(x),np.cos(x)]); p=lambda n:n/PPM
    waist=up(a)*p(YH-250); chest=waist+up(a+b/2)*p(75); neck=chest+up(a+b)*p(57); return chest+(neck-chest)*(29/57.)-np.array([np.cos(a+b),-np.sin(a+b)])*p(15)
ARM=(np.hypot(*(E-S))+np.hypot(*(F-E)))/PPM
# --- hips and back while she leads herself (before the grab, after the fall): z, height above the root, lean, bow, head
hips=keys({0:(20.95,.50,2,4,-4),4:(20.95,.50,2,4,-6),6:(20.88,.52,14,6,-14),8:(20.62,.70,30,12,-22),11:(20.05,.84,16,14,-18),14:(19.45,.84,-10,12,2),18:(18.85,.83,-16,12,6),23:(18.25,.83,-14,12,4),
 27:(17.80,.83,-10,12,2),31:(17.42,.84,4,12,-6),35:(17.12,.82,24,14,-22),38:(16.94,.82,32,14,-30),42:(16.70,.83,28,14,-26),46:(16.45,.84,24,12,-20),49:(16.28,.84,18,10,-14),52:(16.16,.83,6,10,-6)})
tuglean=keys({46:(20,12,-18,.36,0),50:(12,12,-12,.37,0),52:(4,12,-6,.38,0),56:(-14,10,6,.37,0),60:(-10,14,0,.36,0),66:(-6,16,-6,.36,0),70:(-15,8,6,.35,0),75:(-25,4,15,.32,0),80:(-33,4,21,.29,0),84:(-24,8,11,.32,0),93:(-22,8,9,.33,0),98:(-28,6,13,.31,0),103:(-34,4,19,.29,0),104:(-35,4,20,.29,0)})   # lean, bow, head, how far her shoulder is above her hands
after=keys({104:(0,0,-35,4,20),105:(.02,-.01,-37,4,22),106:(.07,-.03,-39,5,25),107:(.14,-.08,-39,7,27),108:(.23,-.17,-37,9,27),109:(.33,-.31,-34,11,25),110:(.43,-.50,-30,13,22),111:(.525,-.725,-25,14,18),112:(.595,-.735,-15,20,20),113:(.64,-.712,-9,18,8),114:(.67,-.735,-8,15,0),115:(.685,-.74,-10,14,-3),117:(.69,-.74,-11,14,-2),
 124:(.69,-.74,-2,14,-6),134:(.67,-.74,2,14,-8),142:(.60,-.56,24,18,-24),150:(.42,-.22,30,14,-24),156:(.28,-.03,12,10,-12),160:(.20,0,6,8,-8)})
run0,runv=160,2.4
def in_tug(t):
    lean,bow,head,rise,_=tuglean(t); w=np.interp(t,[83,85,91,94],[0,1,1,0]); lean=lean+3.5*w*np.sin((t-84)*2*np.pi/3+1); head=head+6*w*np.sin((t-84)*2*np.pi/3+2.2)
    q=max(t,52); H=grips(q)[1]; B=heavy(1,q); ext=ARM*(.86+.075*np.clip((t-52)/4,0,1)); sh=np.array([B[2]+np.sqrt(ext**2-rise**2),B[1]-1+rise])
    d=sh-np.array([H[2],H[1]-1]); n=np.hypot(*d); sh=sh-d*(1-np.clip(n,ARM*.80,ARM*.988)/n)      # the arms take up the jolts, as far as they reach
    s=spine(lean,bow); return np.array([sh[0]+s[0],sh[1]-s[1],lean,bow,head])
def hip_path():
    out={}
    for t in T:
        if t<=RIP: k=sm((t-45)/7.); out[t]=hips(t)*(1-k)+in_tug(t)*k if k>0 else hips(t)
    for t in T:
        if t>RIP:
            h=out[RIP]; v=after(t); z=h[0]+v[0]; y=h[1]+v[1]; k=sm((t-138)/18); y=max(y,.055 if t<138 else 0)+(.86-h[1])*k
            if t>run0: k=t-run0; z=h[0]+after(run0)[0]-(k*k/2/6 if k<6 else 3+(k-6))*runv/12; y=.86+.02*np.sin((t-run0)*2*np.pi/3)
            out[t]=np.array([z,y,*(v[2:] if t<=run0 else v[2:]+(np.array([14,8,-10])-v[2:])*sm((t-run0)/6.))])
    return np.array([out[t] for t in T])
HIP=hip_path()
def hands_before(t):
    """Both hands on the leash, towards the collar."""
    s=spine(HIP[t,2],HIP[t,3]); sh=np.array([HIP[t,0]-s[0],HIP[t,1]+s[1]+ry(t)[0]]); c=collar[min(t,51)]; d=np.array([c[2],c[1]])-sh; d/=np.hypot(*d)
    pull=keys({0:(.45,.35),4:(.5,.3),6:(.9,.1),9:(1,.0),16:(.97,0),22:(.98,0),28:(.97,0),34:(.98,.0),40:(.95,.05),46:(.8,.1),52:(.8,.1)})(t); p=sh+d*ARM*.97*pull[0]+np.array([0,-1])*pull[1]*.5
    if t>=45:   # lets go and reaches for the handles
        k=sm((t-45)/7.); H=grips(52)[1]; p=p+(np.array([H[2],H[1]])-p)*k
    return p
LEASH=1.5
def tighten():
    """Moves her along so that the leash is straight while the dog drags her, never backwards."""
    from scipy.ndimage import gaussian_filter1d
    was=HIP[:,0].copy()
    for _ in range(8):
        want=HIP[:,0].copy()
        for t in range(0,40):
            c=collar[t]; h=hands_before(t); flat=(c[0]-rx(t)[0])**2+(c[1]-h[1])**2; want[t]+=c[2]+np.sqrt(max(LEASH**2-flat,.2))-h[0]
        want[:8]=want[8]+.06; k=np.interp(T,[0,35,46],[1,1,0]); want=want*k+was*(1-k); want=np.minimum.accumulate(want[:52]); HIP[:46,0]=gaussian_filter1d(want,2.4,mode='nearest')[:46]
tighten(); soft=keys({24:(0,),27:(1,),43:(1,),47:(0,)}); road=keys({24:(18.64,),26:(18.41,),28:(18.08,),30:(17.70,),32:(17.32,),34:(17.0,),36:(16.79,),38:(16.66,),40:(16.57,),43:(16.49,),47:(16.38,)})
for t in range(24,48): HIP[t,0]+=(road(t)[0]-HIP[t,0])*soft(t)[0]
from scipy.ndimage import gaussian_filter1d as _soft
_k=np.interp(T,[38,41,52,55],[0,1,1,0]); HIP[:,0]+=(_soft(HIP[:,0],2.2)-HIP[:,0])*_k      # one flowing way up the steps and on to the handles
hz=lambda t:np.interp(t,T,HIP[:,0])
# --- feet: planted places (from, to, z, y), and a swing between them. y counts from the ground of the hall
def walk(*steps): return [(a,b,hz((a+b)/2.)-ahead,y) for a,b,ahead,y in steps]
G=lambda a,b,o,m=None:(a,b,hz((a+b)/2. if m is None else m)-o,1)
near=[(0,7,hz(0)-.43,0)]+walk((10.4,14.2,.18,0),(17.3,21,.26,0),(24.5,28,.20,0),(31,34,.06,0),(37.8,42,.10,UP),(46.2,48,.16,1))+[G(51,57,.24),G(59,64,.20),G(67,72,.22),G(75,95,.40),G(98,104,.42)]
far=[(0,9,hz(0)-.49,0)]+walk((13.9,17.5,.24,0),(20.8,24.7,.26,0),(27.8,31.2,.10,0),(33.8,37.6,.12,0),(42,46.2,.10,2*UP),(49.6,52,.04,1))+[G(54.5,60,.06),G(63,68,.02),G(71,79,.10),G(82,100,.16),G(103,104,.16)]
def foot(plants,t,air=.10):
    for i,(a,b,z,y) in enumerate(plants):
        if a<=t<=b: return z,y,0
        if t<a:
            _,b0,z0,y0=plants[i-1]; k=(t-b0)/(a-b0); e=sm(k); return z0+(z-z0)*e,y0+(y-y0)*sm((k-.18)/.62)+np.sin(np.pi*k)*(air if y==y0 else .07),28*np.sin(2*np.pi*k)*(.8 if k<.5 else .5)
    return plants[-1][2],plants[-1][3],0
# hands after the rip, from her shoulder: forward and up
handA=keys({105:(.40,.03),106:(.36,.20),107:(.34,.36),108:(.33,.43),109:(.36,.40),110:(.41,.26),111:(.45,.10),112:(.42,-.16),113:(.40,-.22),115:(.42,-.15),118:(.38,-.08),124:(.37,-.08),127:(.48,.02),130:(.52,.05),135:(.52,.04),139:(.44,-.08),146:(.40,-.24),152:(.38,-.24),160:(.44,-.16)})
handB=keys({105:(.40,.04),106:(.42,.20),107:(.44,.31),108:(.45,.27),109:(.38,.06),110:(.20,-.26),111:(-.08,-.45),112:(-.24,-.45),113:(-.30,-.42),114:(-.30,-.41),138:(-.30,-.41),142:(-.16,-.46),148:(.02,-.50),154:(.04,-.52),160:(-.02,-.52)})
def pose(t):
    z,y,lean,bow,head=HIP[t]; root=ry(t)[0]; L=lambda p:(z-p[0],p[1]-root); q=dict(hip=(0,y),lean=lean,bow=bow,head=head,elbow=1,elbow2=1,ground=None)
    if t<=52: h=hands_before(t); q['hand']=L(h); q['hand2']=L(h+np.array([-.03,.02]))
    elif t<=RIP: H=grips(t)[1]; q['hand']=L((H[2],H[1])); q['hand2']=L((H[2]-.03,H[1]+.03))
    else:
        o=spine(lean,bow)+np.array([0,y]); q['hand2']=tuple(o+handA(t)); q['hand']=tuple(o+handB(t)); q['holds']='hand2'; q['elbow']=-1 if 111<=t<=140 else 1
        if t>run0: w=np.sin((t-run0)*np.pi/3); q['hand2']=tuple(o+np.array((.40+.07*w,-.17+.03*w))); q['hand']=tuple(o+np.array((-.06-.26*w,-.44+.08*abs(w)))); k_=sm((t-run0)/4); q['hand']=tuple(np.array(q['hand'])*k_+(o+handB(run0))*(1-k_))
    if t<=RIP:
        for k,pl in(('near',near),('far',far)): fz,fy,pt=foot(pl,t); q[k]=(z-fz,fy-root,pt)
    elif t<=140:
        k=sm((t-104)/7.); k2=keys({104:0,106:.02,108:.08,110:.19,111:.23,112:.21,113:.10,114:0,115:.015,116:0,140:0})(t); n0,f0=foot(near,104),foot(far,104)
        a=np.array([z-n0[0],0,0]); b=np.array([z-f0[0],0,0]); q['near']=tuple(a*(1-k)+np.array([.585,.03,-52])*k+np.array([0,k2,0])); q['far']=tuple(b*(1-k)+np.array([.635,.045,-46])*k+np.array([0,k2*1.3,0]))
        if t>=124: w=np.sin((t-124)*.9)*.02*sm((t-124)/3); q['near']=(q['near'][0],q['near'][1]+max(w,0),q['near'][2])
    elif t<=run0:
        k=sm((t-140)/12.); q['near']=tuple(np.array([.585,.03,-52])*(1-k)+np.array([.10,0,0])*k); q['far']=tuple(np.array([.635,.045,-46])*(1-k)+np.array([-.12,.0,14])*k)
    else:
        P=6; v=runv/12*P*min(1,(t-run0)/5)
        for k,o in(('near',0),('far',3)):
            u=((t-run0+o)%P)/P
            if u<=.5: q[k]=(v*(.25-u)+.02,0,0 if u<.4 else 26)
            else: e=(u-.5)*2; q[k]=(-v*.25+v*.5*sm(e)+.02,np.sin(np.pi*e)*.16,34*(1-e)-16*e)
    if t>=105 and t<160: q['talk']=1
    if 4<=t<13 or 23<=t<34 or 84<=t<94: q['talk']=1
    f=np.array([.5*np.clip(-(HIP[min(t+1,END),0]-HIP[max(t-1,0),0])*6-.3,-.6,1),0]); q['train']=(-.16*max(f[0],0)*1.0,.04*max(f[0],0)); 
    if 34<=t<=50: q['train']=(q['train'][0]*.4,0)
    if 108<=t<=150: q['ground']=0
    return q
W,HH=216,176; OX,OY=108,168
SMALL,END0=8,END
def drape(poses,at,ground,tune=(1.2,1.1,.72,.5,.34),radii=(.104,.060,.038)):
    """The skirt in every picture. poses: hers, at: her place (forward, up) in the room, ground: how high the floor under her hem is."""
    import ctypes; L=ctypes.CDLL('./cloth.so'); D=ctypes.POINTER(ctypes.c_double); sk=[draw(q,(W,HH),(OX,OY),want='skeleton') for q in poses]; at=np.array(at,float)
    pins=np.array([k[0] for k in sk])+at[:,None]; joints=np.array([k[1] for k in sk])+at[:,None]; n=SKIRT.shape[1]; out=np.zeros((len(poses),2,n,2)); c=lambda a:np.ascontiguousarray(a,float).ctypes.data_as(D)
    a=[pins,joints,np.array(ground,float),SKIRT,out,np.array(radii,float),np.array(tune,float)]; a=[np.ascontiguousarray(v) for v in a]
    L.cloth(len(poses),n,c(a[0]),c(a[1]),c(a[2]),c(a[3]),a[4].ctypes.data_as(D),24,30,ctypes.c_double(12),c(a[5]),c(a[6])); return a[4]-at[:,None,None]
low=keys({0:(0,),37.6:(0,),39.6:(UP,),42:(UP,),44:(2*UP,),46.2:(2*UP,),48.2:(1,),END:(1,)})      # the step her lower foot is on
POSES=[pose(t) for t in T]; GROUND=[low(t)[0] for t in T]
CLOTH=drape(POSES,[(-HIP[t,0],ry(t)[0]) for t in T],GROUND)
for q,c in zip(POSES,CLOTH): q['cloth']=c
def look(t):
    """Which of Cashus's pictures she is made of. The gown and the face change only with what she does."""
    g='B2-1' if t<35 else 'B2-2' if t<=47 else 'B2-1' if t<52 else 'B2-3' if t<73 else 'B2-4' if t<106 else 'B2-5' if t<112 else 'B3-1' if t<141 else 'B2-3' if t<153 else 'B2-1'
    h=next(f for a,f in((160,'B3-4'),(140,'B3-3'),(125,'B3-2'),(113,'B3-1'),(105,'B2-5'),(94,'B2-4'),(84,'B2-3'),(74,'B2-4'),(68,'B2-3'),(62,'B2-4'),(52,'B2-3'),(35,'B2-2'),(22,'B2-1'),(19,'B2-4'),(16,'B2-1'),(12,'B2-4'),(0,'B2-1')) if t>=a)
    b='B3-1' if 106<=t<112 else 'B3-4' if t>=141 else g
    return dict(gown=g,bust=b,head=h,far='B2-1',near='B2-1' if t<106 else 'B2-5' if t<110 else 'B3-1' if t<142 else 'B3-4',twist=0)
def picture(t):
    q=dict(POSES[t],floor=GROUND[t]-ry(t)[0]); return baroness.small(baroness.draw(q,look(t),(W,HH),(OX,OY),lady.draw(q,(W,HH),(OX,OY),want='grid')))[:,::-1]
def bake():
    from PIL import Image
    ims=[]; out={'at':[],'picture':[],'hand':[],'yaw':[]}
    from multiprocessing import get_context
    with get_context('fork').Pool() as p: ims=p.map(picture,T,8)
    for t in T:
        q=POSES[t]; out['at'].append([round(float(v),4) for v in(rx(t)[0],ry(t)[0]-(HH-OY)/DENS,HIP[t,0])]); out['picture'].append(int(t)); out['yaw'].append(270)
        h=q[q.get('holds','hand')]; out['hand'].append([round(float(v),4) for v in(rx(t)[0],h[1]+ry(t)[0],HIP[t,0]-h[0])])
    cols=18; rows=-(-len(ims)//cols); g=np.zeros((rows*HH,cols*W,4),np.uint8)
    for i,im in enumerate(ims): r,c=divmod(i,cols); g[r*HH:r*HH+HH,c*W:c*W+W]=im
    im=Image.fromarray(g); im.save('out/lady.png'); out['strip']={'frames':len(ims),'rows':rows,'size':[W/DENS,HH/DENS]}; json.dump(out,open('out/lady.json','w')); return ims
def sheet(ims,a,b,name,cols=6,step=1):
    from PIL import Image,ImageDraw
    fr=list(range(a,b,step)); rows=-(-len(fr)//cols); S=2; o=Image.new('RGB',(cols*W*S*3//4,rows*HH*S*3//4),(125,115,118)); d=ImageDraw.Draw(o)
    for i,t in enumerate(fr):
        r,c=divmod(i,cols); im=Image.fromarray(ims[t]).resize((W*3//2,HH*3//2),0); x,y=c*W*3//2,r*HH*3//2; d.rectangle((x,y+OY*3//2,x+W*3//2,y+HH*3//2),fill=(90,65,50))
        for m in np.arange(-3,3): 
            zz=np.floor(HIP[t,0]*2)/2+m*.5; px=x+(OX+(zz-HIP[t,0])*DENS)*1.5
            if x<px<x+W*1.5: d.line((px,y+OY*3//2,px,y+OY*3//2+6),fill=(230,210,160))
        o.paste(im,(x,y),im); d.text((x+4,y+3),str(t),fill='white')
    o.save(name)
if __name__=='__main__':
    print('leash',[round(float(np.hypot(np.hypot(collar[t][0]-rx(t)[0],collar[t][1]-hands_before(t)[1]),collar[t][2]-hands_before(t)[0])),2) for t in range(0,47,2)]); print('speed',[round(float(v),1) for v in -np.diff(HIP[:52,0])*12])
    if 'quick' in sys.argv: sys.exit()
    if len(sys.argv)>2:      # act.py from to step: only looks
        from multiprocessing import get_context
        a_,b_,s_=(int(v) for v in sys.argv[1:4]); fr=list(range(a_,b_,s_)); ims={}
        with get_context('fork').Pool() as p: ims=dict(zip(fr,p.map(picture,fr,4)))
        sheet(ims,a_,b_,'out/look.png',6,s_); sys.exit()
    ims=bake(); sheet(ims,0,36,'out/l1.png'); sheet(ims,36,72,'out/l2.png'); sheet(ims,72,108,'out/l3.png'); sheet(ims,104,140,'out/l4.png'); sheet(ims,140,188,'out/l5.png',6,2)
