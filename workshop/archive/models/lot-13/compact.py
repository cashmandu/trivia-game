"""The gold compact, its lid with the mirror, and the lipstick. Metres."""
import sys; sys.argv=[sys.argv[0],'WORK/escape/part/models/']; sys.path.insert(0,'WORK/escape')
from mlib import *
from math import cos,sin
G=mat("#d2a548",.9,.35); GL=mat("#e8c878",.95,.4); GD=mat("#a87c30",.7,.25)
R=.045
def disc(m,name,mt,r,y,n=32,down=False,r0=0):
    ring=lambda q:[[q*cos(a),y,q*sin(a)] for a in fr(0,2*pi,n)]
    a,b=ring(r),ring(max(r0,.0001))
    m.add(name,mt,skin=[b,a] if down else [a,b],**({}))
# --- the lower half: a pan of powder, and twelve little marks round its rim
m=Model('compact-base','The lower half of a gold makeup compact, open: rose powder, and twelve small marks round the rim. 9 cm across.')
m.add('dish',G,loft=[[0,.074,.074],[.002,.084,.084],[.005,.09,.09],[.0062,.09,.09]],round=32,steps=1)
m.add('side',G,skin=[[[r*cos(a),y,r*sin(a)] for a in fr(0,-2*pi,32)][::-1] for y,r in [(.0062,.045),(.0082,.045),(.0095,.0435)]][::-1])
disc(m,'rim',GL,.0435,.0095,r0=.035)
m.add('inner wall',GD,skin=[[[.035*cos(a),.0095,.035*sin(a)] for a in fr(0,2*pi,32)],[[.034*cos(a),.0075,.034*sin(a)] for a in fr(0,2*pi,32)]])
P=mat("#d99a8c",.05,speckle=["#d99a8c","#dfa496","#d29184"],grain=.0025)
disc(m,'powder',P,.034,.0078)
for k in range(3): 
    r=.026-.009*k; m.add('ring in the powder',mat("#c78576",.05),tube=[[r*cos(a),.0078,r*sin(a),.0011] for a in fr(0,2*pi*23/24,23)],closed=True,round=4,steps=1)
for i in range(12):
    a=i*pi/6; l=.0058 if i%3==0 else .0036; c=.0392
    m.add('mark',mat("#5a3c12",.3),block=[.0015 if i%3 else .0024,.0007,l],at=[c*sin(a),.0094,-c*cos(a)],turn=[0,math.degrees(a),0])
m.add('clasp',GL,ball=[.013,.006,.006],at=[0,.0065,-.0455],round=8,steps=4)
m.save()
# --- the lid, lying shut: a sunburst on top, the mirror underneath
m=Model('compact-lid','The lid of the gold compact, shut: an engraved sunburst on top, a round mirror underneath. Its hinge is at the back (north).')
m.add('lid',G,loft=[[.0014,.09,.09],[.003,.09,.09],[.0055,.085,.085],[.0075,.07,.07],[.0088,.045,.045],[.0092,.012,.012]],round=32,steps=1)
for i in range(24):
    a=i*pi/12+.13; c,s=cos(a),sin(a); c2,s2=cos(a+.34),sin(a+.34)
    m.add('ray',GL if i%2 else GD,tube=[[.011*c,.0091,.011*s,.0012],[.022*cos(a+.12),.0089,.022*sin(a+.12),.0016],[.034*cos(a+.23),.0076,.034*sin(a+.23),.0018],[.0425*c2,.0054,.0425*s2,.0016]],round=4,steps=1)
m.add('boss',GL,ball=[.019,.006,.019],at=[0,.0093,0],round=12,steps=5)
m.add('stone',mat("#1d6f63",1,.5),ball=[.0105,.007,.0105],at=[0,.0105,0],round=10,steps=5)
disc(m,'frame',GL,.045,0,down=True,r0=.0375)
m.add('side',G,skin=[[[.045*cos(a),y,.045*sin(a)] for a in fr(0,2*pi,32)] for y in (.0014,0)])
disc(m,'mirror',mat("#aeb9c4",1,.9),.0378,.0004,down=True)
m.add('hinge',GD,tube=[[-.012,-.0005,.0448,.0045],[.012,-.0005,.0448,.0045]],round=6,steps=1)
m.save()
# --- lipstick
m=Model('lipstick','A gold lipstick, open: 7.6 cm, crimson, cut at a slant.')
B=mat("#1b1719",.8,.2)
m.lathe('case',B,[(0,.0092),(.001,.0098),(.030,.0098),(.031,.0092)],round=16)
m.lathe('band',GL,[(.030,.0101),(.034,.0101),(.0345,.0093)],round=16)
m.lathe('tube',G,[(.0345,.0082),(.050,.0082),(.0505,.0074)],round=16)
RED=mat("#c0142c",.45,.05)
rows=[]
for h,sl in [(.049,0),(.062,0),(.068,.6),(.073,1)]:
    rows.append([[.0068*cos(a),h+sl*.0042*cos(a),.0068*sin(a)] for a in fr(0,-2*pi,14)])
rows.append([[.0,.0732,0] for _ in range(15)])
m.add('colour',RED,skin=[r[::-1] for r in rows])
m.save()
