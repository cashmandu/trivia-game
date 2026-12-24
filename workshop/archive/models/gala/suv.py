import json,math,sys
OPEN='open' in sys.argv
E=[(-2.03,.34,.78),(-2.11,.52,.85),(-2.14,.73,.86),(-2.11,.90,.84),(-1.97,.99,.83),(-1.5,1.08,.83),(-.98,1.15,.79),(-.6,1.42,.665),(-.24,1.595,.585),(.24,1.645,.57),(1.2,1.62,.565),(1.74,1.55,.56),(1.93,1.30,.66),(2.05,1.10,.76),(2.11,.92,.84),(2.13,.66,.87),(2.09,.40,.84)]
N=len(E)-1
def lerp(a,b,t): return a+(b-a)*t
def edge(s):  # smooth-ish along E, s in 0..N
    i=min(N-1,max(0,int(s)));f=s-i
    P=[E[max(0,i-1)],E[i],E[i+1],E[min(N,i+2)]]
    def cr(k):
        a,b,c,d=[p[k] for p in P]
        m1=(c-a)/2;m2=(d-b)/2
        # keep corners at the cowl, roof front and spoiler
        if i in(6,11):m1=c-b
        if i+1 in(6,11):m2=c-b
        return (2*f**3-3*f**2+1)*b+(f**3-2*f*f+f)*m1+(3*f*f-2*f**3)*c+(f**3-f*f)*m2
    return tuple(cr(k) for k in range(3))
def at_z(z,lo,hi): # s with edge z between lo..hi
    a,b=lo,hi
    for _ in range(40):
        m=(a+b)/2
        if edge(m)[0]<z:a=m
        else:b=m
    return a
# top skin
def crown(s,u):
    z,y,x=edge(s)
    up=.05 if 4<=s<=12 else .02
    ends=(1-abs(s-8)/8)
    out=0
    if s<4: out=-.02
    if s>12.5: out=.02
    k=1-u*u
    return [x*u, y+up*k*min(1,max(.2,ends*2)), z+out*k]
def top_patch(srows,ucols,off=0,u_of=None):
    rows=[]
    for s in sorted(srows):
        row=[]
        us=u_of(s) if u_of else ucols
        for u in us:
            p=crown(s,u)
            if off:
                d=.01
                a=crown(max(0,s-d),u);b=crown(min(N,s+d),u);t=[b[k]-a[k] for k in range(3)]
                n=[0,t[2],-t[1]];L=math.hypot(*n) or 1
                p=[p[k]+n[k]/L*off for k in range(3)]
            row.append(p)
        rows.append(row)
    # front faces south: rows up, columns west to east
    return rows
def fr(a,b,n): return [lerp(a,b,i/n) for i in range(n+1)]
# lower side (east): station q in 0..1
W=.93
wheels=(-1.43,1.23);R=.43
zs=sorted(set([round(v,3) for v in [-1.95,-1.0,-.98,-.6,-.2,.2,.6,.8,1.66,1.85]+[w+R*math.cos(a*math.pi/8) for w in wheels for a in range(9)]]))
def shoulder(z):
    if z<-.98:
        s=at_z(z,3,6);p=edge(s);return p[1],p[2]
    if z>1.95: 
        s=13+ (z-2.05)/.06*1 if z>2.05 else 13
        p=edge(min(14,max(13,s)));return p[1],p[2]
    f=(z+.98)/3.03
    return lerp(1.15,1.13,f)+.05*math.sin(math.pi*f), lerp(.80,.76,f)+.075*math.sin(math.pi*min(1,f))
def sill(z):
    y=.30
    for w in wheels:
        d=abs(z-w)
        if d<R: y=max(y,.35+math.sqrt(R*R-d*d))
    return y
