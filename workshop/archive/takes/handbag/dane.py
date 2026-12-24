"""The dog of every picture: the skeleton of dog.py seen from where Carter stands, dressed in Cashus's pictures by hound.py."""
import json,sys,numpy as np
from functools import lru_cache
from PIL import Image,ImageDraw
import dog; from dog import *; import hound
FN=4; F_=DENS*FN
def flat(t,eye=None):
    """Every joint on the card, the way her eye sees it: across and up in metres; and how the card stands."""
    eye=EYE(t) if eye is None else eye; b=bodyc(t); B={l:bones(l,t,b) for l in STEPS}; feet=[B[l][3] for l in STEPS]
    if t<GO: r=np.array([0,0,1.]); v=np.array([-1.,0,0]); yaw=270.
    else: d=b['c']*.5+b['p']*.5-eye; d[1]=0; v=d/np.linalg.norm(d); r=np.array([v[2],0,-v[0]]); yaw=float(np.degrees(np.arctan2(v[0],v[2]))%360)
    plane=min(min(f@v for f in feet)-.035,b['c']@v); e=lambda q:(lambda p:np.array([p@r,p[1]]))(eye+(q-eye)*((plane-eye@v)/((q-eye)@v))); mid=b['c']*.5+b['p']*.5
    J=dict(T=e(b['teeth']),S=e(b['skull']),R=e(b['root']),C=e(b['c']),H=e(b['p']),M=e(mid+ahead(b['mid'],b['tp']+90)*b['arch']))
    for l in STEPS: j,el,w,q,paw,h,miss,u=B[l]; J[l]=[e(j),e(el),e(w),e(q)]; J[l+'paw']=paw; J[l+'swing']=u
    # tail: a chain that trails the hips
    p,hp,tp=b['p'],b['hp'],b['tp']; pts=[p-ahead(hp,tp)*.10+ahead(hp,tp+90)*.105]
    for i in range(7):
        tt=max(0,t-.45*i); hh2=P['hp'](tt); ang=P['tail'](tt)+trunk_pitch(tt)*.4-62+i*9*np.interp(t,[GO,GO+6],[1,.6]); side=wag(t-.35*i)*(.5+.1*i); d=-ahead(hh2,0)*np.cos(rad(ang))+UP*np.sin(rad(ang)); d=d*np.cos(rad(side))+right(hh2)*np.sin(rad(side)); pts.append(pts[-1]+d*.055)
    pts=np.array(pts); pts[:,1]=np.maximum(pts[:,1],(0. if p[0]>-62.97 else 1.)+.022); J['tail']=np.array([e(q) for q in pts])
    k=(plane-eye@v)/((mid-eye)@v); e2=mid-eye; look=np.degrees(np.arctan2(e2[0],e2[2])); view=lambda h:float((h-look+180)%360-180)        # 0 away from her, 90 to the right, 180 towards her
    return J,dict(eye=eye,r=r,v=v,plane=plane,yaw=yaw,k=k,b=b,feet=feet,see=(view(b['hp']),view(b['hc']),view(b['hh'])),e=e)
def facing(t,see):
    """The angle the picture is chosen by: his whole body, or where chest and head are going once he turns away."""
    u=lambda *q:float(np.degrees(np.angle(sum(np.exp(1j*np.radians(x)) for x in q)))); return see[1] if t<46 else u(see[0],see[1]) if t<=122.5 or t>129 else u(see[1],see[2])
def figure(t,see):
    """Which of Cashus's pictures he is made of: the one with the nearest view and pose."""
    side=facing(t,see); a=abs(see[1]); b=abs(side)
    if t<6: return 'D1-1'
    if t<27: return 'D2-1'
    if t<30.5: return 'D2-2'
    if t<37: return 'D3-2'
    if t<42: return 'D2-3'
    if t<46.5: return 'D1-1'
    if t<53: return 'D1-4' if b>163 else 'D1-3' if t<50.5 else 'D2-4'
    if t<106: return 'D2-3'
    if t<113.5: return 'D2-4'
    if t<=122.5: return 'D2-5'
    if t<130: return 'D1-3' if t<124 else 'D3-4' if t<125.5 else 'D1-4' if b>160 else 'D3-3' if b>=118 else 'D3-1' if b>70 else 'D3-5'
    return ('D3-5' if t>129 else 'D3-1') if a>17 else 'D3-6'
