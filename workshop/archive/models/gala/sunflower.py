from lib import *
import lib,random,sys,json
if len(sys.argv)>1: lib.M=sys.argv[1]
S,C=math.sin,math.cos
def mix(a,b,t):
    p=lambda h:[int(h[i:i+2],16) for i in(1,3,5)]
    return '#'+''.join('%02x'%round(lerp(x,y,t)) for x,y in zip(p(a),p(b)))
STEM=mat("#5f7d35",.1,speckle=["#5f7d35","#6c8a3e","#55722f"],grain=.02)
LEAF=["#4c7030","#557a35","#446629"]
SEED=mat("#3a2314",.15,speckle=["#3a2314","#2a180d","#4d2f1a","#241409"],grain=.022)
SEEDIN=mat("#5d5a2a",.1,speckle=["#5d5a2a","#6f6a34","#4a4520","#3a2c16"],grain=.018)
FLOR=["#b9791f","#d1932b","#8a5418"]
CLAY=mat("#a85c32",.1,speckle=["#a85c32","#b1663a","#9c5229"],grain=.03)
def petal(m,T,a,r0,L,W,z0,R,tones,lift=.0,back=True):
    # one petal: slim, creased down the middle, its tip curling. T places a point of the flower's face; a is the way it points
    base,mid,tip=tones;j=R.uniform(-.12,.12);curl=R.uniform(-.5,1);bow=R.uniform(-.05,.05)*L
    us=[0,.18,.42,.66,.86,1];ws=[.45,.85,1,.80,.42,.0]
    def pt(u,s):
        w=ws[us.index(u)]*W/2;x=s*w+bow*S(pi*u);y=r0+L*u
        z=z0-lift*u*L-.10*L*S(pi*u*.8)+curl*.09*L*u**3-(.20*w if s else 0)
        return T(x*C(a)+y*S(a),y*C(a)-x*S(a),z)
    rows=[[pt(u,-1),pt(u,0),pt(u,1)] for u in us]
    tone=lambda c:mix(c,"#ffe25a" if j>0 else "#c97a0c",abs(j)*2.4)
    m.add("petal",mat(tone(base)),skin=rows[0:2])
    for h,dark in((0,.0),(1,.17)): m.add("petal",mat(mix(tone(mid),"#a85a08",dark*1.5),.12),skin=[q[h:h+2] for q in rows[1:5]])
    m.add("petal",mat(tone(tip),.12),skin=rows[4:6])
    if back:
        for h,dark in((0,.12),(1,.32)): m.add("back of the petal",mat(mix(mid,"#a85a08",dark)),skin=[rows[i][h:h+2][::-1] for i in(0,2,4,5)])
def bracts(m,T,r,n,z,R):
    for i in range(n):
        a=2*pi*i/n+R.uniform(-.08,.08);L=r*R.uniform(.42,.6);w=r*.2
        P=lambda x,y,zz:T(x*C(a)+y*S(a),y*C(a)-x*S(a),zz)
        rr=[[P(-w,r*.75,z),P(w,r*.75,z)],[P(-w*.7,r+L*.45,z-.02*r),P(w*.7,r+L*.45,z-.02*r)],[P(0,r+L,z+.05*r)]*2]
        c=mat(R.choice(["#5b7c33","#67893b","#4f6f2c"]));m.add("bract",c,skin=rr);m.add("bract",c,skin=[q[::-1] for q in rr])
def disc(m,T,r,z,R,back=True):
    # the seeds: a broad dome, greener and hollow in the middle, with a ring of florets round it
    def dome(n,mt,prof,k=18): m.add(n,mt,skin=[[T(q*r*S(t),q*r*C(t),z-h*r) for t in fr(2*pi,0,k)] for q,h in prof])
    dome("seeds",SEED,[(1.0,0),(.97,.16),(.82,.27),(.62,.30),(.40,.25)])
    dome("young seeds",SEEDIN,[(.42,.255),(.25,.20),(.0,.19)],14)
    if back: m.add("back of the seeds",mat("#4f6f2c"),skin=[[T(q*r*S(t),q*r*C(t),z+h*r) for t in fr(0,2*pi,12)] for q,h in((1.0,0),(.7,.16),(0,.24))])
    for ring,n,q,h,l in((0,30,.93,.19,.12),(1,24,.76,.275,.085)):
        for i in range(n):
            t=2*pi*(i+ring*.5)/n+R.uniform(-.05,.05);x,y=q*r*S(t),q*r*C(t);w=.052*r;tip=T(x*(1+l),y*(1+l),z-(h+l*1.1)*r)
            m.add("floret",mat(R.choice(FLOR),.1),skin=[[T(x+w*S(b),y+w*C(b),z-(h-.02)*r) for b in(6.2832,4.2,2.1,0)],[tip]*4])
