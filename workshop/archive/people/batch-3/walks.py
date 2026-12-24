"""Sideways walks of four frames from one picture: a step, legs passing, the other step, legs passing."""
from puppet import *; from rig0 import crossof
R={
 'dealer':dict(H=(130,322),K=(158,455),A=(200,575),
  thigh=[(92,322),(168,322),(170,370),(184,430),(188,478),(150,482),(128,440),(117,415),(103,375)],
  shin=[(126,430),(184,430),(194,505),(222,555),(206,568),(176,588),(148,500)],
  foot=[(172,562),(224,554),(276,562),(276,610),(172,610)],
  hem=[(0,322),(66,328),(150,336),(178,330),(276,330)],
  arm=[(80,98),(96,108),(105,130),(103,170),(92,205),(81,232),(75,290),(70,318),(70,374),(18,374),(20,300),(32,225),(46,170),(56,130),(66,108)],
  S=(84,125),E=(62,225),back=[(82,92),(70,125),(68,170),(72,235),(68,290),(65,326),(112,330),(116,100)],
  far=[(175,185),(250,270),(250,350),(188,350),(175,285)],FS=(130,125),bob=2,contact=(12,19)),
 'captain':dict(drop=[(0,90),(50,90),(50,118),(46,140),(0,140)],H=(97,285),K=(122,385),A=(148,478),
  thigh=[(54,285),(128,285),(134,330),(142,385),(146,405),(108,408),(97,385),(86,378),(66,335)],
  shin=[(98,372),(144,372),(150,420),(170,468),(150,486),(126,490),(108,420)],
  foot=[(122,470),(172,462),(206,472),(206,510),(122,510)],
  hem=[(0,290),(54,292),(130,294),(150,288),(206,288)],
  arm=[(60,98),(76,100),(86,125),(74,170),(62,205),(58,262),(57,312),(26,312),(22,270),(18,190),(26,140),(38,112),(48,102)],
  S=(62,115),E=(46,205),back=[(66,80),(50,110),(46,160),(50,215),(50,290),(95,292),(95,90)],
  far=[(144,190),(188,235),(188,280),(160,280),(144,250)],FS=(100,110),bob=2,contact=(14,16)),
 'valet':dict(H=(108,275),K=(130,420),A=(166,565),
  thigh=[(56,268),(154,268),(150,330),(143,365),(152,400),(160,450),(118,452),(100,415),(88,390),(66,340)],
  shin=[(110,405),(156,405),(166,470),(190,570),(148,588),(134,520)],
  foot=[(146,572),(190,566),(242,570),(242,620),(146,620)],
  hem=[(0,270),(60,268),(128,288),(150,274),(242,274)],
  arm=[(56,108),(80,118),(82,150),(72,190),(60,220),(52,285),(50,374),(10,374),(8,300),(14,230),(28,160),(40,122)],
  S=(60,135),E=(38,225),back=[(70,95),(54,125),(52,180),(58,225),(56,268),(100,272),(105,95)],
  cloth=[(78,140),(150,140),(150,262),(78,262)],far=[(150,112),(168,112),(186,210),(222,300),(222,355),(170,355),(158,290)],FS=(150,130),bob=2,contact=(9,14)),
}
R['concierge']=dict(carries=[(7,9),(14,18),(7,9)],H=(128,395),K=(176,500),A=(214,602),
  thigh=[(85,395),(182,395),(193,430),(207,500),(160,505),(128,446),(105,435)],
  shin=[(152,482),(204,482),(222,560),(242,602),(196,618),(175,560)],
  foot=[(188,602),(240,592),(295,600),(295,652),(188,652)],
  hem=[(0,410),(60,410),(75,419),(180,419),(200,415),(295,410)],
  arm=[(74,112),(94,118),(100,160),(92,220),(82,300),(77,335),(76,376),(65,398),(30,398),(30,300),(36,200),(56,145),(64,122)],
  S=(80,135),E=(60,235),back=[(88,110),(72,150),(68,220),(68,300),(62,408),(110,416),(105,110)],
  far=[(184,200),(215,220),(255,315),(255,372),(205,372),(184,300)],FS=(165,150),bob=1,redo=22,drop=[(0,90),(72,90),(72,150),(66,190),(0,190)],contact=(13,20),rear=(-33,-50,-22),cloth=[(122,130),(172,130),(172,400),(112,400),(112,250)])