KIND={**{f:'side' for f in('D1-1','D2-1','D2-2','D2-3','D3-1','D3-2')},**{f:'turned' for f in('D1-3','D2-4','D3-3','D3-4','D2-5')},'D1-4':'front','D1-5':'away','D3-5':'away','D1-6':'back','D3-6':'back'}
POOL={'side':{'RF':(('D1-1','D2-3'),('D1-1','D2-1','D3-2','D3-1')),'LF':(('D1-1','D2-3','D2-1'),('D1-1','D2-1','D2-2','D3-1')),'RH':(('D1-1','D2-1','D2-3'),('D1-1','D2-1','D3-2','D3-1')),'LH':(('D1-1','D2-1','D2-3'),('D1-1','D2-1','D2-2','D3-1'))},
 'turned':{'RF':(('D1-3','D2-4'),('D1-3','D3-4','D3-3')),'LF':(('D1-3','D2-4'),('D1-3','D3-4','D3-3')),'RH':(('D1-3','D2-4'),('D1-3','D3-4','D3-3')),'LH':(('D1-3','D2-4'),('D1-3','D3-3','D2-4'))},
 'front':{k:(('D1-4',),('D1-4',)) for k in dog.STEPS},'away':{k:(('D1-5',),('D1-5','D3-5')) for k in dog.STEPS},'back':{k:(('D1-6',),('D1-6','D3-6')) for k in dog.STEPS}}
def draw(t,eye=None,fig=None):
    J,g=flat(t,eye); w,h=CELL; name=figure(t,g['see']) if fig is None else fig; see=facing(t,g['see']); flip=see<0; k=hound.SC*g['k']
    low=np.floor(min(J[l][3][1] for l in STEPS)*DENS+.35)-1; left=np.round((g['b']['c']*.5+g['b']['p']*.5)@g['r']*DENS)-w//2 if False else np.round((J['C'][0]+J['H'][0])/2*DENS)-w//2
    def px(q): x=(q[0]*DENS-left)*FN; return np.array([w*FN-x if flip else x,(low+h-q[1]*DENS)*FN])
    Q={a:px(J[a]) for a in('T','S','R','C','H','M')}; near='L' if flip else 'R'
    for l in STEPS: Q[('R' if l[0]==near else 'L')+l[1]]=[px(q) for q in J[l]]
    Q['tail']=np.array([px(q) for q in J['tail']]); Q['head']=-P['ph'](t); Q['wag']=wag(t)*.5; Q['ground']=max(Q0[1] for Q0 in(px(J[l][3]) for l in STEPS))-2
    lowers={}
    for p in('RF','LF','RH','LH') if name!='D2-5' else ():
        l=(near if p[0]=='R' else ('R' if near=='L' else 'L'))+p[1]; Q[p+'paw']=J[l+'paw']; stand=J[l+'swing']==0; pool=POOL[KIND[name]][p][0 if stand else 1]; own=name if (not stand or p in hound.FLAT.get(name,())) else pool[0]; lowers[p]=name if name=='D2-3' and p[1]=='H' and t>=53 else hound.suited(own,Q,p,pool,75 if name=='D2-4' else 36)
    if name=='D2-5': Q.update({('R' if l[0]==near else 'L')+l[1]+'paw':0 for l in STEPS})
    HOOK=np.interp(t,[46,49],[0,1])
    d=Q['tail'][1]-Q['tail'][0]; ax=Q['C']-Q['H']; down=(np.degrees(np.arctan2(d[1],-d[0]))-np.degrees(np.arctan2(-ax[1],ax[0]))*1+180)%360-180; lowers['tail']=name if KIND[name]!='side' or name in('D2-2','D3-1','D3-2') else 'D2-1' if down<35 else 'D2-3'
    im=hound.small(hound.place(name,Q,k,(h*FN,w*FN),lowers=lowers))
    q=Q['ring'][0]*(1-HOOK)+Q['ring'][1]*HOOK; q=((w*FN-q[0] if flip else q[0])/FN+left)/DENS,(low+h-q[1]/FN)/DENS; ring=g['r']*q[0]+g['v']*g['plane']; ring[1]=q[1]; to=g['eye']-ring; ring=ring+to/np.linalg.norm(to)*.02      # the hook of the leash, a finger in front of the picture
    if flip: im=im[:,::-1]
    im=im.copy(); m=im[...,3]>0; rows=np.nonzero(m.any(1))[0]; lift=h-1-rows.max(); im=np.roll(im,lift,0); at=g['r']*((left+w/2)/DENS)+g['v']*g['plane']; at[1]=(low+lift)/DENS
    return im,dict(at=at,yaw=g['yaw'],mouth=g['b']['teeth'],collar=ring,heading=P['hc'](t)%360,drawn=g['e'](g['b']['teeth']),clipped=0,feet=[f.tolist() for f in g['feet']],plane=g['plane'],mid=float((g['b']['c'][2]+g['b']['p'][2])/2),Q=Q,lowers=lowers,see=g['see'],fig=name,lift=lift)
