from lib import *
S=math.sin;C=math.cos
# ---- salon
m=Model('desk-lamp',"A brass desk lamp with a jointed arm, lit under its shade.")
m.lathe("base",brass,[(0,.075),(.012,.078),(.022,.06),(.03,.02),(.05,.018)],at=[.05,0,0],round=12)
m.add("arm",brass,tube=[[.05,.04,0,.014],[.14,.34,0,.014]],round=5,steps=1);m.add("upper arm",brass,tube=[[.14,.34,0,.013],[-.02,.50,0,.013]],round=5,steps=1)
for x,y in((.05,.07),(.14,.34),(-.02,.50)): m.add("joint",brass,ball=[.032,.032,.032],at=[x,y,0],round=7,steps=5)
m.add("shade",brass,loft=[[0,.17,.17],[.05,.15,.15],[.09,.09,.09],[.13,.05,.05],[.15,.03,.03]],at=[-.075,.345,0],turn=[0,0,-22],round=12,steps=2)
m.add("bulb",glow("#fff2c8"),loft=[[-.006,.145,.145],[.002,.155,.155]],at=[-.075,.345,0],turn=[0,0,-22],round=12,steps=1)
m.save()
wood=mat("#a87a48",.2,speckle=["#a87a48","#b48652","#99703f"],grain=[.02,.3,.02])
m=Model('canvas-roller',"A tall wooden roller with iron ends.")
m.lathe("wood",wood,[(.12,.15),(2.08,.15)],round=14)
m.lathe("lower end",iron,[(0,.03),(.06,.03),(.07,.19),(.12,.195),(.14,.155)],round=14);m.lathe("upper end",iron,[(2.06,.155),(2.08,.195),(2.13,.19),(2.14,.03),(2.2,.03)],round=14);m.save()
m=Model('iron-screw',"A tall iron screw, as on a printing press.")
p=[]
for i in range(27): p+=[(.05+i*.085,.036),(.05+i*.085+.0425,.05)]
m.lathe("screw",iron,[(0,.05),(.04,.05)]+p+[(2.3,.04)],round=8);m.save()
m=Model('press-plate',"The heavy iron plate of a paper press, with ribs and bolts.")
m.box("plate",iron,-.44,.44,0,.08,-.44,.44);m.box("rim",mat("#2c2a28",.3),-.45,.45,.02,.05,-.45,.45)
for a in(-.3,0,.3): m.box("rib",iron,a-.03,a+.03,.08,.16,-.42,.42)
m.box("cross rib",iron,-.42,.42,.08,.14,-.04,.04);m.lathe("socket",iron,[(.08,.10),(.2,.08)],round=10)
for x in(-.38,.38):
    for z in(-.38,.38): m.lathe("bolt",mat("#5a5550",.5),[(.08,.03),(.11,.03)],at=[x,0,z],round=6)
m.save()
m=Model('copper-bell',"A great copper bell going green, open below and hollow.")
out=[(0,.875),(.05,.87),(.16,.79),(.35,.70),(.7,.62),(1.15,.565),(1.6,.52),(1.85,.45),(1.98,.32),(2.03,.12)]
rows=lambda pr,n,rev=False:[[[r*S(-k*2*pi/n),y,-r*C(k*2*pi/n)][:3] for k in (range(n+1) if not rev else range(n,-1,-1))] for y,r in pr]
def shell(name,mt,pr,n,inside=False):
    # seen from the south, east is on the right
    rr=[[[r*S(k*2*pi/n),y,-r*C(k*2*pi/n)] for k in range(n+1)] for y,r in pr]
    m.add(name,mt,skin=[r[::-1] for r in rr] if inside else rr)
