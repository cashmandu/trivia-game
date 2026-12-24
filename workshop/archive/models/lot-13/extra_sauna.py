# The Finnish case: a travel sauna. She has already turned it up.
def _s():
    NEAR=[.07,.13,.47]     # where she holds it to look at it
    LOW=[.08,-.14,.52]    # and lowers it to
    RIDE=[.045,-.03,.58]  # high over the city
    UP=[.045,.1,.56]      # where it pulls her hands once it lifts
    def jet(seconds,count,speed,size=.1,lasts=1.7,**k): # shot out of the bottom: it slows down in the air, and rolls away over the floor
        return mv("steam",**{"from":"sauna nozzle"},toward=[0,-1,0],speed=speed,count=round(count*seconds),size=size,spread=.13,wide=.05,lasts=lasts,seconds=seconds,**k)
    def wisps(seconds,count=9,size=.06,thick=.45,**k): # seeps out of its seams and rises
        return mv("steam",**{"from":"sauna middle"},toward=[0,1,0],speed=.3,count=round(count*seconds),size=size,spread=.7,wide=.19,lasts=1.9,rise=.45,thick=thick,seconds=seconds,**k)
    look_del=[-34.6,1.45,1.98]
    lid=[-.055,.335,0]
    BACK=[-34.45,4.35]    # under the skylight, so that it goes straight up from there and does not swing into her face
    S["travel sauna"]={"beats":[*take("finland"),
     tog(reach(inFront=NEAR),say("carter","Aw, it’s warm.")),
     mv("appear","sauna flap"),reach("left",to=[.04,.085,-.07],on="case in hand",pose="pinch"),
     mv("appear","sauna dial"),mv("appear","sauna knob"),
     tog(mv("open","sauna flap",seconds=.5),reach("left",to=[-.1,.05,-.12],on="case in hand",pose="open")),
     tog(say("finland","It is a travel sauna. Do not turn it up."),
         seq(pause(.15),reach("left",to=[0,.081,-.08],on="case in hand",pose="pinch",turn=-30),
             tog(reach("left",pose="pinch",turn=40,seconds=.7),seq(mv("spin","sauna knob",speed=SP,seconds=.35),mv("spin","sauna knob",speed=0,seconds=.35))),
             tog(reach("left",away=True),seq(pause(.15),tog(reach(inFront=LOW),steps(2),mv("walk",to=BACK,look=look_del)))))),
     tog(snd("audio/sauna-kettle.mp3"),seq(pause(.5),fright("finland")),seq(pause(1.6),fright("sweden","denmark")),
         seq(pause(.35),mv("appear","sauna ember"),mv("face",face="shocked"),pause(.5),
             tog(reach(inFront=UP),seq(pause(.2),reach("left",to=lid,on="case in hand",pose="grip")))),
         seq(pause(.4),mv("swing","case in hand",degrees=5,times=14,seconds=2.4)),
         seq(pause(.3),wisps(1.2,5,thick=.3),wisps(1.3,14)),
         seq(pause(1.5),jet(.6,16,1.6,.07),jet(.7,26,3.5,.08))),
     mv("slide","hook",to=[-34.45,0,4.35],seconds=0),mv("carry",by="hook"),
     tog(snd("audio/sauna-liftoff.mp3"),
         jet(1.6,44,7.5,.11),wisps(1.6,16,.09),
         mv("slide","hook",to=[-34.5,.55,4.45],seconds=1.6),
         mv("swing","case in hand",degrees=3,times=7,seconds=1.6),
         mv("look",at=[-34.5,5,.5],seconds=1.6)),
     tog(mv("fall","hook",onto=[-34.5,2.2,4.5],seconds=.45),jet(.45,70,11,.13)),
     ],"next":"steam power"}
    S["steam power"]={"room":"rooftops","spot":"sauna out","beats":[
     mv("carry",by="hook"),mv("open","sauna flap",seconds=0),
     mv("reach","right arm",inFront=UP,pose="grip",seconds=0),mv("reach","left arm",to=lid,on="case in hand",pose="grip",seconds=0),
     tog(snd("audio/sauna-liftoff.mp3"),
         mv("burst",at=[-34.5,4.4,4.5],color="#8fb4e8",art="art/debris-crystals.png",frames=6,count=60,speed=6,size=.22,bounces=.3),
         mv("throw","hook",at=[-34.5,17,7.5],arc=4,turns=0,seconds=2.6),
         seq(pause(.45),mv("appear","sauna vent")),
         jet(2.6,40,9,.16,lasts=2.4),seq(pause(1.5),wisps(1.2,10,.1)),
         seq(pause(.8),reach(inFront=RIDE,seconds=1.2)),
         seq(mv("look",at=[-34.5,4,3.2],seconds=1.5),pause(.15),mv("look",at=[-34.5,15,-40],seconds=1.2))),
     tog(mv("slide","hook",to=[-34.5,17.6,7.2],seconds=2),
         jet(2,36,7,.14,lasts=2.2),wisps(2,11,.1),
         seq(mv("face",face="calm"),pause(.3),say("carter","Ooh, cute view."))),
     tog(snd("audio/sauna-runs-out.mp3"),
         seq(jet(.35,26,5,.12),jet(.3,16,2.5,.09),pause(.75),jet(.1,40,3,.07,lasts=.9)),
         seq(pause(.9),mv("hide","sauna ember"),mv("hide","sauna vent")),
         seq(pause(.35),mv("look",at=[-34.5,12.5,2.6]))),
     mv("face",face="shocked"),pause(.45),
     tog(mv("look",at=[-34.5,0,4],seconds=1.2),mv("fall","hook",onto=[-34.5,0,4.5],seconds=1.9),   # 17.6 metres
         seq(pause(1.68),mv("cover",**{"with":"dark"},seconds=.15))),
     ],"result":"failure","explainFrom":"cloakroom"}
    parts={
     "sauna flap":M("Flap",[.12,.106,.004],[0,.028,-.0675],"#a88743","sauna-flap",on="case in hand",swing=-115,hidden=True),
     "sauna dial":M("Thermostat",[.114,.1,.005],[0,.031,-.0675],"#f1ead6","sauna-dial",on="case in hand",hidden=True),
     "sauna knob":M("Knob",[.052,.053,.014],[0,.0545,-.0765],"#33261a","sauna-knob",on="case in hand",roll=R0,hidden=True),
     "sauna ember":M("Glow",[.106,.106,.002],[0,.028,-.0725],"#ff4a22","sauna-ember",on="case in hand",hidden=True,light={"reach":.7,"strength":.8,"up":.05}),
     "sauna vent":M("Vent",[.05,.05,.01],[0,.01,0],"#d5def5","sauna-knob",on="case in hand",hidden=True,light={"reach":4,"strength":.9,"up":-.3}),
     "sauna nozzle":{"label":"Steam","size":[.02,.02],"at":[0,-.03,0],"color":"#ffffff","on":"case in hand","hidden":True},
     "sauna middle":{"label":"Steam","size":[.02,.02],"at":[0,.14,-.05],"color":"#ffffff","on":"case in hand","hidden":True}}
    T.update(parts)
    up=lambda d:{k:v for k,v in d.items() if k not in("hidden","dangles")}   # it carries her, so it no longer hangs
    rooms["rooftops"]={"spots":{"sauna out":{"at":[-34.5,4.5],"floor":3,"look":[-34.5,5.3,1.6]}},
      "things":{"right arm":{**arm("right","grip")},"left arm":{**arm("left","grip")},"case in hand":up(T["case in hand"]),
        **{k:(v if k in("sauna nozzle","sauna middle","sauna vent") else up(v)) for k,v in parts.items()}}}
    rooms["rooftops"]["things"]["sauna knob"]={**up(parts["sauna knob"]),"roll":R1}
    # Seen from the sky, the cloakroom is really there under its skylight: floor, walls, bench, cases and lamps.
    above,below=old["rooftops"],old["cloakroom"]
    inside=lambda x,z:-40<=x<=-28 and 0<=z<=7.2
    into=lambda x,z:[min(max(x,-39.95),-28.05),min(max(z,.05),7.15)]   # just inside the walls that the street sees
    shaft=lambda w:w.get("glow") and all(inside(*w[k]) for k in("from","to"))
    rooms["rooftops"]["floors"]=[f for f in above["floors"] if not(f.get("glow") and inside(*f["area"][:2]))]+[f for f in below["floors"] if inside(*f["area"][:2]) and inside(*f["area"][2:])]
    rooms["rooftops"]["walls"]=[{**w,"base":4,"height":.3} if shaft(w) else w for w in above["walls"]]+[{**w,"from":into(*w["from"]),"to":into(*w["to"])} for w in below["walls"] if all(inside(*w[k]) for k in("from","to")) and w.get("base",0)<3.9]
    see=rooms["rooftops"]["things"]
    see.update({n:T[n] for n in["luggage bench"]+[f"{who} flag" for who in X]+[f"{who} case" for who in X if who!="finland"]})
    for n in("west light","east light"):
        lamp=below["things"][n];x,_,z=lamp["at"]
        see[n]={**lamp,"light":{**lamp["light"],"aim":[x,0,z],"spread":150,"bounce":0,"strength":1.25,"color":"#fff1dc"}}   # down only: the roof over it stays dark
SP,R0,R1=-628,110,-110
_s()
