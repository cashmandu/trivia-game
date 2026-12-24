from lib import *
import random
S=math.sin;C=math.cos
steel=mat("#7d8694",.5,.1);dark=mat("#3a3f49",.4);conc=mat("#6b6f76",.05,speckle=["#6b6f76","#757a81","#5f636a"],grain=.05)
rust=mat("#5a4a40",.3,speckle=["#5a4a40","#64534a","#4c423c","#5a4a40","#66473a","#54483f"],grain=.07)
rustL=mat("#6e5a4c",.35,speckle=["#6e5a4c","#7a6354","#78553f","#655449"],grain=.05)
redp=mat("#c23a34",.3);whitep=mat("#e8e6e0",.3)
def bar(m,n,mt,a,b,r=.03,k=4): m.add(n,mt,tube=[[*a,2*r],[*b,2*r]],round=k,steps=1)
# port gate
def fence(m,x0,x1,lean=0):
    n=round((x1-x0)/.4)
    for i in range(n+1):
        x=lerp(x0,x1,i/n);bar(m,"wire",steel,(x,.05,0),(x,2.55,lean),.018,3)
    for y in(.12,1.3,2.5): bar(m,"rail",steel,(x0,y,lean*y/2.55),(x1,y,lean*y/2.55),.022)
    for y in(2.72,2.86,3.0): bar(m,"barbed wire",dark,(x0,y,-(y-2.55)*.5+lean),(x1,y,-(y-2.55)*.5+lean),.009,3)
def leaf(m,s,bend):
    # a gate leaf from the post (s*4.1) to the middle; bend(u,y) gives the point for u 0 to 1 along it
    P=lambda u,y:bend(u,y)
    us=[0,.25,.5,.75,1]
    def path(n,mt,pts,r,k=4): m.add(n,mt,tube=[[*p,2*r] for p in pts],round=k,steps=1)
    for y in(.15,1.6,3.1): path("rail",steel,[P(u,y) for u in us],.04)
    for u in(0,1): path("stile",steel,[P(u,y) for y in(.15,1.6,3.1)],.045)
    for i in range(1,11):
        u=i/11;path("bar",steel,[P(u,y) for y in(.15,1.6,3.1)],.024,3)
    path("brace",steel,[P(0,.15),P(.5,1.6),P(1,3.1)],.025);path("brace",steel,[P(0,3.1),P(.5,1.6),P(1,.15)],.025)
def barrier(m,s,pts):
    for i in range(len(pts)-1): bar(m,"barrier arm",redp if i%2==0 else whitep,pts[i],pts[i+1],.06,6)
def port(name,about,broken):
    m=Model(name,about);R=random.Random(3)
    for s in(-1,1):
        x=s*4.2;m.box("gate post",steel,x-.13,x+.13,0,3.7,-.13,.13);m.box("cap",dark,x-.17,x+.17,3.7,3.78,-.17,.17);m.box("foot",conc,x-.3,x+.3,0,.18,-.3,.3)
        a,b=sorted((s*4.35,s*8.9));fence(m,a,b,.0)
        m.box("bollard",dark,s*4.62-.17,s*4.62+.17,0,1.1,-.78,-.44);m.box("bollard band",whitep,s*4.62-.175,s*4.62+.175,.75,.9,-.785,-.435)
        if not broken:
            leaf(m,s,lambda u,y,s=s:(s*(4.05-u*4.0),y,0))
            barrier(m,s,[(s*lerp(4.5,.25,i/8),.98,-.61) for i in range(9)])
        else:
            # pushed open to the north, the free end torn and curled
            def bend(u,y,s=s):
                w=.16*S(u*9+y*3+s)*u
                return (s*(4.05-2.5*u+.5*u*u*(y/3.1))+w*.6,max(.05,y-.55*u*u*(1.2-.5*y/3.1)+w),1.6*u*u+.5*u*(y/3.1)-1.2*u*(1-u)+w)
            leaf(m,s,bend)
            barrier(m,s,[(s*lerp(4.5,1.5,i/6),.98-.92*(i/6)**.8,-.61+.18*S(i*1.3)) for i in range(7)])
            for k in range(6):
                x=s*R.uniform(.7,3.6);z=-R.uniform(.5,1.6);L=R.uniform(.3,.9);t=R.uniform(0,pi);bar(m,"torn bar",steel,(x,.03,z),(x+L*C(t),R.uniform(.03,.25),z+L*S(t)),.018,3)
    if not broken:
        m.box("lock",dark,-.12,.12,1.45,1.75,-.09,.09)
        m.add("chain",brass,tube=[[-.16,1.7,-.06,.05],[-.05,1.42,-.12,.05],[.08,1.46,-.12,.05],[.17,1.72,-.06,.05]],round=4,steps=2)
    m.save()