def side_pt(z,t):
    y0=sill(z);y1,x1=shoulder(z);y=lerp(y0,y1,t)
    h=(y-.30)/(y1-.30)
    base=.885+.055*math.sin(min(1,h*1.25)*math.pi) # bulge
    taper=max(0,abs(z)-1.5)/.6
    base-=.045*taper**2
    x=lerp(base,x1,max(0,(h-.62)/.38)**1.6)
    return [x,y,z]
def end_col(front,n):
    ss=fr(0,3.6,n) if front else fr(16,13,n)
    return [ [edge(s)[2],edge(s)[1],edge(s)[0]] for s in ss]
T=5
# rows bottom to top; seen from the east, left is south (front) ... columns go south to north
cols=[end_col(True,T)]+[[side_pt(z,t/T) for t in range(T+1)] for z in zs]+[end_col(False,T)]
lower=[[c[t] for c in cols] for t in range(T+1)]
# greenhouse
def green(q,v,off=0):
    if q==1:
        z,y,x=edge(13-2*v);return [x,y,z]
    zb=lerp(-.98,2.05,q);zt=lerp(-.98,1.74,q)
    yb,xb=shoulder(min(zb,1.95) if zb>1.95 else zb)
    if zb>1.95:
        f=(zb-1.95)/.10;yb=lerp(yb,1.10,f);xb=lerp(xb,.76,f)
    s=at_z(zt,6,11) if q>0 else 6
    z2,y2,x2=edge(s)
    return [lerp(xb,x2,v)+off+.03*math.sin(math.pi*v)*min(1,q*4), lerp(yb,y2,v), lerp(zb,z2,v)]
qs=[0,.06,.12,.19,.27,.36,.5,.65,.8,.9,1]
house=[[green(q,v) for q in qs] for v in fr(0,1,3)]
def window(q0,q1,v0=.1,v1=.86,n=4,slant=0,off=.007):
    return [[green(lerp(q0,q1,i/n)-slant*(v-.5)*(1 if i==n else 0),v,off) for i in range(n+1)] for v in fr(v0,v1,3)]
parts=[]
def add(name,color,**k):
    def rd(o): return [rd(x) for x in o] if isinstance(o,(list,tuple)) else (round(o,3) if isinstance(o,float) else o)
    parts.append({"name":name,**{a:rd(b) for a,b in k.items()},"color":color})
PAINT=dict(shine=.75,mirror=.22)
black="#3a3e44"
WR=[11.2,11.6,12,12.4,12.8]
srows=[0,.5,1,1.5,2,2.5,3,3.5,4,4.5,5,6,7,8,9,10,11,*WR,13,14,15,16]
add("bonnet, roof and tail",black,skin=top_patch(srows,[-1,-.6,0,.6,1]),**PAINT)
H0,H1=-.80,.10
if not OPEN:
    add("side",black,skin=lower,mirrored=True,**PAINT)
    add("window frames",black,skin=house,mirrored=True,**PAINT)
