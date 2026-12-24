# The buyer turns through his sides instead of flipping round, looks back once as he runs, and his flower stays on the same side.
# With the case: pictures from brass.py. Without it: the side is Cashus's own walking picture, and the gala's pictures with the bag are left out.
def side(n): return {**with_case(n),"left":f"art/buyer-lot-13-{n}-left.png"}
for room in("auction","cloakroom"):
    man=rooms[room]["things"]["buyer with the case"]
    man["facing"]="camera"
    man["views"]={"quarter":{"art":"art/buyer-lot-13-quarter.png","left":"art/buyer-lot-13-quarter-left.png"},"side":"art/buyer-lot-13-side.png","quarterBack":"art/buyer-lot-13-quarter-back.png"}
    man["looks"]={**{n:look for n,look in man["looks"].items() if n!="point"},"cross":side("cross"),"lookBack":side("cross-back")}
    empty_handed=rooms[room]["things"]["buyer"]
    empty_handed["facing"]="camera"
    empty_handed["views"]={"quarter":None,"quarterBack":None,"side":"art/buyer-stroll.png"}
    empty_handed["looks"]={**empty_handed["looks"],"lookBack":None}
# He sets off by turning now, so he needn't stand in the pose of the run first.
S["sold"]["beats"]=[b for b in S["sold"]["beats"] if not(b.get("move")=="pose" and b.get("thing")=="buyer with the case")]
# --- Cashus's pictures C21 to C23: he runs with empty hands too, leaps, bends over for the case, hugs it, and comes toward us with one hand out.
rooms["auction"]["things"]["buyer"]["looks"].update({"run":{"art":"art/buyer-run.png","left":"art/buyer-run-left.png","frames":2,"steps":1},"leap":"art/buyer-leaps.png"})
rooms["cloakroom"]["things"]["buyer"]["looks"]["walk"]={"art":"art/buyer-hurries.png","frames":2,"steps":2}
rooms["auction"]["things"]["buyer with the case"]["looks"].update({"reach":"art/buyer-lot-13-lifts.png","palm":"art/buyer-lot-13-clutches.png"})
# He takes the steps to the stage in one leap and lands beside the case. It is heavier than he thought.
BESIDE=[-63.72,1,15.86]
b=S["sold"]["beats"]
up=next(x for x in b if {"speaker":"carter","line":"Oh my God, I never win anything!"} in x.get("together",[]))
# All of it while Carter is still being happy about it.
up["together"][1]=seq(pause(.5),mv("slide","buyer",via=[[-62.15,15.5]],to=BESIDE,hurry=True,seconds=1.25,leap=[[-62.2,0,15.52],[-63.6,1,15.84]]),
    mv("hide","lot 13"),mv("hide","buyer"),pose("buyer with the case","reach",seconds=0),mv("appear","buyer with the case"),pause(.5),
    pose("buyer with the case","palm",seconds=.1),pause(.7))
i=next(i for i,x in enumerate(b) if x.get("move")=="appear" and x.get("thing")=="buyer with the case")
assert [x.get("move") or "pause" for x in b[i-3:i+2]]==["pause","hide","hide","appear","pause"]
del b[i-3:i+2]
rooms["auction"]["things"]["buyer with the case"]["at"]=BESIDE
# The gala's captain holds the buyer's case in his left hand. Here he never gets one.
rooms["cloakroom"]["things"]["captain"].setdefault("looks",{})["raise"]={"art":"art/captain-raise.png","talk":{"art":"art/captain-raise-talk.png","frames":4,"order":[0,1,2,1,2,0,1,2,2,1,2,0,1,2,1,2,2,3,0,1,2,1,2,0],"framesPerSecond":6}}
