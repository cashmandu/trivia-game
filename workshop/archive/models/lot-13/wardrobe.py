# The Swedish delegation's flat-pack wardrobe: boards that fit in the case, and what goes in it
import sys;sys.path.insert(0,'WORK/chase/gen');from lib import *
def birch(c,g): # grain along one direction: 0 across, 1 up, 2 deep
    r=lambda k:"#"+"".join("%02x"%max(0,min(255,round(int(c[i:i+2],16)*k))) for i in(1,3,5))
    return mat(c,.12,speckle=[c,r(1.08),r(.92),c,r(.96),r(1.04)],grain=[6 if i==g else .012 for i in range(3)])
UP=birch("#ab8c5c",1);EDGE=mat("#8a6d43",.1);END=mat("#7d6340");GAP=mat("#5f4a2d")
ZINC=mat("#b9bdc2",.8,.3);SLOT=mat("#33343a");HOLE=mat("#2c2013")
def cam(m,x,y,z,s,r=.017):   # a cam lock with its cross, on a face that looks along z*s
    m.add("cam",ZINC,ball=[2*r,2*r,.008],at=[x,y-r,z],round=12)
    a,b=sorted((z+s*.0025,z+s*.0055));m.box("slot",SLOT,x-r*.7,x+r*.7,y-.0025,y+.0025,a,b);m.box("slot",SLOT,x-.0025,x+.0025,y-r*.7,y+r*.7,a,b)
def pins(m,xs,ys,z,s): # rows of little holes for shelf pins
    a,b=sorted((z,z+s*.0012))
    for x in xs:
        for y in ys: m.box("hole",HOLE,x-.0045,x+.0045,y-.0045,y+.0045,a,b)
T=.022
def board(name,about,w,h,rows=(),cams=(),faces=(-1,1)):
    m=Model(name,about);m.box("board",UP,-w/2+.003,w/2-.003,.003,h-.003,-T/2,T/2)
    m.box("edge",EDGE,-w/2,-w/2+.0032,0,h,-T/2+.002,T/2-.002);m.box("edge",EDGE,w/2-.0032,w/2,0,h,-T/2+.002,T/2-.002)
    m.box("end",EDGE,-w/2,w/2,h-.0032,h,-T/2+.002,T/2-.002);m.box("end",EDGE,-w/2,w/2,0,.0032,-T/2+.002,T/2-.002)
    for s in faces:
        for x in rows: pins(m,[x],[.5+.064*i for i in range(18)],s*T/2,s)
        for x,y in cams: cam(m,x,y,s*T/2,s)
    return m
