# B, the Swedish case: it assembles itself. A wardrobe, round Carter.
import subprocess;subprocess.run(['python3','WORK/chase/gen/wardrobe.py'],check=True)
cx,cz=-32.6,4.75;W2=.62;H=2.02;FR,BK=4.0,5.25;MZ=(FR+BK)/2;FL=.04;UP=4.12   # its middle, half its width, front and back, floor, and out of sight above the ceiling
BX=[cx,3.48];wood="#ab8c5c"
WD=-.5
# --- things
def w(name,model,at,facing,label="Board",hidden=True,**k): T[f"wardrobe {name}"]=M(label,size(f"wardrobe-{model}"),at,wood,f"wardrobe-{model}",facing=facing,**({"hidden":True} if hidden else {}),**k)
T["wardrobe case"]=M("Brass case",CASE,[cx-.1,.95,4.0],"#a88743","lot-13-case",facing="north",hidden=True)
bs,ls=size("lot-13-case-body"),size("lot-13-case-lid")
T["wardrobe case body"]=M("Brass case",bs,[cx,0,BX[1]],"#a88743","lot-13-case-body",facing="north",hidden=True)
T["wardrobe case lid"]=M("Lid",ls,[cx,.09,BX[1]],"#a88743","lot-13-case-lid",facing="north",hidden=True,hinge="back",swing=97)
for i in range(3):
    w(f"floor {i+1}","base",[cx,-1.4,BX[1]],"south",covers=False)
    w(f"rising {i+1}","side",[cx,-2.2,BX[1]],"north",covers=False)
    z=FR+(i+.5)*(BK-FR)/3
    w(f"east {i+1}","side",[cx+W2,UP,z],"west",covers=False);w(f"west {i+1}","side",[cx-W2,UP,z],"east",covers=False)
w("rising 4","side",[cx,-2.2,BX[1]],"north",covers=False);w("rising 5","side",[cx,-2.2,BX[1]],"north",covers=False)
for i in range(4): w(f"back {i+1}","back",[cx+(1.5-i)*W2/2,UP,BK],"south",covers=False)
w("shelf","shelf",[cx,UP,BK-.2],"south","Hat shelf",covers=False)
for i,(x,f) in enumerate(((.36,80),(.12,97),(-.3,86))): w(f"hanger {i+1}","hanger",[x,-.172,0],f,"Hanger",hidden=False,on="wardrobe shelf",dangles=[.07,.09,.06][i])
w("falling top","top",[cx,UP,MZ],"west","Top",covers=False)
w("hinge","screw",[cx,FL-.09,MZ],"west","Screw")
top=lambda:None
w("top","top",[0,2.02+.09,0],"south","Top",on="wardrobe hinge",hidden=False)
w("way down","screw",[WD,1.62,0],"south","Screw",on="wardrobe hinge",hidden=False)  # behind her head: it takes her along
w("way ahead","screw",[9,1.5,0],"south","Screw",on="wardrobe hinge",hidden=False)  # out in the street: she keeps looking that way
w("lamp","lamp",[-.36,-.024,0],"south","Stick-on light",hidden=False,on="wardrobe top",light={"reach":3.2,"strength":.62,"up":-.03,"color":"#fff1cf"})
D=.27
w("east door","door",[cx+W2-D,UP,FR],"north","Door",covers=False);w("west door","door",[cx-W2+D,UP,FR],"south","Door",swing=-88,covers=False)
w("screw","screw",[cx+.05,2.3,cz-.42],"south","Screw",covers=False)
w("dropped screw","screw",[cx-.064,1.686,4.4],"south","Screw",covers=False)
T["wardrobe screw in hand"]={**T["wardrobe screw"],"on":"left arm","at":[-.008,-.045,0]}
# as tall as the room, so that no lamp shines in over the top
def shade(name,wide,at,facing): T[f"wardrobe {name} shade"]={"label":"Shade","shape":"panel","size":[wide,4,.02],"at":at,"facing":facing,"color":wood,"model":"models/wardrobe-shade.json","hidden":True}
shade("east",BK-FR,[cx+W2+.03,MZ],"west");shade("west",BK-FR,[cx-W2-.03,MZ],"east");shade("back",2*W2,[cx,BK+.03],"south")
shade("east door",2*D,[cx+W2-D,FR-.05],"north");shade("west door",2*D,[cx-W2+D,FR-.05],"south")
# --- moves
wd=lambda n:f"wardrobe {n}"
HOP=.045 # metres a board jumps back up
def bang(name,at,seconds=.3,hop=HOP): # it comes from far above the ceiling, at 14 metres a second by then
    return [mv("appear",wd(name)),mv("throw",wd(name),at=at,arc=0,turns=0,seconds=seconds),mv("throw",wd(name),at=at,arc=hop,turns=0,seconds=round((8*hop/9.8)**.5,3))]
