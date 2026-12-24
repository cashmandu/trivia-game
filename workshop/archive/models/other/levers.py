import sys;sys.path.insert(0,'/tmp/wire/gen');sys.dont_write_bytecode=True
from lib import *
import json
def save(m,size):
    m.save();p=M+m.name+'.json';s=open(p).read();s=s.replace('",\n  "parts"','",\n  "size": '+json.dumps(size)+',\n  "parts"',1);open(p,'w').write(s)
# A lever that turns about its spindle, which is in the middle of its width. Both sides of a door.
m=Model('door-lever','A brass door handle for both sides of a door. It turns about its middle.')
for z in(-1,1):
    m.add('spindle',brass,tube=[[0,.12,.03*z,.03],[0,.12,.1*z,.026]],round=8,steps=1)
    m.add('lever',brass,tube=[[.004,.12,.1*z,.028],[-.03,.121,.107*z,.028],[-.1,.12,.106*z,.024],[-.135,.116,.1*z,.022]],round=8,steps=2)
    m.add('knob',brass,ball=[.036,.036,.026],at=[0,.12,.112*z],round=10,steps=5)
save(m,[.3,.24,.24])
c=Model('car-door-lever','The chrome lever inside a car door. Its hinge is at the left edge.')
chrome=mat('#b4bac4',.8,.6)
c.add('hinge',chrome,tube=[[-.064,0.006,.0,.02],[-.064,.034,.0,.02]],round=8,steps=1)
c.add('lever',chrome,tube=[[-.066,.02,-.004,.022],[-.03,.02,-.016,.022],[.03,.02,-.02,.022],[.064,.02,-.016,.018]],round=8,steps=2)
save(c,[.14,.04,.05])
# the museum doors and the car door without the handles that were part of them
def without(name,parts,extra=(),change=None):
    p=M+name+'.json';d=json.load(open(p));k=[q for q in d['parts'] if q['name'] not in parts]
    if change:k=[change(q) for q in k]
    k+=extra;head=''.join(f'  "{a}": {json.dumps(b)},\n' for a,b in d.items() if a!='parts')
    open(p,'w').write('{\n'+head+'  "parts": [\n    '+',\n    '.join(json.dumps(q) for q in k)+'\n  ]\n}\n')
def lower(q):
    if q['name'] in('lock plate','keyhole'):q=json.loads(json.dumps(q));q['at'][1]=round(q['at'][1]-.33,3)
    return q
without('panelled-door',['handle'],change=lower)
cup=mat('#2a2320',.2)
without('suv-door',['inside handle','handle cup','handle rim'],[
 {"name":"handle rim","ball":[.21,.085,.02],"at":[0.0,.9,.066],"round":20,"steps":5,**mat('#9ba1ab',.8,.6)},
 {"name":"handle cup","ball":[.19,.068,.022],"at":[0.0,.9,.069],"round":20,"steps":5,**cup}])
m=Model('auction-paddle','A bidding paddle: a round cream board with a brown edge, on a handle.')
m.add('edge',mat('#7a5a3a',.3),ball=[.18,.18,.02],at=[0,.22,0],round=8,steps=14)
m.add('board',mat('#fff3dc',.25),ball=[.166,.166,.026],at=[0,.22,0],round=8,steps=14)
m.add('handle',mat('#e6cfa8',.25),tube=[[0,.145,0,.034],[0,.12,0,.024],[0,.05,0,.026],[0,.012,0,.034],[0,.002,0,.024]],round=8,steps=2)
save(m,[.18,.31,.024])
