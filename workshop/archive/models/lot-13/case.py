import sys;sys.path.insert(0,'WORK/chase/gen');from lib import *
B=mat("#a88743",.55,.18,speckle=["#a88743","#ae8d48","#a1803e"],grain=.02)
BL=mat("#c9a75c",.7,.25);BD=mat("#7a6030",.5,.1);SEAM=mat("#4d3b1d",.2)
LEA=mat("#6b3a22",.35);STEEL=mat("#d9c07a",.85,.3);HOLE=mat("#17110a")
VEL=mat("#3a0f1c",.05,speckle=["#3a0f1c","#421222","#340c18"],grain=.012)
W,D,T=.42,.30,.13   # width, depth of the shell (height when standing), thickness
def corner(m,x,y,z): m.add("corner",BL,ball=[.034,.034,.034],at=[x,y-.017,z],round=8)
# --- closed, standing on its base, handle on top
m=Model("lot-13-case","Lot 13: a small locked brass case, standing, with its handle on top.")
H=.275
m.box("shell",B,-W/2,W/2,0,H,-T/2,T/2)
m.box("seam",SEAM,-W/2-.001,W/2+.001,.001,H+.001,-.003,.003)
for s in(-1,1):   # raised rims round both faces, and a panel inside
    z0=s*T/2;z1=z0+s*.006;a,b=min(z0,z1),max(z0,z1)
    for (x0,x1,y0,y1) in((-W/2,W/2,0,.02),(-W/2,W/2,H-.02,H),(-W/2,-W/2+.02,.02,H-.02),(W/2-.02,W/2,.02,H-.02)): m.box("rim",BL,x0,x1,y0,y1,a,b)
    m.box("groove",BD,-W/2+.02,W/2-.02,.02,.026,min(z0,z0+s*.002),max(z0,z0+s*.002))
    m.box("groove",BD,-W/2+.02,W/2-.02,H-.026,H-.02,min(z0,z0+s*.002),max(z0,z0+s*.002))
    for x in(-W/2+.012,W/2-.012):
        for y in(.012,H-.012): corner(m,x,y+.005,s*(T/2-.002))
# strap across the front, lock plate with its keyhole, two latches
f=-T/2
m.box("lock plate",STEEL,-.036,.036,.142,.205,f-.014,f)
m.box("lock rim",BD,-.041,.041,.137,.21,f-.007,f)
m.add("keyhole",HOLE,ball=[.017,.017,.006],at=[0,.172,f-.014],round=8)
m.box("keyhole slot",HOLE,-.004,.004,.155,.176,f-.0165,f-.013)
for x in(-.13,.13):
    m.box("latch",STEEL,x-.016,x+.016,.175,.225,f-.012,f);m.box("latch pin",BD,x-.008,x+.008,.19,.2,f-.016,f-.011)
m.box("flap edge",BD,-W/2+.02,W/2-.02,.178,.183,f-.003,f)
# handle
for x in(-.075,.075): m.box("handle foot",STEEL,x-.014,x+.014,H,H+.018,-.014,.014)
m.add("handle",LEA,tube=[[-.075,H+.012,0,.017],[-.066,H+.042,0,.021],[-.04,H+.056,0,.025],[.04,H+.056,0,.025],[.066,H+.042,0,.021],[.075,H+.012,0,.017]],round=8)
m.save()
# --- lying flat: the body, open at the top, and its lid. Hinge at the north, handle at the south
bh=.09
b=Model("lot-13-case-body","Lot 13 lying flat with its lid off: a velvet bed with a round hollow.")
b.box("bottom",B,-W/2,W/2,0,.012,-D/2,D/2)
for x0,x1,z0,z1 in((-W/2,W/2,-D/2,-D/2+.012),(-W/2,W/2,D/2-.012,D/2),(-W/2,-W/2+.012,-D/2,D/2),(W/2-.012,W/2,-D/2,D/2)): b.box("side",B,x0,x1,0,bh,z0,z1)
for x0,x1,z0,z1 in((-W/2-.003,W/2+.003,-D/2-.003,-D/2+.014),(-W/2-.003,W/2+.003,D/2-.014,D/2+.003),(-W/2-.003,-W/2+.014,-D/2,D/2),(W/2-.014,W/2+.003,-D/2,D/2)):
    b.box("rim",BL,x0,x1,bh-.012,bh,z0,z1);b.box("rim",BL,x0,x1,0,.014,z0,z1)
R=.05  # the hollow: a ring of velvet round a round hole
n=20;top=bh-.022
def rect(a):
    c,s=math.cos(a),math.sin(a);k=min((W/2-.012)/abs(c) if abs(c)>1e-9 else 9,(D/2-.012)/abs(s) if abs(s)>1e-9 else 9);return [k*c,top,k*s]
A=sorted({2*pi*i/n for i in range(n)}|{sx*math.atan2(D/2-.012,W/2-.012)+o for sx in(1,-1) for o in(0,pi)},key=lambda a:a%(2*pi));A=[a%(2*pi) for a in A];A.append(A[0]+2*pi)
circ=lambda r,y:[[r*math.cos(a),y,r*math.sin(a)] for a in A]
b.add("velvet",VEL,skin=[[rect(a) for a in A],circ(R+.006,top)],facets=True)
b.add("hollow edge",mat("#571a2c",.1),skin=[circ(R+.006,top),circ(R,top-.006)])
b.add("hollow",mat("#2a0a14"),skin=[circ(R,top-.006),circ(R-.004,top-.03),circ(.001,top-.032)])
for x in(-.13,.13): b.box("latch",STEEL,x-.016,x+.016,.045,bh,-D/2-.012,-D/2)
b.box("lock plate",STEEL,-.036,.036,.03,bh-.004,-D/2-.013,-D/2)
for x in(-.075,.075): b.box("handle foot",STEEL,x-.014,x+.014,.03,.055,-D/2-.03,-D/2)
b.add("handle",LEA,tube=[[-.075,.042,-D/2-.02,.017],[-.066,.042,-D/2-.045,.021],[-.04,.042,-D/2-.056,.025],[.04,.042,-D/2-.056,.025],[.066,.042,-D/2-.045,.021],[.075,.042,-D/2-.02,.017]],round=8)
b.save()
lh=T-bh
l=Model("lot-13-case-lid","The lid of Lot 13, lying flat as when shut. Its hinge is along the north edge.")
l.box("top",B,-W/2,W/2,lh-.012,lh,-D/2,D/2)
for x0,x1,z0,z1 in((-W/2,W/2,-D/2,-D/2+.012),(-W/2,W/2,D/2-.012,D/2),(-W/2,-W/2+.012,-D/2,D/2),(W/2-.012,W/2,-D/2,D/2)): l.box("side",B,x0,x1,0,lh,z0,z1)
for x0,x1,z0,z1 in((-W/2-.003,W/2+.003,-D/2-.003,-D/2+.017),(-W/2-.003,W/2+.003,D/2-.017,D/2+.003),(-W/2-.003,-W/2+.017,-D/2,D/2),(W/2-.017,W/2+.003,-D/2,D/2)): l.box("rim",BL,x0,x1,lh-.004,lh+.004,z0,z1)
l.box("lining",VEL,-W/2+.012,W/2-.012,lh-.018,lh-.012,-D/2+.012,D/2-.012)
for x in(-W/2+.01,W/2-.01):
    for z in(-D/2+.01,D/2-.01): l.add("corner",BL,ball=[.034,.03,.034],at=[x,lh-.022,z],round=8)
l.save()