NAMES={'concierge':['concierge','concierge-cross','concierge-leave','concierge-talk','concierge-reach']}
def pieces(w):
    rgb,a=crossof(w); d=R[w]; rgb=px.clean_edges(rgb,a).astype(np.float32); P=60
    far_out,(r_,c_)=ndi.distance_transform_edt(a<.9,return_indices=True); rgb=rgb[r_,c_]     # no backdrop left round the pieces
    rgb=np.pad(rgb,((P,P),(P,P),(0,0)),mode='edge'); a=np.pad(a,P); q=lambda pts:[(x+P,y+P) for x,y in pts]; sh=a.shape; m={k:mask(sh,q(d[k])) for k in('thigh','shin','foot','arm','back','far')}
    y,x=np.indices(sh); hx,hy=zip(*q(d['hem'])); below=y>np.interp(np.arange(sh[1]),hx,hy)[None]
    ys_,xs_=np.indices(sh); m['arm']&=(ys_>d['S'][1]+P)|(np.hypot(xs_-d['S'][0]-P,ys_-d['S'][1]-P)<d.get('cap',23))
    for k in('thigh','shin','foot'): m[k]&=~ndi.binary_dilation(m['arm'],iterations=5)
    kn=np.hypot(xs_-P-d['K'][0],ys_-P-d['K'][1])<d.get('knee',27); m['thigh']&=(ys_<d['K'][1]+P)|kn; m['shin']&=(ys_>d['K'][1]+P)|kn      # round knees
    arm=a*m['arm']; far=a*m['far']; tor=a*~below*~m['far']
    known=(a>.95)&~ndi.binary_dilation(m['arm'],iterations=d.get('shadow',14))&~below&~m['far']; want=m['back']&~below
    known&=mask(sh,q(d['cloth'])) if 'cloth' in d else True
    tor=tor*~mask(sh,q(d['drop'])) if 'drop' in d else tor
    trgb=np.where(((want|m['arm'])&ndi.binary_dilation(m['arm'],iterations=d.get('redo',7)))[...,None],fill(rgb,known,np.ones(sh,bool)),rgb); ta=np.maximum(tor*(~m['arm']),want.astype(np.float32))
    J={k:(d[k][0]+P,d[k][1]+P) for k in('H','K','A','S','E','FS')}
    lrgb=fill(rgb,(a>.95)&ndi.binary_erosion(below,iterations=3)&~ndi.binary_dilation(m['arm'],iterations=5),m['thigh']&~ndi.binary_erosion(below,iterations=3))
    return dict(lrgb=lrgb,rgb=rgb,a=a,P=P,J=J,m=m,arm=arm,far=far,torso=(trgb,ta),below=below)
def leg(p,t,s,f,shade,lift=(0,0),long=1.):
    J=p['J']; rgb,a=p['rgb'],p['a']; H=(J['H'][0]+lift[0],J['H'][1]+lift[1])
    st=lambda pt,o:(o[0]+(pt[0]-o[0]),o[1]+(pt[1]-o[1])*long)
    K=st(move(J['H'],t)(J['K']),J['H']); K=(K[0]+lift[0],K[1]+lift[1])
    k=move(J['K'],s)(J['A']); A=(K[0]+k[0]-J['K'][0],K[1]+(k[1]-J['K'][1])*long)
    out=turn(rgb,a*p['m']['foot'],J['A'],f,A,shade); out=over(out,turn(rgb,a*p['m']['shin'],J['K'],s,K,shade,long)); return over(out,turn(p['lrgb'],a*p['m']['thigh'],J['H'],t,H,shade,long))
