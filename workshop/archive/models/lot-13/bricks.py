# The toy bricks of the Danish delegation: patches that lie on the floor, a mound, a load that breaks into single bricks, some big ones close by, and a pair of heels
import sys,random,math,subprocess,json
sys.path.insert(0,'WORK/chase/gen')
from lib import *
P=.0125                                   # metres from stud to stud
RED,YEL,BLU,GRN,WHI,ORA=["#c22a26","#e6b422","#2563b8","#2f9447","#d9d8d0","#dd6f1f"]
COL=[RED,YEL,BLU,GRN,WHI,ORA,RED,YEL,BLU]
KIND=[(2,4),(2,4),(2,2),(1,4),(2,3),(1,2),(2,6)]
def brick(m,at,turn,kind,color,studs=False,scale=1,h=.0165,sides=6):
    a,b=kind;p=P*scale;h*=scale
    m.add("brick",mat(color,.35),block=[b*p-.0004,h,a*p-.0004],at=at,turn=turn)
    if studs:                             # the studs go round with the brick
        rx,ry,rz=[math.radians(v) for v in turn]
        for i in range(b):
            for j in range(a):
                x,y,z=(i-(b-1)/2)*p,h,(j-(a-1)/2)*p
                y,z=y*math.cos(rx)-z*math.sin(rx),y*math.sin(rx)+z*math.cos(rx)
                x,z=x*math.cos(ry)+z*math.sin(ry),z*math.cos(ry)-x*math.sin(ry)
                x,y=x*math.cos(rz)-y*math.sin(rz),x*math.sin(rz)+y*math.cos(rz)
                m.add("stud",mat(color,.35),loft=[[0,.62*p,.62*p],[.0045*scale,.62*p,.62*p]],at=[at[0]+x,at[1]+y,at[2]+z],turn=turn,round=sides,steps=1)
def lie(r):                               # how a loose brick comes to lie
    k=r.random()
    return [0,r.uniform(0,360),0] if k<.62 else [r.choice([90,180,-90]),r.uniform(0,360),0] if k<.8 else [r.uniform(-32,32),r.uniform(0,360),r.uniform(-32,32)]
def patch(name,seed,n,w,d,thick=True):
    r=random.Random(seed);m=Model(name,"Loose toy bricks lying about on a floor.")
    if thick:                             # between the real ones, a low rough sheet of brick-sized cells with holes in it
        k=20;edge=[r.uniform(.8,1.05) for _ in range(k)]
        rows=[[[math.cos(2*pi*i/k)*w/2*q*edge[i%k],0 if q>.85 else r.uniform(.003,.024),math.sin(2*pi*i/k)*d/2*q*edge[i%k]] for i in range(k+1)] for q in(.88,.74,.6,.44,.27,.02)]
        for q in rows:q[-1]=q[0]
        m.add("bricks between",mat(BLU,.2,speckle=COL,grain=[.034,.02,.017],holes=.42),skin=rows,facets=True)
    for i in range(n):
        a=r.uniform(0,2*pi);q=r.random()**.62;x,z=math.cos(a)*q*w/2,math.sin(a)*q*d/2
        t=lie(r);y=.0 if t[0]==0 and t[2]==0 else .012
        if q<.55 and r.random()<.45:y+=.015
        brick(m,[x,y,z],t,r.choice(KIND),r.choice(COL))
    m.save()
patch("bricks-patch-1",1,95,1.05,.9)
patch("bricks-patch-2",2,95,.95,1.05)
patch("bricks-patch-3",3,55,1.2,1.1,False)
# a mound: a low hill, speckled like bricks, with real ones all over it
r=random.Random(9);m=Model("bricks-mound","A mound of loose toy bricks.")
hill=lambda q:.17*(1-q*q)**1.6 if q<1 else 0
k=22;ring=[r.uniform(.93,1.07) for _ in range(k)];rows=[[[math.cos(2*pi*i/k)*.41*q*ring[i%k],hill(q)+(r.uniform(-.008,.008) if q<.9 else 0),math.sin(2*pi*i/k)*.37*q*ring[i%k]] for i in range(k+1)] for q in(1,.86,.7,.54,.38,.2,.01)]
for q in rows:q[-1]=q[0]
m.add("hill",mat(BLU,.2,speckle=COL,grain=[.036,.016,.024]),skin=rows,facets=True)
for i in range(150):
    a=r.uniform(0,2*pi);q=math.sqrt(r.random())*1.08
    t=[r.uniform(-28,28),r.uniform(0,360),r.uniform(-28,28)]
    brick(m,[math.cos(a)*q*.39,max(.002,hill(q)-.004),math.sin(a)*q*.35],t,r.choice(KIND),r.choice(COL))
