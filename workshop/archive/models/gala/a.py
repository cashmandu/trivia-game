from lib import *
S=math.sin;C=math.cos
# ---- doors
def panel(m,x0,y0,x1,y1,z,wood=walnut,trim=walnutD,gild=None):
    """a raised field in a sunken frame; z is the face of the frame (negative)"""
    d=.018
    m.ring("moulding",trim,(x0,y0,x1,y1,z),(x0+.035,y0+.035,x1-.035,y1-.035,z+d))
    m.ring("bevel",trim,(x0+.035,y0+.035,x1-.035,y1-.035,z+d),(x0+.085,y0+.085,x1-.085,y1-.085,z+.004))
    m.face("field",wood,x0+.085,y0+.085,x1-.085,y1-.085,z+.004)
    if gild: m.add("gilded edge",gild,tube=[[x0+.01,y0+.01,z-.004,.022],[x1-.01,y0+.01,z-.004,.022],[x1-.01,y1-.01,z-.004,.022],[x0+.01,y1-.01,z-.004,.022]],closed=True,round=4,steps=1)
def lever(m,x,y,z,way=-1):
    m.box("lock plate",brass,x-.03,x+.03,y-.14,y+.14,z-.012,z)
    m.add("handle",brass,tube=[[x,y+.03,z,.028],[x,y+.03,z-.06,.028],[x+way*.03,y+.03,z-.07,.028],[x+way*.14,y+.025,z-.07,.024]],round=6,steps=2)
    m.add("keyhole",mat("#14110d"),ball=[.018,.03,.01],at=[x,y-.07,z-.012],round=6,steps=4)
def leaf(m,x0,x1,H,z,panels,wood=walnut,**k):
    a=len(m.parts)
    ys=sorted({0,H,*[y for p in panels for y in p]}); w=.17
    m.face("left stile",wood,x0,0,x0+w,H,z);m.face("right stile",wood,x1-w,0,x1,H,z)
    e=[0]+[y for p in panels for y in p]+[H]
    for i in range(0,len(e),2): m.face("rail",walnutH if wood is walnut else wood,x0+w,e[i],x1-w,e[i+1],z)
    for y0,y1 in panels: panel(m,x0+w,y0,x1-w,y1,z,wood,**k)
    return a
m=Model('panelled-door',"A walnut door with a raised panel and a brass handle on both sides. Hinges on the left.")
W,H=.67,3.2
leaf(m,-W,W,H,-.035,[(.33,1.0),(1.18,2.98)]); lever(m,.565,1.42,-.035); m.both(0)
for x in (-W,W):
    r=[[x,0,-.035],[x,0,.035]]; r=r if x>0 else r[::-1]
    m.add("edge",walnutD,skin=[r,[[a[0],H,a[2]] for a in r]])
m.add("top edge",walnutD,skin=[[[-W,H,-.035],[W,H,-.035]],[[-W,H,.035],[W,H,.035]]])
m.save()
m=Model('door-casing',"A walnut frame round a door, in three shades of wood, for a door 1.34 m wide and 3.2 m high.")
# All of the frame has one depth, because steps between the mouldings show as broken black lines.
# The depth is no multiple of the grain, and the frame reaches just past the wall's edge, or the two flicker.
for x in (-1,1):
    m.box("inner post",walnutD,min(x*.666,x*.72),max(x*.666,x*.72),0,3.25,-.088,.088)
    m.box("post",walnut,min(x*.72,x*.80),max(x*.72,x*.80),0,3.33,-.088,.088)
    m.box("bead",walnutD,min(x*.80,x*.82),max(x*.80,x*.82),0,3.35,-.088,.088)
    m.box("foot",walnutD,min(x*.715,x*.83),max(x*.715,x*.83),0,.24,-.1,.1)
m.box("inner lintel",walnutD,-.72,.72,3.2,3.25,-.088,.088)
m.box("lintel",walnutH,-.80,.80,3.25,3.33,-.088,.088)
m.box("cornice",walnutD,-.84,.84,3.33,3.37,-.088,.088);m.box("cornice top",walnutH,-.87,.87,3.37,3.40,-.088,.088)
m.save()
m=Model('ornate-door',"A pair of carved walnut doors in a gilded frame, with a crest over them and brass rings to pull.")
def spiral(cx,cy,r,turns,way,z,th,start=0):
    n=int(10*turns);return [[cx+way*r*(1-.8*i/n)*C(start+i/10*2*pi),cy+r*(1-.8*i/n)*S(start+i/10*2*pi),z,th*(1-.4*i/n)] for i in range(n+1)]
