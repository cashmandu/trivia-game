from lib import *
S=math.sin;C=math.cos
gilt=mat("#b08a48",.6,.15)
# ---- a row of six gilded chairs, front to the south
m=Model('chair-row',"Six gilded chairs with red velvet, side by side.")
vel=mat("#8f1a28",.15)
for k in range(6):
    x=(k-2.5)*.515
    m.add("seat",vel,block=[.40,.09,.40],taper=.92,at=[x,.40,-.02])
    m.box("seat frame",gilt,x-.215,x+.215,.35,.405,-.235,.20)
    m.add("back",vel,loft=[[.52,.33,.07],[.70,.39,.09],[.84,.30,.07]],at=[x,0,.19],round=8,steps=1)
    m.add("back frame",gilt,tube=[[x-.17,.44,.20,.035],[x-.215,.70,.215,.035],[x-.12,.88,.22,.035],[x,.905,.22,.035],[x+.12,.88,.22,.035],[x+.215,.70,.215,.035],[x+.17,.44,.20,.035]],round=4,steps=1)
    for s in(-1,1):
        m.add("arm",gilt,tube=[[x+s*.215,.64,.20,.03],[x+s*.225,.62,-.05,.035],[x+s*.215,.40,-.12,.03]],round=4,steps=1)
        m.add("front leg",gilt,tube=[[x+s*.19,.36,-.21,.05],[x+s*.20,0,-.225,.028]],round=4,steps=1)
        m.add("back leg",gilt,tube=[[x+s*.17,.36,.18,.045],[x+s*.18,0,.235,.028]],round=4,steps=1)
m.save()
# ---- lectern
w=mat("#7a4a2c",.4,speckle=["#7a4a2c","#845233","#6d4126"],grain=[.03,.25,.03]);d=mat("#5e3721",.35)
m=Model('lectern',"A carved wooden lectern with a sloping top.")
for y0,y1,r in((0,.06,.25),(.06,.10,.225),(.10,.15,.20),(.15,.19,.165)): m.box("foot",w if y1<.12 else d,-r,r,y0,y1,-r*.85,r*.85)
m.box("shaft",w,-.12,.12,.19,.86,-.10,.10)
for x in(-.115,.115):
    for z in(-.095,.095): m.lathe("column",d,[(.19,.035),(.23,.022),(.80,.02),(.84,.036)],at=[x,0,z],round=7)
for y0,y1,r in((.84,.88,.16),(.88,.93,.19),(.93,.96,.215)): m.box("capital",d if y0==.88 else w,-r,r,y0,y1,-r*.85,r*.85)
# the speaker stands to the north; the top slopes down to them
m.add("top side",w,skin=[[[-.28,.96,-.22],[.28,.96,-.22]],[[-.30,1.18,-.24],[.30,1.18,-.24]]])
m.add("top",w,skin=[[[.305,1.05,.24],[-.305,1.05,.24]][::-1],[[-.305,1.2,-.25],[.305,1.2,-.25]]][::-1])
m.add("top slab",d,skin=[[[-.305,1.17,-.25],[.305,1.17,-.25]],[[-.305,1.2,-.25],[.305,1.2,-.25]]])
for s in(-1,1):
    q=[[s*.29,.96,-.22],[s*.29,.96,.22]];r=[[s*.30,1.18,-.24],[s*.30,1.04,.24]]
    if s<0:q,r=q[::-1],r[::-1]
    m.add("cheek",w,skin=[q,r])
