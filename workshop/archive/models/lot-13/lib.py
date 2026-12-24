import json,math
import sys;M=sys.argv[1] if len(sys.argv)>1 else 'WORK/chase/part/models/'
pi=math.pi
def rd(o): return [rd(x) for x in o] if isinstance(o,(list,tuple)) else (round(o,3) if isinstance(o,float) else o)
def lerp(a,b,t): return a+(b-a)*t
def fr(a,b,n): return [lerp(a,b,i/n) for i in range(n+1)]
class Model:
    def __init__(s,name,about): s.name,s.about,s.parts=name,about,[]
    def add(s,name,mat,**k):
        p={"name":name,**{a:rd(b) for a,b in k.items()}}
        p.update({a:b for a,b in mat.items() if a not in p}); s.parts.append(p); return p
    def save(s):
        open(M+s.name+'.json','w').write('{\n  "about": '+json.dumps(s.about)+',\n  "parts": [\n    '+',\n    '.join(json.dumps(p) for p in s.parts)+'\n  ]\n}\n')
    # helpers
    def box(s,name,mat,x0,x1,y0,y1,z0,z1,**k): s.add(name,mat,block=[x1-x0,y1-y0,z1-z0],at=[(x0+x1)/2,y0,(z0+z1)/2],**k)
    def lathe(s,name,mat,prof,at=(0,0,0),round=12,**k): s.add(name,mat,loft=[[h,2*r,2*r] for h,r in prof],at=list(at),round=round,steps=1,**k)
    def ring(s,name,mat,a,b,**k): # sloping rectangular ring from rect a to rect b, each (x0,y0,x1,y1,z); seen from the south
        def c(r): x0,y0,x1,y1,z=r; return [[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[x0,y0,z]]
        A,B=c(a),c(b)
        for i in range(4): s.add(name,mat,skin=[[A[i],A[i+1]],[B[i],B[i+1]]],**k)
    def face(s,name,mat,x0,y0,x1,y1,z,**k): s.add(name,mat,skin=[[[x0,y0,z],[x1,y0,z]],[[x0,y1,z],[x1,y1,z]]],**k)
    def both(s,start): # the same again on the north face, as seen in a mirror
        for p in s.parts[start:]:
            q=dict(p)
            if 'skin' in q: q['skin']=[[[v[0],v[1],-v[2]] for v in r][::-1] for r in q['skin']]
            elif 'tube' in q: q['tube']=[[v[0],v[1],-v[2],*v[3:]] for v in q['tube']]
            if 'at' in q: a=q['at'];q['at']=[a[0],a[1],-a[2]]
            if 'turn' in q: a=q['turn'];q['turn']=[-a[0],-a[1],a[2]]
            s.parts.append(q)
def mat(color,shine=0,mirror=0,**k):
    m={"color":color}
    if shine:m["shine"]=shine
    if mirror:m["mirror"]=mirror
    m.update(k);return m
walnut=mat("#70472b",.35,speckle=["#70472b","#7a4f31","#653f25"],grain=[.03,.4,.03])
walnutH=mat("#70472b",.35,speckle=["#70472b","#7a4f31","#653f25"],grain=[.4,.03,.03])
walnutD=mat("#5a3822",.3)
gold=mat("#c39a4c",.8,.3)
brass=mat("#b98a45",.8,.35)
iron=mat("#3b3835",.35,speckle=["#3b3835","#46423d","#4c3a30"],grain=.04)
copper=mat("#8f5232",.5,.2,speckle=["#8f5232","#985a38","#864a2c","#8f5232","#985a38","#7a4428","#5f7565"],grain=.05)
glow=lambda c="#fff6dc":mat(c,glow=True)
red=mat("#8a1420",.1)