else:
    west=lambda rows:[[[-p[0],p[1],p[2]] for p in r][::-1] for r in rows]
    add("far side",black,skin=west(lower),**PAINT)
    add("far window frames",black,skin=west(house),**PAINT)
    row=lambda z:[side_pt(z,t/T) for t in range(T+1)]
    front=[cols[0]]+[row(z) for z in zs if z<H0]+[row(H0)]
    behind=[row(H1)]+[row(z) for z in zs if z>H1]+[cols[-1]]
    for part in (front,behind): add("side",black,skin=[[c[t] for c in part] for t in range(T+1)],**PAINT)
    add("sill",black,skin=[[side_pt(z,v) for z in fr(H0,H1,3)] for v in (0,.08)],**PAINT)
    qh=[(H1+.98)/3.03,.5,.65,.8,.9,1]
    add("window frames",black,skin=[[green(q,v) for q in qh] for v in fr(0,1,3)],**PAINT)
    add("door frame",black,skin=[[green(q,v) for q in (.01,.06,.12,.2,.28,.357)] for v in (.93,1)],**PAINT)
    # inside: walls that face in, a dashboard, a wheel and a seat
    dark="#24272b"
    x0,x1,y0,y1,z0,z1=-.72,.72,.36,1.5,-.95,1.9
    lined=lambda name,rows,c=dark:add(name,c,skin=rows)
    lined("inside, far",[[[x0,y,z] for z in (z0,.4,z1)] for y in (y0,1.1)])
    lined("inside, back",[[[x,y,.62] for x in (x0,x1)] for y in (y0,1.35)])
    lined("inside, floor",[[[x,y0,z0] for x in (x0,x1)],[[x,y0,z1] for x in (x0,x1)]],"#17191c")
    lined("inside, roof",[[[x,1.55,z1] for x in (-.5,.5)],[[x,1.55,z0+.6] for x in (-.5,.5)]],"#4a4d50")
    add("dashboard","#2b2f34",block=[1.4,.62,.35],at=[0,.42,-.85],shine=.2)
    add("steering wheel","#15171a",tube=[[.38+.17*math.cos(a*math.pi/5),.98+.16*math.sin(a*math.pi/5),-.52-.06*math.sin(a*math.pi/5),.035] for a in range(10)],closed=True,round=5,steps=1,shine=.3)
    for sx in (.38,-.38):
        add("seat","#3b3f45",loft=[[0,.46,.50],[.10,.52,.56],[.17,.44,.48]],at=[sx,.52,-.12],round=10,steps=2,shine=.35)
        add("seat back","#3b3f45",loft=[[0,.48,.18,0,0],[.35,.52,.17,0,.10],[.62,.40,.12,0,.18]],at=[sx,.62,.12],round=10,steps=2,shine=.35)
        add("headrest","#3b3f45",ball=[.26,.18,.11],at=[sx,1.33,.33],round=8,steps=5,shine=.35)

glass=dict(shine=.9,mirror=.45)
add("windscreen","#4a565c",skin=top_patch(fr(6.12,7.9,4),[-.9,-.45,0,.45,.9],.008),**glass)
add("rear window","#2f363b",skin=top_patch(WR,[-.86,-.6,0,.6,.86],.012),**glass)
add("front side window","#66757a",skin=window(.055,.345),mirrored=True,**glass)
add("back side window","#454d52",skin=window(.375,.625),mirrored=True,**glass)
add("rearmost side window","#3a4146",skin=window(.65,.88,slant=.12),mirrored=True,**glass)
# chrome line under and over the windows
line=[green(q,.05,.012) for q in (.05,.2,.4,.6,.8,.93)]
add("chrome under the windows","#c4cad0",tube=[p+[.018] for p in line],round=4,steps=1,mirrored=True,shine=.8)
line=[green(q,.91,.012) for q in (.1,.2,.3,.45,.65,.86)]+[green(.93,.05,.012)]
add("chrome over the windows","#c4cad0",tube=[p+[.018] for p in line],round=4,steps=1,mirrored=True,shine=.8)
rail=[ [edge(s)[2]+.0,edge(s)[1]+.035,edge(s)[0]] for s in (8.6,9,10,10.8)]
add("roof rail","#8e959b",tube=[p+[.03] for p in rail],round=5,steps=1,mirrored=True,shine=.7)
# front
def quad(half): return lambda s:[-half(s),-half(s)/2,0,half(s)/2,half(s)]
gh=lambda s: .36+.14*min(1,(s-.55)/1.0) if s<1.9 else .50-.10*(s-1.9)/.95
fs=[.55,1.0,1.55,1.9,2.4,2.85]
add("grille frame","#c4cad0",skin=top_patch(fs,None,.012,quad(gh)),shine=.8,mirror=.3)
gi=lambda s: gh(s)-.05
fi=[.68,1.0,1.55,1.9,2.4,2.74]
add("grille","#14161a",skin=top_patch(fi,None,.02,quad(gi)),shine=.3)
for s in (1.15,1.5,1.85,2.2,2.5):
    p0=top_patch([s],None,.026,quad(lambda _:gi(s)-.01))[0]
    add("grille bar","#8e959b",tube=[p0[0]+[.016],p0[2]+[.016],p0[4]+[.016]],round=4,steps=1,shine=.6)