m.add("back",w,skin=[[[.29,.96,.22],[-.29,.96,.22]],[[.30,1.04,.24],[-.30,1.04,.24]]]);m.add("lip",d,tube=[[-.30,1.07,.24,.035],[.30,1.07,.24,.035]],round=5,steps=1)
m.save()
# ---- grand piano
lac=mat("#26262c",.85,.3);gw=mat("#9a6a38",.3,speckle=["#9a6a38","#a57542","#8d5f30"],grain=[.03,.03,.3]);plate=mat("#b88a3e",.6,.2)
O=[(-.74,-1.02),(-.37,-1.02),(0,-1.02),(.37,-1.02),(.74,-1.02),(.745,-.6),(.74,-.2),(.70,.08),(.56,.27),(.40,.42),(.29,.62),(.20,.82),(.05,.98),(-.18,1.05),(-.42,1.03),(-.63,.90),(-.73,.65),(-.745,.2),(-.745,-.4),(-.745,-.8)]
def loop(y,k=1,cx=-.2,cz=-.1,pts=O): r=[[cx+(x-cx)*k,y,cz+(z-cz)*k] for x,z in pts];return r+[r[0]]
def rim(m,name,mt,pts,y0,y1): m.add(name,mt,skin=[[[x,y0,z] for x,z in pts+pts[:1]],[[x,y1,z] for x,z in pts+pts[:1]]],)
m=Model('grand-piano',"A black grand piano with its lid up. The keys are on the south side, and it opens to the east.")
rim(m,"case",lac,O,.60,.95)
m.add("case edge",lac,skin=[loop(.95),loop(.95,.95)]);inner=[(p[0],p[2]) for p in loop(0,.95)[:-1]]
m.add("inside of the case",mat("#5a3a22",.3),skin=[loop(.85,.95)[::-1],loop(.95,.95)[::-1]])
m.add("iron frame",plate,skin=[loop(.85,.95),loop(.85,0)])
for k in range(5): m.add("frame bar",plate,tube=[[-.55+k*.24,.87,-.55,.03],[-.5+k*.17,.87,[.75,.85,.7,.4,.15][k],.03]],round=4,steps=1)
m.add("strings",mat("#d8c8a0",.8),skin=[[[-.6,.89,-.5],[.62,.89,-.5]],[[-.55,.89,.6],[.1,.89,.5]]],)
m.parts[-1].update(speckle=["#d8c8a0"],grain=[.018,1,3],holes=.5)
m.add("underside",gw,skin=[loop(.62,0),loop(.62,.97)]);m.add("under edge",lac,skin=[loop(.60,.93),loop(.60)])
for a,b in(((-.6,-.7),(.55,-.7)),((-.65,-.25),(.62,-.25)),((-.6,-.7),(.35,.4)),((-.2,-.7),(.1,.85)),((-.68,.1),(-.2,.98)),((.55,-.7),(-.3,.9)),((-.68,.45),(.3,.45))):
    m.add("beam",mat("#7d5128",.25),tube=[[a[0],.60,a[1],.07],[b[0],.60,b[1],.07]],round=4,steps=1)
for x,z in((-.62,-.78),(.62,-.78),(-.38,.80)):
    m.add("leg",lac,loft=[[.04,.075,.075],[.09,.09,.09],[.34,.11,.11],[.40,.16,.16],[.58,.19,.19],[.62,.19,.19]],at=[x,0,z],round=8,steps=1);m.add("wheel",brass,ball=[.05,.06,.06],at=[x,.03,z],round=8,steps=5)
# keyboard
m.box("key bed",lac,-.74,.74,.60,.70,-1.10,-.80)
m.box("white keys",mat("#ece8da",.5),-.62,.62,.70,.735,-1.09,-.92)
m.add("gaps",mat("#77746a"),skin=[[[-.62,.737,-1.09],[.62,.737,-1.09]],[[-.62,.737,-.92],[.62,.737,-.92]]]);m.parts[-1].update(speckle=["#77746a"],grain=[.012,1,1],holes=.75)
for k in range(28):
    if k%7 in(2,6): continue
    x=-.62+(k+1)*1.24/28;m.box("black key",mat("#1a1a1e",.6),x-.012,x+.012,.735,.76,-1.04,-.92)