for sgn in (-1,1):
    x0,x1=(-1.19,-.005) if sgn<0 else (.005,1.19)
    leaf(m,x0,x1,3.12,-.05,[(.18,.72),(.90,2.28),(2.44,2.96)],gild=gold)
    cx=(x0+x1)/2
    # carving on the tall panel: a rosette, with leaves above and below
    m.add("boss",gold,ball=[.11,.11,.07],at=[cx,1.6,-.06],round=10,steps=6)
    for k in range(8):
        a=k*pi/4;m.add("petal",walnut,ball=[.10,.17,.05],at=[cx+.12*S(a),1.6+.12*C(a),-.055],turn=[0,0,-math.degrees(a)],round=6,steps=4)
    m.add("round moulding",gold,tube=[[cx+.235*C(k*pi/8),1.6+.235*S(k*pi/8),-.052,.024] for k in range(16)],closed=True,round=4,steps=1)
    for up in (1,-1):
        for side in (1,-1):
            m.add("scroll",gold,tube=[[p[0],1.6+up*(p[1]-1.6),p[2],p[3]] for p in [[cx,1.86,-.055,.028],[cx+side*.10,1.94,-.055,.03],[cx+side*.17,2.03,-.055,.026],[cx+side*.12,2.12,-.055,.024],[cx+side*.05,2.07,-.055,.02],[cx+side*.09,2.02,-.055,.016]]],round=4,steps=2)
    for y in (.45,2.70):
        m.add("diamond",walnut,loft=[[0,.46,.24],[.03,.12,.05]],at=[cx,y,-.05],turn=[-90,0,0],round=4,steps=1,facets=True)
        m.add("stud",gold,ball=[.07,.07,.05],at=[cx,y,-.085],round=8,steps=5)
    hx=-.10*(-sgn) if sgn>0 else -.10
    m.add("handle boss",brass,ball=[.12,.12,.07],at=[hx,1.42,-.055],round=10,steps=6)
    m.add("ring handle",brass,tube=[[hx+.085*C(k*pi/6),1.33+.085*S(k*pi/6),-.095,.022] for k in range(12)],closed=True,round=5,steps=1)
m.box("meeting edge",walnutD,-.025,.025,0,3.12,-.075,-.02)
m.box("back",walnutD,-1.2,1.2,0,3.12,-.045,.05)
for sgn in (-1,1):
    x=lambda a,b:(min(sgn*a,sgn*b),max(sgn*a,sgn*b))
    m.box("post",walnutD,*x(1.19,1.52),0,3.2,-.10,.1)
    m.box("gilded strip",gold,*x(1.19,1.215),0,3.12,-.115,-.1)
    m.box("column foot",walnut,*x(1.23,1.52),0,.34,-.2,-.05);m.box("foot trim",gold,*x(1.22,1.53),.34,.38,-.21,-.05)
    m.lathe("column",walnut,[(.38,.095),(.42,.10),(.46,.085),(2.74,.07),(2.78,.09)],at=[sgn*1.375,0,-.13],round=10)
    for k in range(5):
        a=(k-2)*pi/5.5; m.add("flute",gold,tube=[[sgn*1.375+.083*S(a),.5,-.13-.083*C(a),.012],[sgn*1.375+.070*S(a),2.72,-.13-.070*C(a),.012]],round=3,steps=1)
    m.lathe("capital",gold,[(2.76,.08),(2.80,.10),(2.86,.085),(2.98,.13),(3.04,.15)],at=[sgn*1.375,0,-.13],round=8)
    m.box("capital block",walnut,*x(1.22,1.53),3.04,3.12,-.24,.05)
m.box("beam",walnutH,-1.53,1.53,3.12,3.30,-.18,.1);m.box("beam trim",gold,-1.55,1.55,3.30,3.34,-.21,.1);m.box("cornice",walnutH,-1.6,1.6,3.34,3.42,-.26,.1)
for k in range(-6,7): m.box("carved block",gold,k*.2-.03,k*.2+.03,3.17,3.25,-.2,-.17)
# crest
m.add("crest",walnut,loft=[[0,1.9,.16],[.14,1.7,.16],[.30,.95,.15],[.46,.42,.14],[.56,.10,.08]],at=[0,3.42,-.08],round=12,steps=2)
m.add("shell",gold,ball=[.34,.34,.16],at=[0,3.66,-.16],round=12,steps=6)
for k in range(-3,4):
    a=k*pi/8;m.add("shell rib",brass,tube=[[0,3.55,-.24,.02],[.13*S(a),3.55+.16*C(a),-.25,.03],[.2*S(a),3.55+.26*C(a),-.2,.02]],round=4,steps=1)