add("number plate","#e6e6e0",skin=top_patch([1.05,1.55],[-.3,0,.3],.045))
def lamp(u0,u1,s0,s1,off=.012): return top_patch([s0,(s0+s1)/2,s1],fr(u0,u1,2),off)
def both(name,color,skin,**k): add(name,color,skin=skin,mirrored=True,**k)
both("headlight","#2a2e33",lamp(.52,.985,2.35,3.05),shine=.9)
both("headlight glass","#eef4ff",lamp(.56,.97,2.45,2.72,.018),glow=False,shine=.9)
both("fog light","#14161a",lamp(.55,.95,.7,1.35),shine=.3)
both("fog light trim","#8e959b",lamp(.55,.95,1.0,1.06,.018),shine=.6)
add("front skid plate","#8e959b",skin=top_patch([0,.3],[-.8,-.3,.3,.8],.014),shine=.5)
# back: seen from the north, so columns run east to west
back=lambda rows:[list(r) for r in rows]
both("tail light","#c4121c",lamp(.55,.99,14.0,13.3),shine=.8)
both("tail light glass","#ff6a5a",lamp(.60,.95,13.75,13.55,.018),shine=.8)
both("reflector","#8a081c",lamp(.5,.97,15.05,14.95),shine=.6)
add("rear number plate","#e6e6e0",skin=top_patch([14.55,14.2],[.28,0,-.28][::-1],.014))
add("rear skid plate","#8e959b",skin=top_patch([16,15.55],[-.85,-.3,.3,.85],.014),shine=.5)
both("exhaust","#14161a",lamp(.55,.8,15.85,15.65,.02))
# trim
strip=[[ [side_pt(z,(y-.30)/(shoulder(z)[0]-.30))[0]+.012, y, z] for z in fr(-.72,.62,3)] for y in (.42,.47)]
add("side strip","#b4babf",skin=strip,mirrored=True,shine=.8)
for z in (-.02,.74): add("door handle","#23262b",block=[.03,.035,.16],at=[.945,.93,z],mirrored=True,shine=.7)
for z in (-.80,.10,.80):
    pts=[side_pt(z,t) for t in (.12,.4,.7,.97)]
    add("door gap","#15171a",tube=[[p[0]+.002,p[1],p[2],.012] for p in pts],round=3,steps=1,mirrored=True)
arch=[]
for w in wheels:
    a=[[ .0+side_pt(w+R*math.cos(k*math.pi/8),0)[0]+.006, .35+R*math.sin(k*math.pi/8), w-R*math.cos(k*math.pi/8), .035] for k in range(9)]
    add("wheel arch","#26292d",tube=a,round=4,steps=1,mirrored=True,shine=.3)
    d=.345
    add("tyre","#1d1f22",loft=[[0,.56,.56],[.03,2*d,2*d],[.21,2*d,2*d],[.24,.58,.58]],at=[.70,d,w],turn=[0,0,-90],round=14,steps=1,mirrored=True,shine=.1)
    def disc(x,r,n=14,c=(d,w)): return [[[x,c[0],c[1]]]*(n+1),[[x,c[0]+r*math.sin(i*2*math.pi/n),c[1]+r*math.cos(i*2*math.pi/n)] for i in range(n+1)]]
    add("wheel well","#0b0c0e",skin=disc(.72,.41)[::-1],mirrored=True)
    add("rim","#33383d",skin=disc(.946,.27)[::-1],mirrored=True,shine=.4)
    for k in range(10):
        a=k*math.pi/5
        def P(r,b): return [.952,d+r*math.sin(a+b),w+r*math.cos(a+b)]
        add("spoke","#b4babf",skin=[[P(.25,-.10),P(.25,.10)],[P(.03,-.5),P(.03,.5)]],mirrored=True,shine=.7)
    ring=[[.95,d+.255*math.sin(i*math.pi/7),w+.255*math.cos(i*math.pi/7),.03] for i in range(14)]
    add("rim edge","#b4babf",tube=ring,closed=True,round=4,steps=1,mirrored=True,shine=.7)