for s in(-1,1): m.box("cheek",lac,min(s*.63,s*.745),max(s*.63,s*.745),.60,.88,-1.10,-.86)
m.box("fallboard",lac,-.63,.63,.70,.93,-.92,-.89)
m.add("music stand",lac,skin=[[[-.32,.95,-.62],[.32,.95,-.62]],[[-.30,1.22,-.50],[.30,1.22,-.50]]]);m.add("music stand back",lac,skin=[[[.32,.95,-.61],[-.32,.95,-.61]],[[.30,1.22,-.49],[-.30,1.22,-.49]]])
for s in(-1,1): m.add("lyre",lac,tube=[[s*.05,.62,-.72,.03],[s*.09,.40,-.72,.03],[s*.05,.16,-.72,.03]],round=5,steps=2)
m.box("pedal box",lac,-.12,.12,.10,.18,-.77,-.67)
for x in(-.06,0,.06): m.add("pedal",brass,tube=[[x,.11,-.77,.02],[x,.10,-.86,.026]],round=5,steps=1)
# lid, hinged on the west
A=math.radians(38);hx=-.745
LO=[(x,z) for x,z in O[5:20]];LO=[(.745,-.55)]+LO[1:-2]+[(-.745,-.55)]
def lift(x,o,z): X=x-hx;return [hx+X*C(A)-o*S(A),.96+X*S(A)+o*C(A),z]
def lp(k,o): r=[lift(-.2+(x+.2)*k,o,.15+(z-.15)*k) for x,z in LO];return r+[r[0]]
m.add("lid",lac,skin=[lp(1,.025),lp(0,.025)]);m.add("under the lid",mat("#4a3020",.7,.25),skin=[lp(0,0),lp(1,0)]);m.add("lid edge",lac,skin=[lp(1,0),lp(1,.025)])
p0=lift(.62,0,-.35);m.add("prop",lac,tube=[[.66,.95,-.35,.025],[p0[0],p0[1],p0[2],.025]],round=5,steps=1)
m.save()
m=Model('piano-straps',"Four straps that hold a hanging piano.")
stp=mat("#b9a684",.05)
for x,z in((-.6,-.7),(.6,-.7),(-.6,.6),(.35,.6)): m.add("strap",stp,tube=[[x,0,z,.07],[x*.25,1.5,z*.25,.07]],round=6,steps=1,flat=.25)
m.save()
m=Model('piano-key',"One white piano key with the black one beside it.")
m.box("wood",mat("#b58a58",.2),-.035,.035,.18,.5,-.03,.03);m.box("ivory",mat("#ece8da",.5),-.07,.035,0,.22,-.035,.03);m.box("ivory top",mat("#ece8da",.5),-.07,.0,.22,.32,-.035,.03);m.box("ebony",mat("#1a1a1e",.6),.005,.045,.2,.42,-.06,-.02);m.save()
# ---- chandelier
m=Model('crystal-chandelier',"A gilded chandelier with three rings, candles and strings of crystal.")
cr=dict(color="#dce8f2",glow=True,speckle=["#f4f8ff","#c3d0dd","#9fb0c0","#ffe9bd"],grain=.03,holes=.42)
def cone(name,prof,n=20):
    r=lambda rev:[[[rr*S(k*2*pi/n),y,-rr*C(k*2*pi/n)] for k in (range(n,-1,-1) if rev else range(n+1))] for y,rr in prof]
    m.add(name,cr,skin=r(False));m.add(name,cr,skin=r(True))
cone("crystal strings",[(1.02,.42),(1.12,.27),(1.32,.15),(1.55,.09)])
cone("crystal strings",[(.60,.70),(.68,.52),(.82,.40),(1.0,.36)])
cone("crystal skirt",[(.34,.66),(.50,.72)]);cone("crystal skirt",[(.12,.40),(.34,.52)]);cone("crystal skirt",[(0,.10),(.12,.24),(.2,.30)]);cone("crystal skirt",[(.88,.40),(1.0,.44)])
def hoop(r,y,th,n=20): m.add("ring",gold,tube=[[r*C(k*2*pi/n),y,r*S(k*2*pi/n),th] for k in range(n)],closed=True,round=5,steps=1)
hoop(.72,.54,.05);hoop(.52,.35,.035,16);hoop(.30,.2,.03,14);hoop(.43,1.02,.04,16);hoop(.12,1.56,.04,8)
m.lathe("stem",gold,[(.0,.01),(.03,.05),(.08,.03),(.55,.03),(.6,.07),(.68,.03),(1.5,.025),(1.56,.10),(1.62,.05),(1.70,.02),(1.78,.02)],round=8)
for r,y,n in((.72,.54,12),(.43,1.02,6)):
    for k in range(n):
        a=(k+.5)*2*pi/n;x,z=r*C(a),r*S(a)
        m.add("arm",gold,tube=[[0,y-.02 if n==6 else y+.05,0,.02],[x*.6,y-.06,z*.6,.02],[x,y,z,.025]],round=4,steps=1)
        m.lathe("cup",gold,[(y+.02,.02),(y+.05,.045)],at=[x,0,z],round=6);m.lathe("candle",mat("#efe2c0"),[(y+.05,.02),(y+.16,.02)],at=[x,0,z],round=5);m.add("flame",glow("#fff3c4"),loft=[[y+.16,.01,.01],[y+.185,.035,.035],[y+.24,.004,.004]],at=[x,0,z],round=5,steps=1)