m.save()
# a load: one brick in the middle of each piece it breaks into, so that it comes apart into whole bricks
def load(name,seed,count,size,scale=1.25,studs=False):
    r=random.Random(seed);m=Model(name,"A case full of toy bricks, which breaks into single ones.")
    spots=json.loads(subprocess.run(['node','--input-type=module','-e',f"const{{middles}}=await import('WORK/chase/base/engine/shards.js');console.log(JSON.stringify(middles({count})))"],capture_output=True,text=True).stdout)
    for x,y,z in spots:
        k=r.choice([(2,4),(2,3),(2,2),(2,3),(1,4)] if studs else KIND[:6]);t=[r.uniform(0,360),r.uniform(0,360),r.uniform(0,360)]
        rx,ry,rz=[math.radians(v) for v in t];h=-.0165*scale/2 # turned about its own middle
        a,b,c=0,h*math.cos(rx),h*math.sin(rx);a,c=c*math.sin(ry),c*math.cos(ry);a,b=a*math.cos(rz)-b*math.sin(rz),a*math.sin(rz)+b*math.cos(rz)
        brick(m,[x*size[0]+a,y*size[1]+b,z*size[2]+c],t,k,r.choice(COL),studs,scale,sides=6)
    json_=dict(size=size)
    m.size=size;m.save()
    p=M+name+'.json';d=json.load(open(p));d={"about":d["about"],"size":size,"parts":d["parts"]}
    open(p,'w').write(json.dumps(d).replace('{"name"','\n{"name"')+'\n')
load("bricks-load-1",4,44,[.4,.34,.34],1.1)
load("bricks-load-2",5,44,[.4,.34,.34],1.1,True)
# big and near: what lies in front of a nose
def near(name,seed,n):
    r=random.Random(seed);m=Model(name,"A few toy bricks with all their studs, for right in front of the lens.")
    for i in range(n):
        for _ in range(60):
            x,z=r.uniform(-.34,.34),r.uniform(-.16,.16)
            if all((x-u)**2+(z-v)**2>.052**2 for u,v in done[name]):break
        done[name].append((x,z))
        t=[0,r.uniform(0,360),0] if r.random()<.6 else [r.choice([90,-90,24,-24]),r.uniform(0,360),r.choice([0,18])]
        brick(m,[x,.001 if not t[0] else .014,z],t,r.choice([(2,4),(2,4),(2,2),(2,3)]),COL[i%len(COL)],True,1.15,sides=7)
    m.save()
from collections import defaultdict
done=defaultdict(list)
near("bricks-near",6,22)
# --- her heels: a pair of black pumps side by side, toes to the south
m=Model("bricks-heels","A pair of black high heels, standing side by side.")
BLK=mat("#1d1b20",.75,.15);SOLE=mat("#8f1c22",.3);INN=mat("#6d2028",.15)
for s in(-1,1):
    x=s*.052
    # the shoe from the toe to the heel: middle, height of the sole, width, height of the upper
    spine=[(-.118,.004,.018,.016),(-.1,.003,.058,.03),(-.07,.004,.076,.036),(-.035,.012,.07,.034),(0,.035,.056,.036),(.035,.064,.05,.05),(.07,.086,.054,.062),(.098,.09,.046,.066),(.108,.092,.02,.06)]
    out=lambda i,k:spine[i]
    rows=[];inner=[]
    n=9
    for z,y,w,h in spine:                 # an open U from the left rim, under the sole, to the right rim
        rows.append([[x+w/2*math.cos(a),y+(h*(1-math.sin(a)*-1) if False else h*max(0,(-math.sin(a)+1))/1*.5*2 if False else 0)+(h if j in(0,n-1) else h*(1-math.sin(pi*j/(n-1)))**.8),z] for j,a in((j,pi-pi*j/(n-1)) for j in range(n))])
    m.add("shoe",BLK,skin=[q[::-1] for q in rows]);m.add("lining",INN,skin=[[[x+(p[0]-x)*.93,p[1]+.002,p[2]] for p in q] for q in rows])
    toe=[(z,y,w,h) for z,y,w,h in spine[:4]]
    m.add("toe cap",BLK,skin=[[[x+w/2*math.cos(pi-pi*j/8)*1.0,y+h+(.012 if i in(1,2) else .004)*math.sin(pi*j/8),z] for j in range(9)] for i,(z,y,w,h) in enumerate(toe)])
    m.add("heel",BLK,tube=[[x,.0,.092,.011],[x,.03,.094,.012],[x,.07,.096,.024],[x,.094,.094,.04]],round=8,steps=2)
m.save()