def row(names,at,gap=.1): return tog(*[seq(pause(i*(gap+.12)),*bang(n,at(i))) for i,n in enumerate(names)])
def swap(gone,come): return [mv("hide",wd(gone)),mv("appear",wd(come))]
def slam(door): return seq(mv("shut",wd(door),seconds=.3),mv("appear",wd(f"{door} shade")),mv("open",wd(door),amount=.045,seconds=.12),mv("shut",wd(door),seconds=.13)) # and it bounces off its frame
zs=lambda i:FR+(i+.5)*(BK-FR)/3
def rise(i): return seq(pause(.13*i),mv("appear",wd(f"rising {i+1}")),mv("throw",wd(f"rising {i+1}"),at=[cx,4.1,BX[1]],arc=0,turns=0,seconds=.42),mv("hide",wd(f"rising {i+1}")))
fx=[cx,cx+2*W2/3,cx-2*W2/3]
def floor(i): n=wd(f"floor {i+1}");return [mv("appear",n),mv("throw",n,at=[cx,-.3,BX[1]],arc=0,turns=0,seconds=.12),mv("tilt",n,degrees=0,to=[fx[i],.022,MZ],seconds=.25)]
for i in range(3): T[wd(f"floor {i+1}")]["tip"]=90
sides=[wd(f"{s} {i+1}") for s in("east","west") for i in range(3)]
def over(): # and then its own weight does the rest: 1.2 seconds, hardly at first and then all at once
    f=dict(falls=True,tall=H)
    return tog(*[mv("topple",s,degrees=86 if "east" in s else -86,**f) for s in sides],mv("topple",wd("hinge"),degrees=86,**f),mv("topple",wd("top"),degrees=-86,**f))
def sink(name,seconds): # the light comes back in over the top, as fast as the boards go down
    x,z=T[wd(f"{name} shade")]["at"]; return mv("fall",wd(f"{name} shade"),onto=[x,-4.1,z],seconds=seconds)
def lean(deg,seconds): # all of it leans over to the west, the top staying level
    return tog(*[mv("topple",s,degrees=deg if "east" in s else -deg,seconds=seconds) for s in sides],mv("topple",wd("hinge"),degrees=deg,seconds=seconds),mv("topple",wd("top"),degrees=-deg,seconds=seconds))