port('port-gate',"The port's steel gate: two barred leaves on posts, a fence on either side, and a red and white barrier in front.",False)
port('port-gate-broken',"The port's gate after a car went through it: both leaves torn open and bent, the barrier snapped.",True)
# magnet
m=Model('crane-magnet',"A round lifting magnet, hung from three chains that meet in a ring.")
m.lathe("body",rust,[[.0,.80],[.0,.92],[.10,.95],[.36,.95],[.44,.88],[.50,.40],[.62,.30],[.70,.28],[.70,0]],round=20)
m.lathe("face plate",mat("#8a8d92",.6,.15),[[-.03,0],[-.03,.78],[.02,.80]],round=20)
m.lathe("coil",mat("#8f5232",.5),[[-.045,.48],[-.045,.60],[-.02,.60]],round=20)
m.lathe("core",dark,[[-.05,0],[-.05,.24],[-.02,.24]],round=14)
for i in range(10):
    a=i*2*pi/10;m.add("rib",rustL,block=[.07,.34,.10],at=[.95*S(a),.05,.95*C(a)],turn=[0,a*180/pi,0])
for i in range(3):
    a=i*2*pi/3+.3;x,z=.62*S(a),.62*C(a);m.add("lug",dark,block=[.12,.16,.05],at=[x,.45,z],turn=[0,a*180/pi,0]);bar(m,"sling",dark,(x,.58,z),(.05*S(a),1.45,.05*C(a)),.025,5)
m.add("ring",steel,tube=[[.13*C(t),1.52+.13*S(t),0,.05] for t in fr(0,2*pi,10)],round=5,steps=1);m.save()
m=Model('crane-chain',"Nine metres of heavy chain.")
for i in range(26):
    y=i*.346;w=.10;h=.215;q=[(w*C(t),(h-.09)*(1 if S(t)>0 else -1 if S(t)<0 else 0)+.09*S(t)) for t in fr(.39,.39+2*pi,8)]
    m.add("link",steel if i%2 else dark,tube=[[a if i%2 else 0,y+.22+b,0 if i%2 else a,.055] for a,b in q],round=4,steps=1)
m.save()
# crusher
def slab(m,L,axis):
    # a ribbed plate L long, 2.4 high, its working face on the south (-z)
    m.box("plate",rust,-L/2,L/2,0,2.4,-.08,.08)
    for y in(.0,1.1,2.24): m.box("beam",rustL,-L/2,L/2,y,y+.16,.08,.2)
    n=max(3,round(L/.6))
    for i in range(n+1):
        x=lerp(-L/2+.06,L/2-.06,i/n);m.box("tooth",rustL,x-.05,x+.05,.12,2.3,-.17,-.08);m.box("web",rust,x-.04,x+.04,.0,2.4,.08,.2)
    for i in range(n):
        x=lerp(-L/2+.06,L/2-.06,(i+.5)/n)
        for y in(.35,2.1): m.add("bolt",dark,ball=[.09,.09,.05],at=[x,y,-.085],round=6,steps=4)
    m.box("lip",mat("#c9a227",.3),-L/2,L/2,2.4,2.46,-.2,.2)
    for i in range(round(L/.8)): x=-L/2+.2+i*.8;m.box("stripe",mat("#1d1c1b"),x,x+.3,2.401,2.462,-.202,.202)