def figure(p,near,far,arm,fore,fararm,up):
    J=p['J']; z=(np.zeros_like(p['rgb']),np.zeros_like(p['a'])); L=(0,-up)
    if fararm is not None: z=over(z,turn(p['rgb'],p['far'],J['FS'],fararm,(J['FS'][0],J['FS'][1]-up)))
    z=over(z,leg(p,*far,.80,L)); z=over(z,leg(p,*near,1.,L)); z=over(z,turn(*p['torso'],J['S'],0,(J['S'][0],J['S'][1]-up)))
    m=p['m']['arm']; y,x=np.indices(m.shape); ax,ay=J['S'][0]-J['E'][0],J['S'][1]-J['E'][1]; n=np.hypot(ax,ay); t=((x-J['E'][0])*ax+(y-J['E'][1])*ay)/n
    S=(J['S'][0],J['S'][1]-up); E=move(J['S'],arm)(J['E']); E=(E[0],E[1]-up)
    z=over(z,turn(p['rgb'],p['arm']*(t<9),J['E'],fore,E)); return over(z,turn(p['rgb'],p['arm']*(t>-9),J['S'],arm,S))
def ground(rgb,a): return np.nonzero((a>.5).any(1))[0].max()
def walk(w):
    p=pieces(w); d=R[w]; P=p['P']; t=art(w+'-cross'); r0,a0=crossof(w); s=same(w+'-cross',r0,a0,t,palette_of(*NAMES.get(w,[w+'-cross']))); g=ground(p['rgb'],p['a']); like=close(s.make(r0,a0),t); ct,cs=d['contact']
    up=d['bob']*s.cell; F=[(t,)]
    def frame(near,far,arm,fore,fararm,up):
        rgb,a=figure(p,near,far,arm,fore,fararm,up); e=ground(rgb,a)-g
        if e>2: rgb,a=figure(p,near,far,arm,fore,fararm,up+e); e=ground(rgb,a)-g
        m=s.make(rgb[P:-P,P:-P] if False else rgb,a) if False else None
        s.at=(s.at0[0]+P,s.at0[1]+P); m=s.make(rgb,a); return m,e
    s.at0=s.at; D=d.get('deep',-40)
    out=[t]; info=[]
    for q in ([(-ct,-cs-1,0),(4,-cs-34,-34),20,24,-22,up],[d.get('rear',(-ct*2.6,-cs*2.35,-24)),(0,0,0),*d.get('ahead',(38,50)),None,0],[(4,-cs-34,-34),(-ct,-cs-1,0),24,32,None,up]):
        if d.get('carries'): q=[*q[:2],*d['carries'][len(info)],0,q[5]]      # something is in the hand further away, so that arm keeps still
        m,e=frame(*q); out.append(m); info.append(round(float(e),1))
    print(w,like,'feet below ground by',info,'px, cell %.2f'%s.cell); return out