shell("bell",copper,out,20)
inn=[(.0,.80),(.06,.80),(.2,.72),(.4,.64),(.7,.57),(1.15,.515),(1.6,.47),(1.8,.40),(1.9,.25),(1.93,.0)]
def dark(lo,hi,c): # the further in, the less light gets there
    f=lambda h,k:'#'+''.join('%02x'%round(int(h[i:i+2],16)*k) for i in(1,3,5))
    shell("inside",mat(f("#5f3a26",c),.1,speckle=[f(x,c) for x in["#5f3a26","#6b432c","#533020","#5f3a26","#4d5e50"]],grain=.03),inn[lo:hi+1],20,True)
for lo,hi,c in((0,2,.85),(2,3,.6),(3,4,.42),(4,5,.28),(5,6,.18),(6,9,.1)): dark(lo,hi,c)
shell("lip",copper,[(0,.875),(0,.80)][::-1],20)
for y in(.24,.30,1.62): m.add("band",mat("#c07a4a",.6,.2),tube=[[ (lambda r:r)(__import__('numpy').interp(y,[a for a,_ in out],[b for _,b in out])+.004)*C(k*pi/10),y,(__import__('numpy').interp(y,[a for a,_ in out],[b for _,b in out])+.004)*S(k*pi/10),.03] for k in range(20)],closed=True,round=4,steps=1)
for a in(0,pi/2): m.add("crown",copper,tube=[[.12*C(a),2.0,.12*S(a),.06],[.13*C(a),2.2,.13*S(a),.06],[0,2.27,0,.06],[-.13*C(a),2.2,-.13*S(a),.06],[-.12*C(a),2.0,-.12*S(a),.06]],round=6,steps=2)
m.save()
m=Model('bell-clapper',"The iron clapper of a bell.")
m.lathe("shaft",iron,[(.22,.05),(.5,.04),(.95,.045),(1.0,.05)],round=8);m.add("ball",iron,ball=[.35,.36,.35],at=[0,.18,0],round=12,steps=8)
m.add("eye",iron,tube=[[.07*C(k*pi/5),1.09+.08*S(k*pi/5),0,.05] for k in range(10)],closed=True,round=6,steps=1);m.save()
hung=m.parts;m=Model('copper-bell-with-clapper',"The great copper bell with its clapper hanging inside.")
bell=json.load(open(M+'copper-bell.json'))['parts']
for q in hung:
    q=dict(q)
    if 'tube' in q: q['tube']=[[v[0],v[1]+.62,*v[2:]] for v in q['tube']]
    else: q['at']=[q['at'][0],round(q['at'][1]+.62,3),q['at'][2]]
    bell.append(q)
m.parts=bell;m.save()
def curtain(name,about,W,H,folds,colors,deep=.07):
    m=Model(name,about);n=folds*8
    def pt(i,y,off):
        t=i/n;u=t*folds*2*pi
        amp=deep*(.55+.45*(1-y/H))
        return [(t-.5)*(W-.02)-.018*S(2*u),y,-amp*C(u)*(1 if .06*H<y else 1)+.02*S(5*t+2*y)+off]
    ys=[0,.35*H,.7*H,.93*H,H]
    bands=[(-1,1,colors[0]),(1,3,colors[1]),(3,5,colors[2]),(5,7,colors[1])] # ridge, side, valley, side
    for f in range(folds+1):
        for a,b,c in bands:
            i0,i1=max(0,f*8+a),min(n,f*8+b)
            if i1>i0: m.add("fold",mat(c,.12),skin=[[pt(i,y,-.012) for i in range(i0,i1+1)] for y in ys])
    m.add("back of the cloth",mat(colors[2]),skin=[[pt(i,y,.012) for i in range(0,n+1,2)][::-1] for y in ys[::2]])
    m.save()