for s_ in (-1,1):
    m.add("crest scroll",gold,tube=spiral(s_*.62,3.60,.17,1.6,-s_,-.17,.05,pi/2),round=5,steps=1)
    m.add("crest line",gold,tube=[[s_*1.5,3.46,-.17,.03],[s_*1.1,3.47,-.17,.05],[s_*.8,3.62,-.17,.05],[s_*.62,3.77,-.17,.05]],round=5,steps=3)
m.save()
# ---- ropes
def post(m,x=0,z=0):
    m.lathe("post",brass,[(0,.16),(.025,.16),(.05,.13),(.075,.07),(.10,.034),(.80,.030),(.82,.055),(.85,.055),(.87,.028),(.90,.03)],at=[x,0,z],round=12)
    m.add("ball",brass,ball=[.10,.10,.10],at=[x,.94,z],round=10,steps=7)
def swag(m,x0,x1,top,low,z=0):
    n=8;pts=[[lerp(x0,x1,i/n),low+(top-low)*(2*i/n-1)**2,z,.055] for i in range(n+1)]
    m.add("rope",mat("#9a1c2a",.25),tube=pts,round=8,steps=2)
    for a,b in ((0,1),(n,n-1)): m.add("hook",brass,tube=[[*pts[a][:3],.05],[lerp(pts[a][0],pts[b][0],.55),lerp(pts[a][1],pts[b][1],.55),z,.068]],round=8,steps=1)
m=Model('brass-post',"A brass barrier post.");post(m);m.save()
m=Model('velvet-rope',"A red velvet rope hanging between two posts, with brass ends.");swag(m,-.5,.5,.40,.03);m.save()
m=Model('rope-barrier',"Two brass posts with a velvet rope between them.");post(m,-.38);post(m,.38);swag(m,-.35,.35,.80,.46);m.save()
# ---- lamps
m=Model('ceiling-panel',"A flat ceiling light: a glowing panel in a thin metal frame.")
m.box("frame",mat("#8d8d92",.4),-.5,.5,.02,.06,-.5,.5);m.box("glass",glow("#ffecd0"),-.47,.47,0,.02,-.47,.47);m.save()
m=Model('wall-sconce',"A brass wall light with a frosted glass tube.")
m.lathe("glass",glow("#ffe2b0"),[(.09,.055),(.12,.062),(.32,.062),(.35,.055)],round=10)
m.lathe("lower cup",brass,[(0,.01),(.02,.03),(.05,.05),(.09,.07),(.12,.078)],round=12);m.lathe("upper cup",brass,[(.32,.078),(.35,.07),(.38,.05),(.40,.02),(.42,.012)],round=12)
for k in range(4): m.add("rod",brass,tube=[[.072*C(k*pi/2+.8),.1,.072*S(k*pi/2+.8),.012],[.072*C(k*pi/2+.8),.34,.072*S(k*pi/2+.8),.012]],round=4,steps=1)
m.save()
m=Model('street-lantern',"The glass head of a street lamp.")
m.lathe("glass",glow("#ffdca8"),[(0,.13),(.2,.2)],round=8,facets=True);m.lathe("rim",mat("#3a4256",.35),[(.19,.21),(.22,.25)],round=8,facets=True)
for k in range(8):
    a=(k)*pi/4;m.add("bar",mat("#3a4256",.35),tube=[[.135*C(a),0,.135*S(a),.02],[.205*C(a),.2,.205*S(a),.02]],round=3,steps=1)
m.save()
m=Model('stone-plinth',"A plinth of pale stone, with a foot and a cap.")
st=mat("#a99f8c",.1,speckle=["#a99f8c","#b1a795","#a09681"],grain=.05)
m.box("foot",st,-.5,.5,0,.07,-.5,.5);m.box("foot step",st,-.475,.475,.07,.11,-.475,.475);m.box("body",st,-.45,.45,.11,.88,-.45,.45);m.box("cap step",st,-.475,.475,.88,.93,-.475,.475);m.box("cap",st,-.5,.5,.93,1,-.5,.5);m.save()
