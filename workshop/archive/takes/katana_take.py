# The guard takes a katana out from behind his back, draws it, takes one step and cuts: which picture he shows, where he stands, and where the blade is.
#   python3 workshop/archive/takes/katana_take.py
import json
G0=[-18.925,0,4.35]; G1=[-18.05,0,4.12]
def mix(a,b,t): return [round(x+(y-x)*t,3) for x,y in zip(a,b)]
pic=[];at=[];sat=[];syaw=[];stip=[];shown=[]
def add(p,t,yaw=None,tip=6):
    pic.append(p); at.append(mix(G0,G1,t)); shown.append(0 if yaw is None else 1)
    g=at[-1]; sat.append([round(g[0]+0.07,3),1.33,round(g[2]-0.15,3)]); syaw.append(yaw if yaw is not None else 155); stip.append(tip)
for p in (6,6,7,7,8,8): add(p,0)   # out from behind his back
for _ in range(5): add(0,0)
for _ in range(3): add(1,0)
for _ in range(9): add(2,0)
strike=len(pic)
for t in (0.12,0.45,0.8): add(2,t)
for y,tp in ((160,10),(126,8),(98,6),(70,5),(36,0)): add(5,1,y,tp)
add(3,1); add(3,1)
done=len(pic)
add(4,1)
n=len(pic)
take={"framesPerSecond":12,"count":n,"marks":{"draw":[0,strike-1],"cut":[strike,done]},"things":{
 "guard":{"shown":[0]},
 "guard with a katana":{"at":at,"picture":pic,"shown":[1]},
 "katana":{"at":sat,"yaw":syaw,"tip":stip,"shown":shown}}}
json.dump(take,open('scenarios/lot-13/takes/off-with-his-head.json','w'),separators=(',',':')); print(n,take['marks'])