def run():
    """The buyer runs: the case swings, one knee drives forward, then the legs swap."""
    rgb,a=crossof('buyer'); r0,a0=rgb,a; rgb=px.clean_edges(rgb,a).astype(np.float32); P=60; (r_,c_)=ndi.distance_transform_edt(a<.9,return_indices=True)[1]; rgb=rgb[r_,c_]
    rgb=np.pad(rgb,((P,P),(P,P),(0,0)),mode='edge'); a=np.pad(a,P); sh=a.shape; Q=lambda *pts:mask(sh,[(x+P,y+P) for x,y in pts]); at=lambda x,y:(x+P,y+P)
    a=a*~Q((209,425),(240,425),(240,480),(209,480))*~Q((5,165),(22,165),(22,203),(5,203)); y,x=np.indices(sh)
    hem=np.interp(np.arange(sh[1])-P,[0,84,106,122,136,142,148,156,164,240],[247,247,248,236,204,215,250,257,250,250])+P; below=y>hem[None]
    case=a*Q((0,206),(38,210),(62,216),(66,220),(92,238),(80,306),(50,306),(0,280)); arm=a*Q((82,64),(92,80),(92,112),(80,124),(62,140),(59,160),(63,190),(66,216),(36,216),(28,190),(28,120),(60,85))*(case==0)
    far=a*Q((184,75),(205,80),(235,150),(235,195),(186,195),(186,150)); up_=((far>0)&(y>P+138))
    thighF=a*Q((112,250),(152,245),(163,330),(165,370),(122,345),(118,320))*below; shinF=a*Q((118,325),(164,340),(180,428),(148,442),(140,425))*below; footF=a*Q((142,428),(172,420),(212,432),(212,472),(142,472))
    kn=np.hypot(x-P-143,y-P-338); thighF=thighF*((y<P+338)|(kn<19)); shinF=shinF*((y>P+338)|(kn<19))
    rear=a*Q((84,247),(108,248),(124,322),(118,342),(40,374),(40,412),(14,412),(14,336),(36,336),(90,306))*(case==0)
    known=(a>.95)&Q((96,90),(150,90),(140,200),(100,235),(94,180)); back=Q((82,70),(80,125),(80,170),(76,212),(80,240),(92,247),(110,247),(112,100))&~below; gone=ndi.binary_dilation((arm+case)>0,iterations=5)
    trgb=np.where(((back|(arm>0))&gone)[...,None],fill(rgb,known,np.ones(sh,bool)),rgb); ta=np.maximum(a*~below*(arm==0)*(case==0)*(far==0),back.astype(np.float32))
    lrgb=fill(rgb,(a>.95)&ndi.binary_erosion(below,iterations=3)&(case==0),np.ones(sh,bool)); ta0=ta
    S,E,W=at(84,90),at(46,150),at(50,205); Hf,K,A=at(134,235),at(144,335),at(160,432); Hr=at(118,250); FS=at(190,90)
    t=art('buyer-cross'); s=same('buyer-cross',r0,a0,t,palette_of('buyer-cross')); like=close(s.make(r0,a0),t); s.at=(s.at[0]+P,s.at[1]+P); g=ground(rgb,a); out=[t]; info=[]
    def straight(H,th,sh_,ft,shade):
        k=move(Hf,th)(K); k=(k[0]+H[0]-Hf[0],k[1]+H[1]-Hf[1]); q=move(K,sh_)(A); an=(k[0]+q[0]-K[0],k[1]+q[1]-K[1]); z=turn(rgb,footF,A,ft,an,shade); z=over(z,turn(rgb,shinF,K,sh_,k,shade)); return over(z,turn(lrgb,thighF,Hf,th,H,shade))
    for near,nfar,sw,fo,hang,fa,up in (((26,-52,-40),(-8,-8,-6),18,10,6,-25,3),('rear',(0,0,0),36,46,14,-38,0),((-8,-8,-6),(26,-52,-40),18,16,6,-25,3)):
        U=lambda p:(p[0],p[1]-up*s.cell); z=(np.zeros_like(rgb),np.zeros_like(a))
        if fa is not None: z=over(z,turn(rgb,far,FS,fa,U(FS)))
        z=over(z,straight(U(Hf),*nfar,.8))
        z=over(z,turn(lrgb,rear,Hr,0,U(Hr))) if near=='rear' else over(z,straight(U(Hr if False else Hf),*near,1.))
        e=U(move(S,sw)(E)); w=move(E,fo)(W); w=(w[0]+e[0]-E[0],w[1]+e[1]-E[1]); z=over(z,turn(trgb,ta,S,0,U(S)))
        n=np.hypot(S[0]-E[0],S[1]-E[1]); tt=((x-E[0])*(S[0]-E[0])+(y-E[1])*(S[1]-E[1]))/n
        z=over(z,turn(rgb,case,W,hang,w)); z=over(z,turn(rgb,arm*(tt<9),E,fo,e)); z=over(z,turn(rgb,arm*(tt>-9),S,sw,U(S)))
        info.append(int(ground(*z)-g)); out.append(s.make(*z))
    print('buyer',like,'feet below ground by',info,'cell %.2f'%s.cell); return out
if __name__=='__main__':
    import sys; rows=[run() if w=='buyer' else walk(w) for w in sys.argv[1:]]
    W=sum(max(r[0].shape[1] for r in rows) for _ in range(4))+0; H=sum(r[0].shape[0] for r in rows); s=Image.new('RGBA',(W,H),(120,130,120,255)); y=0
    for r in rows:
        for i,f in enumerate(r): im=Image.fromarray(f); s.paste(im,(i*W//4,y),im)
        y+=r[0].shape[0]
    from legs import save,strip
    for w,r in zip(sys.argv[1:],rows): save(strip(r),w+'-cross')
    s.resize((s.width*4,s.height*4),0).convert('RGB').save('/tmp/new26/y3.png'); print(s.size)
