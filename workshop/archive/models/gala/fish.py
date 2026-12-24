import json,math
S,C,pi=math.sin,math.cos,math.pi
parts=[]
def rd(o): return [rd(x) for x in o] if isinstance(o,(list,tuple)) else (round(o,3) if isinstance(o,float) else o)
def add(name,color,speckle=None,grain=.03,shine=0,mirrored=True,**k):
    p={"name":name,**{a:rd(b) for a,b in k.items()},"color":color}
    if speckle:p["speckle"]=speckle;p["grain"]=.022
    if shine:p["shine"]=shine
    if mirrored:p["mirrored"]=True
    parts.append(p)
NAVY=("#1d3a78",["#1d3a78","#23458a","#183066","#2a4f96"])
BLUE=("#3a72bd",["#3a72bd","#4a86d0","#2f62a8","#3a72bd","#5a96dc"])
PALE=("#86aed0",["#86aed0","#9cc0dc","#729cc4","#b4d0e2"])
GOLD=("#ffc233",["#ffc233","#ffd04f","#f5b526"])
MAW="#2a0a10"
# stations from tail to nose: z, top, bottom, half width
def strip(name,mat,st,angles,shine=.45):
    # the west side, seen from the west: left is the tail
    add(name,mat[0],mat[1],shine=shine,skin=[[[-w*S(a)**.8,(t+b)/2-(t-b)/2*C(a),z] for z,t,b,w in st] for a in angles])
body=[(.36,.045,-.05,.022),(.27,.085,-.085,.04),(.15,.17,-.165,.08),(.01,.24,-.235,.122),(-.13,.262,-.25,.148)]
D=pi/180
strip("belly",GOLD,body,[0,28*D,52*D],.3)
strip("lower side",PALE,body,[52*D,72*D,88*D])
strip("side",BLUE,body,[88*D,108*D,128*D])
strip("back",NAVY,body,[128*D,154*D,180*D])
head=[(-.075,.235,-.06,.115),(-.13,.262,-.08,.148),(-.21,.25,-.055,.146),(-.29,.205,-.02,.124),(-.355,.14,.01,.09),(-.395,.082,.03,.05),(-.408,.06,.05,0)]
strip("roof of the mouth",(MAW,None),head,[0,50*D],0)
strip("cheek",BLUE,head,[50*D,75*D,98*D])
strip("forehead",NAVY,head,[98*D,130*D,155*D,180*D])
# z, bottom, rim, half width at the rim
jaw=[(-.09,-.247,-.125,.142),(-.2,-.245,-.125,.162),(-.3,-.225,-.115,.162),(-.39,-.18,-.09,.143),(-.455,-.12,-.055,.108),(-.492,-.06,-.022,.062),(-.508,-.03,-.012,0)]
add("lower jaw",*GOLD,shine=.5,skin=[[[-w*S(a)**.75,r-(r-b)*C(a),z] for z,b,r,w in jaw] for a in(0,30*D,60*D,90*D)])
inner=[(max(w-.024,0),r-.004,z+(.026 if z<-.48 else .012 if z<-.44 else .004)) for z,b,r,w in jaw] # where the lip ends and the mouth begins
add("lip","#eda822",shine=.4,skin=[[[-w,r,z] for z,b,r,w in jaw],[[-w+.010,r+.012,z+.003] for z,b,r,w in jaw],[[-x,y,z] for x,y,z in inner]])
add("floor of the mouth",MAW,skin=[[[-x,y,z] for x,y,z in inner],[[0,y-.05,z] for x,y,z in inner]])
add("throat",MAW,mirrored=False,ball=[.25,.2,.12],at=[0,-.09,-.17],round=6,steps=3)
def gum(z): # the inner edge of the lip at a place along the jaw
    for a,b in zip(inner,inner[1:]):
        if b[2]<=z<=a[2]:
            t=(z-a[2])/(b[2]-a[2]);return a[1]+(b[1]-a[1])*t,a[0]+(b[0]-a[0])*t
# every fang stands behind the lip: its root is below the lip's edge and its widest part clears it
for z,l,r in((-.446,.17,.034),(-.405,.24,.040),(-.350,.2,.038),(-.297,.13,.034),(-.252,.075,.030),(-.21,.058,.028)):
    y,w=gum(z);x=-(w-r/2-.007)
    add("fang","#e6f4f1",shine=.7,tube=[[x,y-.03,z,r],[x+.01*l,y+l*.45,z+.02*l,r*.76],[x+.10*l,y+l,z+.20*l,.004]],round=4,steps=1)