def leaf(m,base,az,L,W,rise,R,droop=.45,stalk=.35):
    # a heart-shaped leaf on its own stalk, folded along the middle, with a toothed edge
    d=[S(az),C(az)];side=[C(az),-S(az)]
    def P(u,s,up=0): # u along, s across in metres
        return [base[0]+d[0]*u+side[0]*s,base[1]+up+.95*side[1]*s,base[2]+d[1]*u+side[1]*s*.75]
    sl=L*stalk;h=lambda u:rise*L*S(min(1,u/L*1.25)*pi/2)-droop*L*max(0,(u-sl)/L)**1.7*1.5
    m.add("leaf stalk",STEM,tube=[[*P(0,0,0),.030],[*P(sl*.5,0,h(sl*.5)),.022],[*P(sl,0,h(sl)),.018]],round=5,steps=2)
    us=[-.04,.10,.28,.5,.72,.9,1.0];ws=[.30,.86,1,.82,.52,.22,0];rows=[]
    for u,w in zip(us,ws):
        x=sl+(L-sl)*u;k=W/2*w;t=lambda s:1+s*R.uniform(-.06,.06)
        rows.append([P(x-(.05*L if s and u<.1 else 0),s*k*(t(1) if abs(s)==1 else 1),h(x)+.30*k*abs(s)**1.3-(.10*k*abs(s)**3)) for s in(1,.5,0,-.5,-1)])
    c=mat(R.choice(LEAF),.18,speckle=LEAF,grain=.03)
    m.add("leaf",c,skin=[r[::-1] for r in rows]);m.add("under the leaf",mat("#6d8a4b"),skin=rows)
    m.add("vein",mat("#8fa65a"),tube=[[r[2][0],r[2][1]+.004,r[2][2],.012] for r in rows[::2]],round=3,steps=1)
def flower(name,about,H,r,L,n,tones,tilt,leaves,seed,bend):
    R=random.Random(seed);m=Model(name,about)
    m.lathe("pot",CLAY,[(0,.17),(.02,.175),(.31,.225)],round=14);m.lathe("rim of the pot",CLAY,[(.30,.235),(.31,.25),(.385,.255),(.395,.24),(.39,.222),(.35,.215)],round=14)
    m.lathe("soil",mat("#3a2a1e",speckle=["#3a2a1e","#46352a","#2c2018"],grain=.03),[(.35,.216),(.365,.12),(.37,0)],round=10)
    cy=H;hx=bend;t=tilt*pi/180
    def T(x,y,z): return [hx+x,cy+y*C(t)-z*S(t)*-1*-1,-.10+z*C(t)+y*S(t)*-1] # the face looks south and, for a tilt above 0, down
    T=lambda x,y,z:[hx+x,cy+y*C(t)+z*S(t),-.12+z*C(t)-y*S(t)]
    stem=[[0,.34,0,.062],[bend*.25,H*.45,.02,.056],[bend*.75,H*.82,.05,.05],[bend,H+.02,.035,.052],T(0,0,.24*r)+[.075]]
    m.add("stem",STEM,tube=stem,round=7,steps=3)
    for y,az,l in leaves:
        k=(y-.34)/(H-.34);leaf(m,[bend*k*k,y,.03*k],az*pi/180,l,l*.72,.32,R)
    bracts(m,T,r,14,.04*r,R)
    for i in range(n): petal(m,T,2*pi*(i+.5)/n+R.uniform(-.07,.07),r*.8,L*R.uniform(.9,1.04),L*R.uniform(.30,.38),.03*r,R,[mix(c,"#c97a12",.18) for c in tones],lift=-.02)
    for i in range(n): petal(m,T,2*pi*i/n+R.uniform(-.08,.08),r*.82,L*R.uniform(.82,1.0),L*R.uniform(.30,.38),-.05*r,R,tones,lift=R.uniform(.0,.22))
    disc(m,T,r,-.02*r,R,False);m.save()