add("underside","#0b0c0e",block=[1.4,.35,3.9],at=[0,.24,0])
add("mirror","#2f3338",ball=[.24,.15,.13],at=[.96,1.20,-.62],round=8,steps=5,mirrored=True,shine=.7,mirror=.2)
add("aerial","#23262b",loft=[[0,.05,.14],[.07,.02,.03]],at=[0,1.66,1.35],round=6,steps=1)
if OPEN:
    # take the near door's own parts off the car and hang them on its hinge
    A=math.radians(62);hx,hz=side_pt(H0,.5)[0]-.02,H0
    def swing(p):
        x,z=p[0]-hx,p[2]-hz
        return [hx+x*math.cos(A)+z*math.sin(A),p[1],hz+z*math.cos(A)-x*math.sin(A)]
    keep=[]
    for q in parts:
        if q['name'] in ('front side window','side strip','chrome under the windows','chrome over the windows') and q.get('mirrored'):
            q=dict(q);q.pop('mirrored')
            kind='skin' if 'skin' in q else 'tube'
            if kind=='skin': far=[[[-p[0],*p[1:]] for p in r][::-1] for r in q[kind]]
            else: far=[[-p[0],*p[1:]] for p in q[kind]]
            keep.append({**q,kind:far})
            if q['name']=='front side window': keep.append({**q,'skin':[[swing(p) for p in r] for r in q['skin']]});keep.append({**q,'skin':[[swing([p[0]-.03,*p[1:]]) for p in r][::-1] for r in q['skin']]})
            elif q['name']=='chrome under the windows': keep.append({**q,'tube':[p for p in q['tube'] if p[2]>H1]})
        elif q['name']=='door handle' and q['at'][2]<H1:
            keep.append({**{k:v for k,v in q.items() if k!='mirrored'},'at':[-q['at'][0],*q['at'][1:]]})
            keep.append({**{k:v for k,v in q.items() if k!='mirrored'},'at':swing(q['at']),'turn':[0,-math.degrees(A),0]})
        else: keep.append(q)
    parts=keep
    zz=fr(H0+.01,H1-.01,4)
    skin=[[side_pt(z,t) for z in zz] for t in (.09,.35,.65,1)]
    frame=[[[*green(.055+.30*i/4,.02)][:3] for i in range(5)],[[*green(.055+.30*i/4,.12)][:3] for i in range(5)]]
    for name,sk,c in (("door",skin,black),):
        add(name,c,skin=[[swing(p) for p in r] for r in sk],**PAINT)
        add("door lining","#2b2f34",skin=[[swing([p[0]-.07,p[1],p[2]]) for p in r][::-1] for r in sk],shine=.2)
        e=[[r[-1] for r in sk],[[r[-1][0]-.07,*r[-1][1:]] for r in sk]]
        add("door edge",c,skin=[[swing(a),swing(b)] for a,b in zip(*e)],**PAINT)
    edge_=[green(.055,.08),green(.12,.86),green(.22,.90),green(.345,.90),green(.35,.05)]
    add("door window frame",black,tube=[swing(p)+[.04] for p in edge_],round=5,steps=1,**PAINT)
json_lines=",\n    ".join(json.dumps(p) for p in parts)
open('WORK/trivia-game/scenarios/gala/models/'+('suv-door-open' if OPEN else 'suv')+'.json','w').write('{\n  "about": "A black SUV, after Cashus\'s pictures of one.",\n  "parts": [\n    '+json_lines+'\n  ]\n}\n')