m.save()
m=Model('gold-chain',"A length of gilded chain.")
for k in range(9):
    y=.057+k*.1135;m.add("link",gold,tube=[[ (.035*S(a) if k%2 else 0),y+.075*C(a),(0 if k%2 else .035*S(a)),.02] for a in [i*pi/4 for i in range(8)]],closed=True,round=4,steps=1)
m.save()
# ---- stage
m=Model('stage-steps',"Two wooden steps with rounded edges.")
st=mat("#7a4e2e",.35,speckle=["#7a4e2e","#845635","#6e4527"],grain=[.4,.03,.03])
m.box("lower step",st,-.8,.8,0,.31,-.4,0);m.box("lower tread",mat("#8d5c37",.4),-.82,.82,.31,.335,-.43,0);m.box("upper step",st,-.8,.8,0,.645,0,.4);m.box("upper tread",mat("#8d5c37",.4),-.82,.82,.645,.67,-.03,.4);m.save()
cw=mat("#8a6a44",.05,speckle=["#8a6a44","#957450","#7c5e3b","#6e5233"],grain=[.35,.04,.35]);cd=mat("#6a4e30",.05)
m=Model('crocodile-crate',"A big wooden crate, open to the south, with straw inside.")
H=1.3
for k in range(5):
    y0,y1=k*.26,k*.26+.245
    m.box("back plank",cw,-.88,.88,y0,y1,.55,.59)
    for s in(-1,1): m.box("side plank",mat("#8a6a44",.05,speckle=["#8a6a44","#957450","#7c5e3b"],grain=[.35,.04,.35]),min(s*.85,s*.89),max(s*.85,s*.89),y0,y1,-.58,.58)
for k in range(5): m.box("top plank",cw,-.89,.89,1.26,1.3,-.59+k*.236,-.59+k*.236+.225)
m.box("floor",cw,-.88,.88,0,.05,-.58,.58)
for x in(-.86,.86):
    for z in(-.56,.56): m.box("post",cd,x-.04,x+.04,0,1.3,z-.04,z+.04)
m.add("straw",mat("#c8a860",speckle=["#c8a860","#b0904c","#d8bc78"],grain=[.10,.02,.02],holes=.3),loft=[[.05,1.6,1.0],[.13,1.4,.8],[.18,.8,.4]],round=12,steps=1);m.save()
m=Model('crate-lid',"The front of a wooden crate, with two battens.")
for k in range(5): m.box("plank",cw,-.9,.9,k*.26,k*.26+.245,-.02,.02)
for x in(-.62,.62): m.box("batten",cd,x-.06,x+.06,0,1.3,-.05,-.02);m.box("back batten",cd,x-.06,x+.06,0,1.3,.02,.05)
for x in(-.62,.62):
    for k in range(5): m.add("nail",mat("#3b3835",.5),ball=[.025,.025,.012],at=[x,k*.26+.12,-.05],round=5,steps=4)
m.save()
m=Model('explosive-block',"Three wrapped bricks of plastic explosive, taped together, with wires and a timer.")
tan=mat("#b7a878",.15);tape=mat("#2e2e33",.4)
for k in(-1,0,1): m.box("brick",tan,k*.11-.052,k*.11+.052,0,.19,-.035,.035)
for y in(.035,.13): m.box("tape",tape,-.17,.17,y,y+.03,-.04,.04)
m.box("timer",mat("#1f2125",.4),-.08,.08,.055,.15,-.07,-.035);m.box("timer glass",glow("#ff3a26"),-.055,.055,.085,.13,-.073,-.07)
for x,c in((-.05,"#c02020"),(0,"#2060c0"),(.05,"#d8b020")): m.add("wire",mat(c,.3),tube=[[x,.15,-.055,.012],[x*1.6,.21,-.05,.012],[x*2.4,.20,-.01,.012],[x*2.2,.17,.0,.012]],round=4,steps=2)
m.save()