GOLD=("#dd9416","#f4bd2a","#ffd84e");AMBER=("#b5520f","#e88a17","#f7b32c")
flower('sunflower-tall',"A tall sunflower in a clay pot, its heavy head nodding towards the south.",2.28,.235,.40,17,GOLD,14,[(.75,95,.52),(1.02,-80,.56),(1.32,150,.50),(1.62,-130,.42),(1.80,60,.34)],4,.10)
flower('sunflower-short',"A shorter sunflower in a clay pot, darker towards the middle, facing south.",1.45,.205,.355,16,AMBER,4,[(.62,-95,.50),(.86,80,.48),(1.08,-150,.36)],9,-.08)
# ---- the one that is not a flower. Its petals are blades; until they move it looks like the others.
Id=lambda dy:(lambda x,y,z:[x,y-dy,z])
sil=mat("#c9ced4",.8,.35)
WHEEL=("#cc9214","#dfb42c","#eecb46")
def blade(m,T,a,R,steel=True): # one petal of the wheel, steel along its edge, and the rod it slides on
    petal(m,T,a,.40,1.0,.33,-.012,R,WHEEL,lift=.0)
    us=[.18,.42,.66,.86,1];ws=[.85,1,.80,.42,.0]
    for s in(-1,1) if steel else():
        q=[]
        for u,w in zip(us,ws):
            x=s*(w*.165);y=.40+u;q.append([[(x+s*o)*C(a)+(y+(.019 if u==1 else 0)*(o>0))*S(a),(y+(.019 if u==1 else 0)*(o>0))*C(a)-(x+s*o)*S(a)] for o in(-.02,.014)])
        for f in(1,-1):
            rows=[[T(*p,-.012-.10*S(pi*u*.8)+.0225*u**3-.033*w+(.004 if f>0 else .02)) for p in r] for r,u,w in zip(q,us,ws)]
            if s*f<0: rows=[r[::-1] for r in rows]
            m.add("steel edge",sil,skin=rows)
    m.add("rod",sil,tube=[[*T(.38*S(a),.38*C(a),.02),.03],[*T(.62*S(a),.62*C(a),.01),.03]],round=4,steps=1)
class Still: # the same petal every time
    def uniform(s,a,b): return (a+b)/2
m=Model('machine-petal',"One petal of the sunflower that is a machine: it passes for real until the rod behind it moves.");blade(m,Id(.38),0,Still(),False);m.save()
m=Model('petal-wheel',"The petals of the sunflower that is a machine, as a wheel of blades.")
for i in range(12): blade(m,lambda x,y,z:[x,y,z],i*pi/6,Still())
m.add("hub",sil,tube=[[.4*C(t),.4*S(t),.03,.06] for t in fr(0,2*pi,16)],round=5,steps=1);m.save()
R=random.Random(12);m=Model('machine-sunflower-face',"The seeds of a big sunflower, which can spin.");disc(m,lambda x,y,z:[x,y,z],.45,.05,R);m.save()
m=Model('machine-sunflower-stem',"A big sunflower without its front petals and seeds: a clay pot, a thick stalk, and the back row of petals. The front faces south.")
k=1.45
m.lathe("pot",CLAY,[(0,.17*k),(.02,.175*k),(.31*k,.225*k)],round=16);m.lathe("rim of the pot",CLAY,[(.30*k,.235*k),(.31*k,.25*k),(.385*k,.255*k),(.395*k,.24*k),(.39*k,.222*k),(.35*k,.215*k)],round=16)
m.lathe("soil",mat("#3a2a1e",speckle=["#3a2a1e","#46352a","#2c2018"],grain=.03),[(.35*k,.216*k),(.37*k,.12*k),(.375*k,0)],round=10)
m.add("stalk",STEM,tube=[[0,.5,.02,.11],[.012,1.0,.035,.105],[-.01,1.6,.05,.10],[0,1.98,.05,.10],[0,2.1,-.06,.14]],round=8,steps=3)
T=lambda x,y,z:[x,2.1+y,z];bracts(m,T,.47,16,-.04,R)
for i in range(30): petal(m,T,2*pi*(i+.5)/30+R.uniform(-.06,.06),.42,R.uniform(.76,.96),R.uniform(.23,.29),-.07-.03*(i%2),R,[mix(c,"#c97a12",.25) for c in WHEEL],lift=-.03)
m.save()
R=random.Random(3);m=Model('machine-leaf',"A big sunflower leaf on its stalk, reaching east.");leaf(m,[0,0,0],pi/2,.86,.60,.30,R);m.save()
R=random.Random(5);m=Model('machine-leaf-left',"A big sunflower leaf on its stalk, reaching west.");leaf(m,[0,0,0],-pi/2,.86,.60,.30,R);m.save()
def box(n):
    lo=[9]*3;hi=[-9]*3
    for p in json.load(open(lib.M+n+'.json'))['parts']:
        pts=[v for r in p.get('skin',[]) for v in r]+[[q[i]+s*q[3]/2*(1 if 1 else 0) for i in range(3)] for q in p.get('tube',[]) for s in(-1,1)]
        if 'loft' in p: pts+=[[s*q[1]/2,q[0],s*q[2]/2] for q in p['loft'] for s in(-1,1)]
        for v in pts:
            for i in range(3): lo[i]=min(lo[i],v[i]);hi[i]=max(hi[i],v[i])
    return lo,hi
for n in('machine-sunflower-stem','machine-leaf','machine-petal','petal-wheel','machine-sunflower-face'): print(n,[[round(v,3) for v in q] for q in box(n)])