m=Model('crusher-end',"The end plate of a car crusher, its teeth to the south.");slab(m,3.6,0);m.save()
m=Model('crusher-side',"The long side of a car crusher, its teeth to the south.");slab(m,6.8,0);m.save()
# crushed cars
def cube(name,about,paint,paint2,seed):
    R=random.Random(seed);m=Model(name,about);h=.6
    col=mat(paint,.55,.08);col2=mat(paint2,.4);under=mat("#4a4744",.25,speckle=["#4a4744","#54504c","#6e4a34"],grain=.05)
    def f(tag,n,A,B,O,N,mt): # a crumpled face: O corner, A along, B up, N outward
        g=[[None]*(n+1) for _ in range(n+1)]
        for j in range(n+1):
            for i in range(n+1):
                e=i in(0,n) or j in(0,n);d=0 if e else R.uniform(-.09,.055);u=i/n+(0 if e else R.uniform(-.07,.07));v=j/n+(0 if e else R.uniform(-.07,.07))
                g[j][i]=[O[k]+A[k]*u+B[k]*v+N[k]*d for k in range(3)]
        for j in range(n): m.add(tag,mt[j%len(mt)],skin=[g[j],g[j+1]])
    U=1.2
    f("side",6,(U,0,0),(0,U,0),(-h,0.02,-h),(0,0,-1),[col,col,under,col2,col,col])
    f("side",4,(0,0,-U),(0,U,0),(-h,.02,h),(-1,0,0),[col,under,col2,col]);f("side",4,(0,0,U),(0,U,0),(h,.02,-h),(1,0,0),[col2,col,under,col])
    f("side",3,(-U,0,0),(0,U,0),(h,.02,h),(0,0,1),[under,col,col2]);f("top",4,(U,0,0),(0,0,U),(-h,.02+U,-h),(0,1,0),[col,col2])
    # what stuck out: a lamp, the grille, a wheel, the bumper
    x=R.choice((-1,1));y=R.uniform(.62,.85)
    m.add("headlight",mat("#e9e4d2",.8),ball=[.24,.13,.10],at=[x*.36,y,-.58],round=8,steps=5,turn=[0,0,R.uniform(-20,20)])
    m.add("tail light",mat("#c3222c",.7),ball=[.20,.10,.08],at=[-x*.44,y-.22,-.60],round=8,steps=5,turn=[0,0,R.uniform(-30,30)])
    t=R.uniform(-14,14)
    m.add("grille",mat("#16171a",.3),block=[.46,.17,.05],at=[0,y-.16,-.60],turn=[0,0,t])
    for k in range(4): m.add("grille bar",mat("#c9ccd2",.8,.2),block=[.44,.016,.03],at=[-.0+(.05-k*.045)*S(-t*pi/180)*-1,y-.13+k*.042,-.635],turn=[0,0,t])
    m.add("bumper",mat("#b9bdc6",.8,.2),tube=[[-.58,.24+R.uniform(-.06,.06),-.60,.10],[-.2,.2+R.uniform(-.05,.05),-.66,.11],[.2,.26+R.uniform(-.05,.05),-.62,.11],[.58,.2+R.uniform(-.06,.06),-.60,.09]],round=6,steps=2)
    m.add("number plate",mat("#ddd9cc",.2),block=[.30,.085,.02],at=[x*.12,.33,-.625],turn=[8,0,-t*1.2])
    gx=x*.30;gl=mat("#7fa0c4",.9,.3);c=[gx+R.uniform(-.04,.04),1.02,-.60]
    o=[[gx-.22,.92],[gx-.05,.90],[gx+.20,.95],[gx+.23,1.10],[gx+.02,1.15],[gx-.18,1.08]]
    for i in range(6):
        a,b=o[i],o[(i+1)%6];m.add("window",gl if i%2 else mat("#50688a",.9,.3),skin=[[[*a,-.63],[*b,-.63]],[c,c]])
    wx=-x*.30;wy=1.0
    m.add("tyre",mat("#17171a",.1),tube=[[wx+.17*C(a),wy+.10*S(a),-.60+.02*S(2*a),.09] for a in fr(0,2*pi,10)],round=5,steps=1)
    m.add("wheel",mat("#a9adb6",.8,.2),ball=[.24,.13,.06],at=[wx,wy-.065,-.60],round=8,steps=4);m.save()