for z,l in((-.33,.05),(-.27,.045)): # a few from above
    add("upper tooth","#d5e6e4",tube=[[-.1 if z<-.3 else -.122,.012,z,.022],[-.104 if z<-.3 else -.126,.012-l,z-.004,.003]],round=3,steps=1)
add("eye socket","#10224c",ball=[.05,.142,.142],at=[-.112,.088,-.262],round=8,steps=2)
add("eye","#fff07a",shine=.9,ball=[.07,.118,.118],at=[-.118,.088,-.264],round=9,steps=4)
add("pupil","#08080c",shine=.9,ball=[.036,.056,.064],at=[-.143,.084,-.276],round=7,steps=3)
add("brow",NAVY[0],shine=.4,tube=[[-.118,.185,-.185,.045],[-.142,.158,-.255,.06],[-.112,.108,-.335,.04]],round=5,steps=1)
add("gill","#6f9cc6",shine=.5,tube=[[-.11,.17,-.12,.02],[-.148,.06,-.088,.03],[-.146,-.06,-.095,.03],[-.12,-.14,-.13,.02]],round=4,steps=1)
def flank(y,z): # how far out the body is at a height and a place along it
    for a,b in zip(body,body[1:]):
        if b[0]<=z<=a[0]:
            f=(z-a[0])/(b[0]-a[0]);T,B,W=[a[i]+(b[i]-a[i])*f for i in(1,2,3)]
    return W*S(math.acos(max(-1,min(1,((T+B)/2-y)/((T-B)/2)))))**.8
for y,z,r in((.1,.02,.034),(.115,-.05,.02),(.07,.1,.024),(.045,.04,.018),(.075,.17,.02),(.13,.075,.014),(.05,-.04,.014)):
    add("spot","#12214a",skin=[[[-flank(y+u*r,z+k*r)-.006,y+u*r,z+k*r] for k in(e,-e)] for u,e in((-1,.5),(-.4,1.15),(.4,1.15),(1,.5))])
def fin(name,colors,base,tips,x0=.007,x1=.002):
    # rays between the root and a ragged edge, a dark and a light one in turn
    for c in(0,1):
        for i in range(c,len(base)-1,2):
            q=[base[i],base[i+1]];p=[tips[i],tips[i+1]]
            west=lambda v,x:[v[2] if len(v)>2 else -x,v[0],v[1]]
            r=[[west(v,x0) for v in q],[west(v,x1) for v in p]]
            if name in("back fin",): r=[x[::-1] for x in r]
            add(name,colors[c],skin=r,shine=.2)
FB=("#254f9c","#4a82cc")
fin("back fin",FB,[(.23,.0),(.205,.05),(.175,.1),(.145,.145),(.115,.185),(.085,.23),(.075,.25)],[(.29,.03),(.375,.09),(.335,.13),(.36,.17),(.295,.2),(.28,.245),(.16,.29)])
fin("under fin",FB,[(-.21,.05),(-.17,.12),(-.13,.18),(-.09,.24),(-.07,.29)],[(-.3,.1),(-.315,.17),(-.28,.23),(-.21,.29),(-.12,.325)])
fin("tail",FB,[(-.045,.34),(-.03,.345),(-.015,.35),(0,.35),(.015,.35),(.03,.345),(.045,.34)],[(-.2,.44),(-.24,.5),(-.13,.475),(-.01,.425),(.12,.48),(.26,.5),(.215,.44)])
for z,s in((-.06,1),): # reaching out sideways, seen from both faces
    root=[[-.128,-.10,-.10],[-.13,-.13,-.075],[-.122,-.16,-.05]];tip=[[-.225,-.125,.03],[-.23,-.19,.05],[-.185,-.245,.035]]
    for i,c in((0,"#ffc845"),(1,"#e8a828")):
        a=[[root[i],root[i+1]],[tip[i],tip[i+1]]]
        add("side fin",c,skin=a);add("side fin",c,skin=[r[::-1] for r in a])
fin("belly fin",("#f0b430","#ffcf55"),[(-.232,-.03),(-.228,0),(-.222,.03)],[(-.27,.03),(-.31,.065),(-.265,.08)])
R='WORK/trivia-game/'
import sys
out=sys.argv[1] if len(sys.argv)>1 else R+'shared/models/piranha.json'
open(out,'w').write('{\n  "about": "A cartoonish, vicious piranha: a deep blue body with spots, a jutting golden jaw and long curved fangs. It swims towards its front, which faces south.",\n  "parts": [\n    '+',\n    '.join(json.dumps(p) for p in parts)+'\n  ]\n}\n')
