from lib import *
S,C=math.sin,math.cos
G=mat("#b0822f",.8,.3);G2=mat("#cf9f45",.8,.3);G3=mat("#7a5820",.6,.2);NAVY=mat("#0c1428",.3);INK="#070b16"
def moulding(m,x0,x1,y0,y1,w,z): # a frame round a board, in three steps, seen from the south
    m.box("back",G3,x0-w,x1+w,y0-w,y1+w,0,.02)
    for a,b,za,zb,c in((w,w*.72,-.004,-z,G),(w*.72,w*.4,-z,-z*.72,G2),(w*.4,w*.2,-z*.72,-z*.9,G),(w*.2,0,-z*.9,-.012,G3)):
        m.ring("moulding",c,(x0-a,y0-a,x1+a,y1+a,za),(x0-b,y0-b,x1+b,y1+b,zb))
def scroll(m,cx,cy,r,z,flip=1,start=0,turns=1.35,t=.03,c=G2):
    n=11;m.add("scroll",c,tube=[[cx+flip*r*(1-.72*i/n)*C(start+turns*2*pi*i/n),cy+r*(1-.72*i/n)*S(start+turns*2*pi*i/n),z,t*(1-.35*i/n)] for i in range(n+1)],round=5,steps=1)
def crest(m,x,y,z,s): # a shell between two scrolls
    for k in range(7):
        a=pi*(k+.5)/7;L=s*(.95+.3*S(a))
        m.add("shell",G2 if k%2 else G,tube=[[x+.12*s*C(a),y+.1*s*S(a),z,.09*s],[x+.65*L*C(a),y+.65*L*S(a),z-.02*s,.24*s],[x+L*C(a),y+L*S(a),z,.12*s]],round=5,steps=1)
    m.add("boss",G2,ball=[.4*s,.34*s,.2*s],at=[x,y+.05*s,z-.03*s],round=8,steps=5)
    for f in(1,-1):
        m.add("leaf",G,tube=[[x+f*.25*s,y+.05*s,z,.16*s],[x+f*1.1*s,y+.32*s,z,.18*s],[x+f*1.9*s,y+.1*s,z,.12*s],[x+f*2.7*s,y+.02*s,z,.05*s]],round=5,steps=2)
        scroll(m,x+f*1.35*s,y+.42*s,.3*s,z,f,-pi/2,t=.1*s)
def boardsign(name,who,W,H=1.3):
    m=Model(name,f"A name board for the {who} door: dark blue lacquer in a carved gold frame. The lettering is a sign in stage.json.")
    x=W/2-.12;m.box("board",NAVY,-x,x,.12,H-.12,-.012,.01)
    m.ring("line",G,(-x+.05,.17,x-.05,H-.17,-.0135),(-x+.075,.195,x-.075,H-.195,-.0135))
    moulding(m,-x,x,.12,H-.12,.12,.05)
    crest(m,0,H,-.02,.2)
    m.add("drop",G,tube=[[-.28,.0,-.02,.03],[0,-.09,-.03,.08],[.28,.0,-.02,.03]],round=5,steps=2)
    for f in(1,-1):
        for y,s in((H-.06,1),(.06,-1)):
            m.add("corner",G2,ball=[.17,.17,.09],at=[f*(W/2-.06),y-.0,-.03],round=8,steps=4)
        scroll(m,f*(W/2+.03),H/2+.2,.16,-.02,f,-pi/2,t=.06);scroll(m,f*(W/2+.03),H/2-.2,.16,-.02,f,pi/2,-1.35,t=.06)
        m.add("bead",G2,ball=[.1,.1,.08],at=[f*(W/2+.03),H/2,-.03],round=7,steps=4)
    m.save()
import subprocess
W={}
for n in("PICASSO","VAN GOGH","DALÍ","MONET"):
    W[n]=int(subprocess.check_output(["node","--input-type=module","-e",f"import {{lettering}} from 'WORK/trivia-game/engine/lettering.js';console.log(lettering('{n}',{{color:'#ffffff'}}).width)"]))
U=.0745
if __name__=="__main__":
    print(W)
    for n,k in W.items(): boardsign("name-board-"+n.lower().replace(" ","-").replace("í","i"),n.title(),round(k*U+.42,2))
    # ---- STAND HERE
    m=Model("stand-here-sign","A brass stand with a framed board of dark blue lacquer. Its gold arrow points down and to the right, at the spot beside it. The words are signs in stage.json. The front faces south.")
    B=mat("#b98a45",.8,.35);B2=mat("#dcb565",.9,.35);B3=mat("#8a6530",.6,.2)
    m.lathe("base",B,[(0,.21),(.02,.215),(.035,.2),(.045,.16),(.06,.15),(.075,.09),(.11,.05),(.13,.035)],round=18)
    m.lathe("ring",B2,[(.118,.04),(.13,.052),(.145,.04)],round=12)
    m.lathe("pole",B,[(.12,.018),(.30,.016)],round=8);    m.lathe("collar",B2,[(.25,.018),(.265,.04),(.285,.045),(.30,.02)],round=10)
    x0,x1,y0,y1=-.385,.385,.37,1.33
    m.box("board",NAVY,x0,x1,y0,y1,-.012,.01);moulding(m,x0,x1,y0,y1,.055,.032)
    for f in(1,-1):
        for y in(y0-.03,y1+.03): m.add("corner",G2,ball=[.075,.075,.05],at=[f*.415,y,-.018],round=8,steps=4)
    crest(m,0,y1+.05,-.012,.1)
    for f in(1,-1): scroll(m,f*.12,y0-.095,.05,0,f,pi/2,-1.35,t=.018)
    # the arrow, towards where they stand: 1.7 m to the side of the stand, on the floor
    cx,cy=0,.60;A=-math.atan2(cy,1.7);print("arrow",A*180/pi)
    def flat(name,c,rows,z,dx=0,dy=0): m.add(name,c,skin=[[[cx+dx+1.3*(px*C(A)-py*S(A)),cy+dy+1.3*(px*S(A)+py*C(A)),z] for px,py in r] for r in rows])
    for c,z,dx,dy in((mat(INK),-.0145,.007,-.007),(None,-.017,0,0)):
        lo,hi=(c or mat("#d9a441",glow=True)),(c or mat("#ffe39a",glow=True))
        flat("arrow",lo,[[(-.17,-.02),(.08,-.026)],[(-.17,0),(.08,0)]],z,dx,dy);flat("arrow",hi,[[(-.17,0),(.08,0)],[(-.17,.02),(.08,.026)]],z,dx,dy)
        flat("arrow head",lo,[[(.045,-.095),(.05,-.09)],[(.075,0),(.235,0)]],z,dx,dy);flat("arrow head",hi,[[(.075,0),(.235,0)],[(.045,.095),(.05,.09)]],z,dx,dy)
        for k in(-.225,-.185):
            flat("feather",lo,[[(k-.035,-.055),(k-.01,-.055)],[(k,0),(k+.028,0)]],z,dx,dy);flat("feather",hi,[[(k,0),(k+.028,0)],[(k-.035,.055),(k-.01,.055)]],z,dx,dy)
    m.save()
