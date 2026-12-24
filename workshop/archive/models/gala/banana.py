import sys,math;sys.path.insert(0,'/tmp/w/3d');import lib;from lib import *
if len(sys.argv)>1: lib.M=sys.argv[1]
Y=mat("#f2c62c",.3);YL=mat("#ffdf55",.3);YD=mat("#cf9a1c",.2);TIP=mat("#4a3420");GREEN=mat("#a9a63a",.2);FLESH=mat("#f6ecc4",.15);IN=mat("#efe2ae")
def arc(a,b,n,R,cy,z=0): # along a smile-shaped arc, in degrees from straight down
    return [[R*math.sin(math.radians(t)),cy-R*math.cos(math.radians(t)),z] for t in fr(a,b,n)]
def fat(t): return .0205*min(1,(.35+2.6*t) if t<.25 else 1,(.42+2.9*(1-t)) if t>.8 else 1)
m=Model("banana","A ripe banana on its side, curved like a smile, with its stem at the right.")
P=arc(-50,46,16,.125,.125)
m.add("peel",Y,tube=[[*p,2*fat(i/16)] for i,p in enumerate(P)],round=8)
for z,c in((-.0205,YL),): m.add("ridge",c,tube=[[p[0],p[1]+.003,z*fat(i/16)/.0205,.006] for i,p in enumerate(P) if 1<i<15],round=4)
m.add("lower ridge",YD,tube=[[p[0]*1.0+.62*fat(i/16)*p[0]/.125,p[1]-.62*fat(i/16)*(1-(p[1]/.125)),-.72*fat(i/16),.006] for i,p in enumerate(P) if 1<i<15],round=4)
m.add("blossom end",TIP,tube=[[*arc(-52.5,-50,1,.125,.125)[0],.008],[*P[0],.015]],round=6)
s=arc(46,64,3,.125,.125)
m.add("stem",GREEN,tube=[[*p,.016-.002*i] for i,p in enumerate(s)],round=6)
m.add("cut",TIP,tube=[[*s[-1],.013],[*arc(64,66,1,.125,.125)[1],.013]],round=6)
import random;random.seed(4)
for k in range(7):
    i=random.randint(3,13);p=P[i];m.add("freckle",mat("#7d5a1e"),tube=[[p[0],p[1]+.008*(k%3-1),-.0195,.0025],[p[0]+.006,p[1]+.008*(k%3-1),-.0195,.0025]],round=4)
m.save()
t=Model("banana-tape","A strip of silver duct tape that bulges over the banana under it.")
tape=mat("#aeb2b8",.5,speckle=["#aeb2b8","#b9bdc3","#a2a6ad"],grain=[.004,.03,.004])
prof=[(-.1,-.001),(-.045,-.002),(-.026,-.03),(-.012,-.043),(.012,-.043),(.026,-.03),(.045,-.002),(.1,-.001)]
t.add("tape",tape,skin=[[[-.025,y,z],[.025,y,z]] for y,z in prof])
t.add("crease",mat("#c9cdd2",.5),skin=[[[-.025,y,z-.001],[-.006,y,z-.001]] for y,z in prof[1:4]])
t.save()
h=Model("banana-peeled","A banana held upright, peeled halfway down, its peel hanging in strips.")
def bend(u): return [.03*math.sin(u*1.5)-.0,u*.2,0]
def r(u): return .0205*min(1,.5+3*u)
h.add("peel",Y,tube=[[*bend(u),1.8*r(u)] for u in fr(0,.5,6)],round=8)
h.add("stem end",TIP,tube=[[0,-.012,0,.011],[0,0,0,.018]],round=6)
h.add("fruit",FLESH,tube=[[*bend(u),.032*min(1,.35+4.5*(1-u))] for u in fr(.45,1,8)],round=8)
for a in(20,110,200,290):
    c,s_=math.cos(math.radians(a)),math.sin(math.radians(a));b=bend(.5)
    pts=[(.019,0),(.034,.012),(.047,-.004),(.052,-.035),(.048,-.066)];w=[.015,.015,.013,.010,.003]
    for name,ma,flip,off in(("strip",IN,1,.0),("strip back",Y,-1,-.0015)):
        rows=[]
        for (d,y),k in zip(pts,w):
            d+=off*(1 if flip>0 else -1)*0
            row=[[b[0]+c*d-s_*k*e,b[1]+y,s_*d+c*k*e] for e in(-1,1)]
            rows.append(row[::flip])
        h.add(name,ma,skin=rows)
h.save()