cube('crushed-car-black',"A black car pressed into a cube.","#2a2d36","#3c414d",1)
cube('crushed-car-red',"A red car pressed into a cube.","#8a2a26","#6a2320",2)
cube('crushed-car-silver',"A silver car pressed into a cube.","#8b919c","#6d737e",5)
# keys
def keys(m,T,sc=1):
    fob=mat("#a8362f",.35);fobd=mat("#7a2722",.2);g=mat("#d9b14a",.8,.25);blk=mat("#33343a",.4);sil=mat("#b9b3a6",.75,.2)
    P=lambda x,y,z:T(x*sc,y*sc,z*sc)
    def tube(n,mt,pts,r,k=5,st=1): m.add(n,mt,tube=[[*P(*p),2*r*sc] for p in pts],round=k,steps=st)
    def slab(n,mt,o,z0,z1): # outline (anticlockwise seen from the front), flat front and back
        c=[sum(p[0] for p in o)/len(o),sum(p[1] for p in o)/len(o)];N=len(o)
        for i in range(N):
            a,b=o[i],o[(i+1)%N]
            m.add(n,mt,skin=[[P(*a,z0),P(*b,z0)],[P(*c,z0),P(*c,z0)]]);m.add(n,mt,skin=[[P(*b,z1),P(*a,z1)],[P(*c,z1),P(*c,z1)]]);m.add(n,mt,skin=[[P(*a,z1),P(*b,z1)],[P(*a,z0),P(*b,z0)]])
    def turned(o,cx,cy,t): return [(cx+x*C(t)-y*S(t),cy+x*S(t)+y*C(t)) for x,y in o]
    ring=[(.0+.024*C(a),.100+.022*S(a),0) for a in fr(0,2*pi,12)];tube("ring",g,ring,.0028)
    t=-38*pi/180
    slab("fob edge",fobd,turned([(-.026,-.034),(.026,-.034),(.026,.026),(.012,.037),(-.012,.037),(-.026,.026)],-.040,.045,t),-.004,.004)
    slab("fob",fob,turned([(-.022,-.030),(.022,-.030),(.022,.024),(.010,.033),(-.010,.033),(-.022,.024)],-.040,.045,t),-.0055,.0055)
    tube("strap",fob,[(-.022,.072,0),(-.012,.086,0)],.007)
    a0=turned([(.013*C(a),.014*S(a)) for a in fr(.9,2*pi-.9,7)],-.040,.040,t);wd=[.0006,.002,.003,.0034,.003,.002,.0012,.0006]
    m.add("moon",g,tube=[[*P(x,y,-.006),2*w*sc] for (x,y),w in zip(a0,wd)],round=4,steps=1)
    u=32*pi/180
    slab("key head",blk,turned([(-.017,-.016),(.017,-.016),(.021,-.006),(.021,.012),(.013,.020),(-.013,.020),(-.021,.012),(-.021,-.006)],.026,.066,u),-.005,.005)
    slab("key blade",sil,turned([(-.007,-.072),(.0,-.079),(.006,-.072),(.004,-.062),(.007,-.054),(.004,-.044),(.007,-.034),(.007,-.014),(-.007,-.014)],.026,.066,u),-.002,.002)
m=Model('car-keys',"A car key and a red leather fob with a gold moon, on a ring.");keys(m,lambda x,y,z:[x,y,z]);m.save()
m=Model('keys-in-puddle',"The car keys lying in a puddle on the cobbles.")
R=random.Random(2);n=16;edge=[[.30*C(a)*(1+R.uniform(-.09,.07)),.004,.20*S(a)*(1+R.uniform(-.1,.08))] for a in fr(0,2*pi,n)[:-1]]
w=mat("#33496b",.9,.35)
for i in range(n):
    a,b=edge[i],edge[(i+1)%n];m.add("water",w,skin=[[a,b],[[0,.006,0],[0,.006,0]]]);
    if i%2: m.add("rim",mat("#6f8fbb",.9,.3),tube=[[*a,.006],[*b,.006]],round=3,steps=1)
keys(m,lambda x,y,z:[x*1.5,.014-z*1.5,(y-.055)*1.5]);m.save()
# ring
g=mat("#d2a43c",.85,.3);g2=mat("#9a7426",.5)
m=Model('signet-ring',"A gold signet ring with a moon cut into it, its face to the south.")
m.add("band",g,tube=[[.028*C(a),.030+.028*S(a)*.0,.028*S(a)+.026,.010+.012*max(0,-S(a))] for a in fr(0,2*pi,14)],round=6,steps=1)
m.add("face",g,tube=[[0,.030,.006,.044],[0,.030,-.010,.058],[0,.030,-.014,.056]],round=14,steps=1);m.add("rim",g2,tube=[[.0235*C(a),.030+.0235*S(a),-.0145,.0035] for a in fr(0,2*pi,14)],round=4,steps=1)
m.add("moon",g2,tube=[[.013*C(a),.030+.014*S(a),-.0145,v] for a,v in zip(fr(.9,2*pi-.9,7),[.001,.004,.006,.007,.006,.004,.002,.001])],round=4,steps=1);m.save()
