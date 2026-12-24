# Small loose things of part 4: rings on water, a hubcap, and the case with a handle and latches that move.
import json,math,sys
from mlib import *
import mlib
mlib.M='WORK/escape/part/models/'
CH='FILES/new-plot/parts/3-chase/models'
WH='WORK/trivia-game/scenarios/gala/models/suv-wheel.json'
# ---- a hubcap: a shallow pressed dish with a hub in the middle and ten dark slots. Its front looks south.
m=Model('hubcap','A hubcap that came off: a shallow steel dish with ten slots and a hub.')
steel=mat('#747a84',.75,.4); edge=mat('#5d636d',.6,.25); slot=mat('#2a2d33',.2); back=mat('#5d636e',.4,.1)
def turned(prof,n=30): return [[[r*math.cos(2*pi*i/n),r*math.sin(2*pi*i/n),z] for i in range(n+1)] for r,z in prof]
def shell(name,mt,prof): m.add(name,mt,skin=turned(prof))
FACE=[(.262,-.004),(.25,-.024),(.225,-.03),(.13,-.021),(.075,-.03),(.045,-.043),(.0005,-.046)]
shell('lip',edge,FACE[:2]); shell('face',steel,FACE[1:])
shell('back',back,[(.0005,-.014),(.2,-.012),(.262,.004)]); shell('rim',edge,[(.262,.004),(.262,-.004)])
for k in range(10):
    a=2*pi*k/10; p=lambda r,da,z: [r*math.cos(a+da),r*math.sin(a+da),z]
    for q in([[p(.207,-.13,-.0305),p(.207,.13,-.0305)],[p(.142,-.11,-.0245),p(.142,.11,-.0245)]],[[p(.142,-.11,-.0245),p(.142,.11,-.0245)],[p(.12,-.05,-.0235),p(.12,.05,-.0235)]]): m.add('slot',slot,skin=q)
m.save()
# ---- the open case: its handle and its latches are things of their own
b=json.load(open(CH+'/lot-13-case-body.json'))
pick=lambda *n:[p for p in b['parts'] if p['name'] in n]
json.dump({"about":"The open case of Lot 13 without its handle and latches, which move by themselves.","parts":[p for p in b['parts'] if p['name'] not in('handle','latch')]},open(mlib.M+'lot-13-case-open.json','w'))
json.dump({"about":"The handle of Lot 13.","parts":pick('handle')},open(mlib.M+'lot-13-case-handle.json','w'))
json.dump({"about":"A latch of Lot 13.","parts":pick('latch')[:1]},open(mlib.M+'lot-13-case-latch.json','w'))
# ---- the lipstick in two pieces, so that it can be turned up
l=json.load(open(mlib.M+'lipstick.json'))
json.dump({"about":"The tube of the lipstick.","parts":[p for p in l['parts'] if p['name']!='colour']},open(mlib.M+'lipstick-tube.json','w'))
json.dump({"about":"The colour of the lipstick, which turns up out of its tube.","parts":[p for p in l['parts'] if p['name']=='colour']},open(mlib.M+'lipstick-colour.json','w'))
# --- the white lights at the back of the car, on while it reverses. They lie on its back lights.
m=Model('reversing-lights','The two white reversing lights of the SUV, one inside each of its red back lights.')
WHITE=mat('#fdfdf4',glow=True)
for q in(1,-1):
    pts=[(.45,2.372),(.536,2.3565),(.62,2.334)]
    pts=pts if q==1 else [(-x,z) for x,z in pts][::-1]
    order=pts[::-1] # as its red neighbour, from the outside in
    m.add('reversing light',WHITE,skin=[[[x,y,z+.006-(y-.945)*.12] for x,z in order] for y in(.945,.965,.985)])
m.save()
