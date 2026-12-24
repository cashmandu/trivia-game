# The Danish case: thousands of tiny toy bricks, and Carter without her heels
import random
HX,HF=(.07,"south")
P=[-34.2,5.4]                                 # where she stands when it bursts
D=[-.603,-.798]                               # the way she faces: toward the Danish delegate
def ahead(m,right=0): return [round(P[0]+D[0]*m+D[1]*right,3),round(P[1]+D[1]*m-D[0]*right,3)]
DANE=[-36.78,1.4,1.98]
C=ahead(1.0);LIES=ahead(.72);BY=ahead(1.74,.04)
def shape(t): return M("Toy bricks",size(t),[C[0],-.075,C[1]],"#c22a26",t,hidden=True,covers=False)
# where each patch of the carpet comes to lie: metres ahead of her and to her right, which patch, which way round
CARPET=[(1.0,.05,1,20),(1.15,.85,2,75),(1.1,-.8,2,200),(1.75,.35,1,140),(1.8,-.5,2,310),(1.7,1.3,1,250),(1.65,-1.35,1,50),(2.35,-.05,2,100),(2.3,.85,1,10),(2.35,-.95,1,185),(1.0,-1.6,3,0),(1.0,1.65,3,120),(2.3,-1.8,3,220),(.72,.62,3,60),(.7,-.62,3,310)]
for i,(m,r,k,yaw) in enumerate(CARPET,1): T[f"bricks patch {i}"]={**shape(f"bricks-patch-{k}"),"facing":yaw}
T["bricks mound"]={**shape("bricks-mound"),"facing":40}
T["bricks mound"]["at"][1]=-.23
HOLD=[-34.62,1.0,5.02]                        # where the case is as it bursts
T["bricks load 1"]={**M("Toy bricks",[.4,.34,.34],HOLD,"#c22a26","bricks-load-1",hidden=True),"facing":37}
T["bricks load 2"]={**M("Toy bricks",[.4,.34,.34],[HOLD[0],HOLD[1]-.05,HOLD[2]],"#2563b8","bricks-load-2",hidden=True),"facing":120}
T["bricks load 3"]={**M("Toy bricks",[.4,.34,.34],[*ahead(1.15)],"#2563b8","bricks-load-2",hidden=True),"facing":300}
T["bricks case"]={**M("Brass case",size("lot-13-case-body"),HOLD,"#a88743","lot-13-case-body",hidden=True),"facing":217,"tip":-70}
T["bricks lid"]={**M("Lid",size("lot-13-case-lid"),HOLD,"#a88743","lot-13-case-lid",hidden=True),"facing":217,"tip":-70}
for n in("bricks case","bricks lid"): T[n]["shape"]="panel"      # flat for the game, so that no brick comes to rest on it in the air
T["bricks near"]={**M("Toy bricks",size("bricks-near"),[*ahead(.72+.36)],"#c22a26","bricks-near",hidden=True,covers=False),"facing":37}
T["bricks heels in hand"]={**M("Carter's heels",size("bricks-heels"),[0,-.125,HX],"#1d1b20","bricks-heels",hidden=True),"on":"left arm","facing":HF,"tip":75}
H=ahead(.42,-.3)
T["bricks heels"]={**M("Carter's heels",size("bricks-heels"),[H[0],.75,H[1]],"#1d1b20","bricks-heels",hidden=True),"facing":217}
T["captain"]["looks"]={"surrender":"art/captain-sigh.png"}
SPREAD=[seq(pause(.03+.03*(i%4)),mv("appear",f"bricks patch {i}"),mv("slide",f"bricks patch {i}",to=[ahead(m,r)[0],0,ahead(m,r)[1]],seconds=round(.4+.22*m,2))) for i,(m,r,_,_) in enumerate(CARPET,1)]
COLORS=["#c22a26","#e6b422","#2563b8","#2f9447","#d9d8d0"]
def sprinkle(at,count,speed): return [mv("burst",at=at,color=c,count=count,speed=speed,size=.026,seconds=0) for c in COLORS]
S["toy bricks"]={"beats":[*take("denmark"),
 tog(mv("walk",via=[[-35.2,4.6]],to=P,look=[-31.5,1.3,4.9]),steps(5),
     seq(pause(.75),tog(snd("audio/bricks-rattle.mp3"),mv("swing","case in hand",degrees=9,times=6,seconds=1.5),seq(pause(.8),say("denmark","Gently. They are sorted by color."))))),
 mv("look",at=DANE,hurry=True),
 tog(snd("audio/bricks-pour.mp3"),
     mv("hide","case in hand"),mv("appear","bricks case"),mv("appear","bricks lid"),mv("face",face="shocked"),
     mv("shatter","bricks load 1",**{"from":[HOLD[0]+.12,HOLD[1]+.02,HOLD[2]+.16]},count=44,speed=3,seconds=.1),
     *sprinkle(HOLD,40,2.6),
     seq(pause(.09),mv("shatter","bricks load 2",**{"from":[HOLD[0]+.05,HOLD[1]+.3,HOLD[2]+.07]},count=44,speed=2,seconds=.1)),
     mv("drop","bricks case",to=C,lean=70,bounce=.25),
     mv("drop","bricks lid",to=ahead(1.5,.95),lean=-110,turn=70,up=.35,bounce=.35),
     reach(away=True,hurry=True),
     seq(pause(.05),mv("appear","bricks mound"),mv("slide","bricks mound",to=[ahead(1.35)[0],0,ahead(1.35)[1]],seconds=.6)),
     seq(pause(.05),mv("look",at=[*ahead(1.75)[:1],.0,ahead(1.75)[1]],hurry=True)),
     seq(pause(.08),fright("denmark","finland"),pause(1),calm("denmark","finland")),
     *SPREAD),
 tog(mv("look",at=[-36.6,.85,2.4]),seq(pause(.15),say("denmark","Nobody move."))),
 mv("face",face="calm"),
 tog(mv("slide","captain",to=[-32.5,4.4]),say("carter","It’s fine. I’ll just take my heels off."),
     seq(pause(.7),mv("look",at=[*ahead(.72,-.12)[:1],.3,ahead(.72,-.12)[1]])),
     seq(pause(.8),mv("appear","bricks heels in hand"),reach("left",inFront=[-.13,-.07,.43],pose="pinch"),pause(.3),
         reach("left",to=[H[0],.86,H[1]]),mv("hide","bricks heels in hand"),mv("appear","bricks heels"),
         mv("drop","bricks heels",bounce=.15),snd("audio/bricks-heels-down.mp3"),reach("left",away=True))),
 mv("walk",to=ahead(.5),look=[ahead(1.05)[0],.0,ahead(1.05)[1]],seconds=1.1),
 snd("audio/bricks-crunch.mp3"),pause(.25),
 mv("face",face="shocked"),pause(.5),
 tog(mv("tumble",to=LIES,turns=0,facing=7,seconds=.75),
     seq(pause(.72),fright("denmark")),
     seq(pause(.62),mv("appear","bricks near"),snd("audio/bricks-thud.mp3"),mv("shatter","bricks load 3",**{"from":[ahead(1.1)[0],-.12,ahead(1.1)[1]]},count=44,speed=3,seconds=.1))),
 pause(.1),
 tog(seq(mv("slide","captain",via=[[-33.4,3.75]],to=BY)),seq(snd("audio/bricks-boots.mp3")),
     seq(pause(1.15),mv("look",at=[BY[0],1.45,BY[1]],seconds=1.2))),
 pose("captain","surrender",seconds=.5),pause(.15),
 say("captain","Barefoot. What a way to go."),
 pause(.15),
 mv("cover",**{"with":"dark"},seconds=.6),
 ],"result":"failure","explainFrom":"cloakroom"}
