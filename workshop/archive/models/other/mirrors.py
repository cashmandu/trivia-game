"""Hangs the three looking glasses in the SUV: python3 mirrors.py <game>
Works out how each has to be turned, so that whoever drives sees the street behind them in it, writes that to mirrors.json for
seal.py, and puts the things into every room of stage.json that has the SUV. Positions are the car's own: east is the driver's side
(+x), the nose is at -z."""
import json,math,re,sys
G=sys.argv[1];HERE=__file__.rsplit('/',1)[0] if '/' in __file__ else '.'
EYE=(.38,1.40,.1)
def aim(middle,behind):
    unit=lambda v:[a/math.hypot(*v) for a in v]
    f=unit([a+b for a,b in zip(unit([e-m for e,m in zip(EYE,middle)]),unit(behind))])
    return math.degrees(math.atan2(-f[0],-f[2])),-math.degrees(math.asin(f[1]))
M={'inside':((0,1.52,-.437),(0,-.06,1),(.235,.07)),'left':((1.075,1.14,-.745),(.12,-.01,1),(.2,.13)),'right':((-1.075,1.14,-.745),(-.12,-.01,1),(.2,.13))}
out={};lines=[]
for n,(m,b,(w,h)) in M.items():
    yaw,tip=aim(m,b)
    name,on,at,face={'inside':('rear-view mirror','suv',m,yaw),'right':('right wing mirror','suv',m,yaw)}.get(n,('left wing mirror','driver door',None,None))
    if at is None:                                        # the left one is on the door, which faces east at .905, -.35
        at=(m[2]+.35,m[1],.905-m[0]);face=yaw+90
    face=(face+180)%360-180
    # the thing's "at" is the middle of its lower edge
    t,a=math.radians(tip),math.radians(face)
    y,z=-h/2*math.cos(t),h/2*math.sin(t)
    base=[round(at[0]+z*math.sin(a),4),round(at[1]+y,4),round(at[2]+z*math.cos(a),4)]
    lines.append((name,{"label":"Mirror","shape":"mirror","size":[w,h],"round":True,**({"wide":1.35 if n=="inside" else 2.2}),"on":on,"at":base,"facing":round(face,1),"tip":round(tip,1),"color":"#46505f"}))
    out[n]=[list(at),round(face,1),round(tip,1),w,h]
json.dump(out,open(HERE+'/mirrors.json','w'))
p=G+'/scenarios/gala/stage.json';s=open(p).read()
s=re.sub(r'\n +"(rear-view|left wing|right wing) mirror": \{[^\n]*',"",s)
new=''.join('\n        '+json.dumps(n)+': '+json.dumps(d)+',' for n,d in lines)
s,k=re.subn(r'(\n +"rev counter needle": \{[^\n]*)',lambda m:m[1]+new,s)
open(p,'w').write(s);json.loads(s);print(k,lines)