S["flat pack"]={"beats":[*take("sweden",heavy=True)[:-2],
 tog(say("carter","Ooh, it’s heavy."),seq(*take("sweden",heavy=True)[-2:],mv("walk",to=[cx,4.35],look=[-32.87,1.3,2.0]))),
 tog(say("sweden","Careful. It assembles itself."),
  # it gets away from her
  seq(pause(1.5),mv("hide","case in hand"),mv("appear",wd("case")),
   tog(reach("right",away=True,hurry=True),mv("look",at=[cx,.35,3.5],hurry=True),
       mv("drop",wd("case"),to=[cx,0,BX[1]+.02],lean=90,bounce=.2)),
   mv("hide",wd("case")),mv("appear",wd("case body")),mv("appear",wd("case lid")),pause(.15),
   tog(mv("open",wd("case lid"),springs=True,seconds=.45),fright("sweden","finland")))),
 # the floor, under her feet
 tog(mv("walk",to=[cx,cz],look=[cx,.35,3.5]),seq(pause(.15),*floor(0)),seq(pause(.4),*floor(1)),seq(pause(.65),*floor(2)),seq(pause(.8),mv("sink",metres=-FL,seconds=.2))),
 # the boards go up, and come down round her
 tog(*[rise(i) for i in range(5)],seq(pause(.12),mv("look",at=[cx,2.0,3.4],hurry=True))),
 tog(mv("look",at=[cx+W2,1.35,cz-.1],hurry=True),seq(pause(.2),row(["east 1","east 2","east 3"],lambda i:[cx+W2,FL,zs(i)]))),
 tog(mv("look",at=[cx,1.4,BK],hurry=True),seq(pause(.15),row([f"back {i+1}" for i in range(4)],lambda i:[cx+(1.5-i)*W2/2,FL,BK],.06)),
     seq(pause(.85),*bang("shelf",[cx,1.68,BK-.2],.2,.03)),
     seq(pause(.6),say("carter","Oh my God, a walk-in closet!")),
     seq(pause(1.6),tog(mv("look",at=[cx-W2,1.35,cz-.1],hurry=True),seq(pause(.15),row(["west 3","west 2","west 1"],lambda i:[cx-W2,FL,zs(2-i)]))))),
 tog(mv("look",at=[cx,1.62,FR],hurry=True),
     seq(pause(.2),mv("appear",wd("falling top")),*bang("falling top",[cx,FL+2.02,MZ],.18,.02)[1:],mv("hide",wd("falling top")),mv("appear",wd("hinge")),*[mv("appear",wd(f"{s} shade")) for s in("east","west","back")]),
     seq(pause(.3),mv("open",wd("east door"),seconds=.1),*bang("east door",[cx+W2-D,FL,FR],.25)),
     seq(pause(.45),mv("open",wd("west door"),seconds=.1),*bang("west door",[cx-W2+D,FL,FR],.25))),
 pause(.15),
 tog(slam("east door"),seq(pause(.18),slam("west door")),seq(pause(.2),calm("sweden","finland"))),
 pause(.2),
 # one screw
 mv("appear",wd("screw")),
 tog(mv("fall",wd("screw"),onto=[cx+.05,1.5,cz-.4],seconds=.42),reach("left",to=[cx+.05,1.54,cz-.4],pose="pinch",hurry=True)),
 mv("hide",wd("screw")),mv("appear",wd("screw in hand")),
 tog(reach("left",inFront=[-.07,-.02,.36]),seq(pause(.2),say("sweden","There is one screw left over."))),
 pause(.3),
 # and flat
 lean(3,.3),pause(.25),
 tog(lean(8,.4),mv("look",at=[cx-.3,1.9,FR],seconds=.9)),
  mv("hide",wd("screw in hand")),mv("appear",wd("dropped screw")),
 tog(*[mv("hide",wd(f"{s} shade")) for s in("east door","west door")],*[sink(s,1.1) for s in("east","west","back")],mv("drop",wd("dropped screw"),lean=90,bounce=.45),
     mv("topple",wd("east door"),degrees=-60,seconds=.5),mv("topple",wd("west door"),degrees=60,seconds=.55),
     reach("left",away=True,hurry=True),mv("hide",wd("screw in hand")),mv("carry",by=wd("way down")),over(),mv("look",at=wd("way ahead"),seconds=1.15),seq(pause(.3),fright("sweden","finland")),
     seq(pause(1.17),mv("cover",**{"with":"cracks"},seconds=.08)),seq(pause(1.25),mv("cover",**{"with":"dark"},seconds=.1))),
 pause(.8)],"result":"failure","explainFrom":"cloakroom"}