def sheet_(fr,path,per=6,scale=3,workers=4):
    from multiprocessing import get_context
    with get_context('fork').Pool(workers) as p: ims=dict(zip(fr,p.map(draw,fr,2)))
    sheet(fr,path,scale,per,ims); return ims
def bake(workers=4):
    """The strip and the tracks. Pictures that are the same are kept once; past the curtain the dog is hidden."""
    from multiprocessing import get_context
    last=151; hound.palette()
    with get_context('fork').Pool(workers) as p: ims=p.map(draw,range(last+1),4)
    cells,seen,tr=[],{},{k:[] for k in('at','picture','yaw','shown','mouth','collar','heading','drawnTeeth','mid')}
    for t in range(0,END+1):
        im,m=ims[min(t,last)]; b=im.tobytes()
        if b not in seen: seen[b]=len(cells); cells.append(im)
        for k,v in(('at',m['at']),('mouth',m['mouth']),('collar',m['collar']),('drawnTeeth',m['drawn'])): tr[k].append([round(float(x),4) for x in v])
        tr['picture'].append(seen[b]); tr['yaw'].append(round(m['yaw'],2)); tr['shown'].append(int(t<150)); tr['heading'].append(round(m['heading'],1)); tr['mid'].append(round(m['mid'],3))
    w,h=CELL; rows=-(-len(cells)//COLS); S=np.zeros((rows*h,COLS*w,4),np.uint8)
    for i,c in enumerate(cells): S[i//COLS*h:i//COLS*h+h,i%COLS*w:i%COLS*w+w]=c
    Image.fromarray(S).save('out/dog.png'); print('cells',len(cells),S.shape)
    json.dump(dict(strip=dict(art='art/dog.png',frames=len(cells),rows=rows,cell=CELL,size=[w/DENS,h/DENS]),framesPerSecond=FPS,count=END+1,eye=[[round(float(x),3) for x in EYE(t)] for t in range(END+1)],gaits=GAITS,**tr),open('out/dog.json','w'))
if __name__=='__main__' and sys.argv[1:]==['bake']: bake()
elif __name__=='__main__':
    a,b,c=(int(v) for v in sys.argv[1:4]); ims=sheet_(list(range(a,b,c)),'out/dane.png',int(sys.argv[4]) if len(sys.argv)>4 else 4)
    print({t:(ims[t][1]['fig'],[round(v) for v in ims[t][1]['see']],ims[t][1]['lift']) for t in ims})