curtain('red-curtain',"A red velvet curtain in deep folds.",1.6,2.7,8,("#9a1a2a","#75121f","#480a13"))
curtain('black-curtain',"A black curtain in deep folds.",1.6,2.7,8,("#332d3a","#262130","#141118"))
curtain('stage-curtain',"One half of a tall red stage curtain.",2.43,6.8,10,("#9a1a2a","#75121f","#480a13"),.1)
from a import panel
m=Model('oak-panelling',"A piece of wooden wall panelling that can swing open like a door.")
w=mat("#7a4e2e",.3,speckle=["#7a4e2e","#845635","#6e4527"],grain=[.03,.4,.03])
P=[(-.36,.12,-.03,.62),(.03,.12,.36,.62),(-.36,.80,-.03,2.1),(.03,.80,.36,2.1)]
for x0,y0,x1,y1 in P: panel(m,x0,y0,x1,y1,-.03,w)
for x0,x1 in((-.45,-.36),(-.03,.03),(.36,.45)): m.face("stile",w,x0,0,x1,2.3,-.03)
for y0,y1 in((0,.12),(.62,.80),(2.1,2.3)):
    for x0,x1 in((-.36,-.03),(.03,.36)): m.face("rail",w,x0,y0,x1,y1,-.03)
m.box("rail moulding",walnutD,-.45,.45,.69,.74,-.05,-.03);m.box("cornice",walnutD,-.45,.45,2.22,2.3,-.06,-.03);m.box("skirting",walnutD,-.45,.45,0,.08,-.05,-.03)
m.box("back",walnutD,-.45,.45,0,2.3,-.025,.03);m.save()
def sheet(name,about,W,H,cols,curl):
    m=Model(name,about);n=8
    pt=lambda i,y,o:[(i/n-.5)*W,y,curl*S(i/n*pi*2+y*1.3)+.5*curl*S(y*3)+o]
    ys=fr(0,H,5)
    m.add("cloth",mat(cols[0],speckle=cols,grain=.012),skin=[[pt(i,y,-.004) for i in range(n+1)] for y in ys]);m.add("back",mat(cols[1]),skin=[[pt(i,y,.004) for i in range(n+1)][::-1] for y in ys]);m.save()
sheet('loose-canvas',"A sheet of painter's canvas, waving a little.",1.3,2,["#d8ccb0","#cec1a4","#e0d5bb"],.07)
m=Model('dinner-plate',"A china plate with a blue rim, hung on a wall.")
t=[90,0,0]
m.add("china",mat("#dfe3e6",.7,.15),loft=[[-.03,.22,.22],[-.02,.24,.24],[0,.40,.40],[.004,.39,.39]],at=[0,.2,-.02],turn=[90,0,0],round=18,steps=1)
def disc(r0,r1,z0,z1,n=18): return [[[r0*S(k*2*pi/n),.2-r0*C(k*2*pi/n),z0] for k in range(n+1)],[[r1*S(k*2*pi/n),.2-r1*C(k*2*pi/n),z1] for k in range(n+1)]]
m.parts=[]
ch=mat("#dfe3e6",.7,.15);bl=mat("#3f62a0",.7,.15)
f=lambda a,b:[r[::-1] for r in disc(*a,*b)] 
R=[(0,-.012),(.115,-.012),(.13,-.022),(.15,-.028),(.19,-.036),(.2,-.034)]
cs=[ch,ch,ch,bl,bl]
for (r0,z0),(r1,z1),c in zip(R,R[1:],cs): m.add("china",c,skin=[[[p[0],p[1],p[2]] for p in r] for r in disc(r0,r1,z0,z1)][::-1])
m.add("back",mat("#b9bdc2",.4),skin=disc(0,.2,-.0,-.032))
m.add("flower",bl,ball=[.11,.11,.008],at=[0,.2,-.012],round=5,steps=4)
m.save()

m=Model('flood-light',"A square floodlight in a metal frame, shining both ways.")
m.box("glass",glow("#ffecd0"),-.18,.18,.03,.39,-.05,.05)
fm=mat("#3a3a40",.4)
for x in(-.195,.195): m.box("frame",fm,x-.015,x+.015,0,.42,-.06,.06)
for y in(0,.39): m.box("frame",fm,-.21,.21,y,y+.03,-.06,.06)
m.save()