H=2.02;W2=.62;D=1.25
def main():
    board("wardrobe-side","A board of a flat-pack wardrobe's side: birch, with cam locks and holes for shelf pins.",D/3,H,rows=(-.13,.13),cams=[(-.13,.07),(.13,.07),(-.13,H-.07),(.13,H-.07)]).save()
    board("wardrobe-back","A board of a flat-pack wardrobe's back.",W2/2,H,cams=[(0,.07),(0,H-.07)]).save()
    d=board("wardrobe-door","A door of a flat-pack wardrobe, the same on both sides.",.54,H,cams=[(-.235,.25),(-.235,1.0),(-.235,H-.25)])
    for s in(-1,1): # a shallow frame, and holes where the knob ought to be
        z=s*T/2
        for x0,x1,y0,y1 in((-.27,-.2,0,H),(.2,.27,0,H),(-.2,.2,0,.09),(-.2,.2,H-.09,H),(-.2,.2,.98,1.05)): d.box("frame",birch("#b5966a",1),x0,x1,y0,y1,min(z,z+s*.007),max(z,z+s*.007))
        for y in(1.18,1.246): d.box("knob hole",HOLE,.231,.239,y-.004,y+.004,min(z,z+s*.0085),max(z,z+s*.0085))
    d.save()
    FL=birch("#ab8c5c",2)
    m=Model("wardrobe-base","A board of a flat-pack wardrobe's floor.");w=2*W2/3
    m.box("board",FL,-w/2+.003,w/2-.003,0,.04,-D/2+.003,D/2-.003);m.box("edge",EDGE,-w/2,-w/2+.0032,.002,.038,-D/2,D/2);m.box("edge",EDGE,w/2-.0032,w/2,.002,.038,-D/2,D/2)
    m.box("end",EDGE,-w/2,w/2,.002,.038,-D/2,-D/2+.0032);m.box("end",EDGE,-w/2,w/2,.002,.038,D/2-.0032,D/2)
    for z in(-.5,.5): m.add("cam",ZINC,ball=[.034,.006,.034],at=[0,.037,z],round=12);m.box("slot",SLOT,-.012,.012,.0425,.0436,z-.0025,z+.0025);m.box("slot",SLOT,-.0025,.0025,.0425,.0436,z-.012,z+.012)
    m.save()
    # the top is deep from side to side, so that it can stay level while what it is on leans to the side
    m=Model("wardrobe-top","The top of a flat-pack wardrobe, seen from below, with its cam locks.");A,B=D/2+.02,W2+.03
    for i in range(3):
        a=-A+i*2*A/3;m.box("board",FL,a+.003,a+2*A/3-.003,0,.03,-B,B)
        if i: m.box("gap",GAP,a-.003,a+.003,.004,.03,-B,B)
        for z in(-.45,.45): m.add("cam",ZINC,ball=[.034,.008,.034],at=[a+A/3,-.004,z],round=12);m.box("slot",SLOT,a+A/3-.012,a+A/3+.012,-.0055,-.003,z-.0025,z+.0025);m.box("slot",SLOT,a+A/3-.0025,a+A/3+.0025,-.0055,-.003,z-.012,z+.012)
    m.save()
    AC=birch("#ab8c5c",0)
    m=Model("wardrobe-shelf","The hat shelf of a flat-pack wardrobe, with the rail under it.")
    m.box("shelf",AC,-W2+.02,W2-.02,.12,.142,-.17,.17);m.box("edge",EDGE,-W2+.02,W2-.02,.118,.144,-.174,-.17)
    m.add("rail",ZINC,tube=[[-W2+.02,.04,0,.028],[W2-.02,.04,0,.028]],round=10)
    for x in(-W2+.03,W2-.03): m.add("holder",ZINC,ball=[.02,.06,.06],at=[x,.01,0],round=10);m.box("holder",ZINC,x-.004,x+.004,.04,.12,-.012,.012)
    m.save()
    m=Model("wardrobe-hanger","A wooden clothes hanger.");WD=mat("#a9743f",.35)
    m.add("hook",ZINC,tube=[[0,.13,0,.006],[0,.17,0,.006],[.02,.19,0,.006],[.026,.212,0,.006],[.012,.234,0,.006],[-.012,.234,0,.006],[-.026,.214,0,.006]],round=6,thin=True)
    m.add("wood",WD,tube=[[-.2,.0,0,.022],[-.12,.06,0,.026],[0,.13,0,.03],[.12,.06,0,.026],[.2,.0,0,.022]],round=8);m.add("bar",WD,tube=[[-.185,.012,0,.013],[.185,.012,0,.013]],round=8)
    m.save()
    m=Model("wardrobe-screw","One screw left over: a fat zinc cam bolt with a thread.")
    m.lathe("tip",ZINC,[(0,.001),(.012,.006),(.012,.007)]);r=.0065
    for i in range(7): y=.012+i*.0065;m.lathe("thread",ZINC,[(y,r),(y+.0022,r+.0035),(y+.0044,r),(y+.0065,r)],round=10)
    m.lathe("neck",mat("#8d9197",.6,.2),[(.0575,.006),(.072,.006)],round=10);m.lathe("head",ZINC,[(.072,.007),(.079,.0165),(.086,.0165),(.088,.013),(.088,.001)],round=12)
    m.box("slot",SLOT,-.012,.012,.0875,.0887,-.002,.002);m.box("slot",SLOT,-.002,.002,.0875,.0887,-.012,.012)
    for q in m.parts: # a third bigger than a real one, to be seen
        for a in('loft','at','block'):
            if a in q: q[a]=rd([[1.35*v for v in r] if isinstance(r,list) else 1.35*r for r in q[a]])
    m.save()
    m=Model("wardrobe-lamp","A round stick-on wardrobe light.");m.lathe("rim",ZINC,[(0,.05),(.018,.055),(.022,.055)],round=16);m.lathe("light",glow("#fff1cf"),[(-.004,.001),(-.004,.042),(.002,.046)],round=16);m.save()
    m=Model("wardrobe-shade","Nothing but two specks: it keeps light out of a box with a lid, as tall as the room.")
    for x,y,z in((-.5,0,-.01),(.499,3.999,.009)): m.box("speck",END,x,x+.001,y,y+.001,z,z+.001)
    m.save()
main()
