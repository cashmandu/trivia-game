"""Two seconds of talking, 24 pictures: the mouth shut, half open and open, the hand that is up beating time, the head nodding on the stressed syllables.
The mouths are the ones there are already; nothing is drawn."""
from tw import *
from front import save
from math import sin,pi
BOX={'admirer':(35,17,41,20),'dealer':(35,16,40,19),'captain':(32,20,38,23),'auctioneer':(38,25,45,29),'valet':(44,19,49,23),'curator':(31,15,36,18),'guard':(36,19,42,22)}
MOUTH=[0,1,2,2,1,0,1,2,1,1,2,2,0,0,1,2,2,1,0,1,2,1,0,0]
BEATS=[2,7,14,19]
def beat(k,late=0):
    """How far into a stress: down fast, back up slowly. The last picture leads into the first."""
    v=0
    for b in BEATS:
        d=(k-late-b)%24; v=max(v,(0,.7,1,.75,.4,.15)[int(d)] if d<6 else 0)
    return v
def offset(a,b,box,j):
    """How far the head sits elsewhere in the other picture."""
    x0,y0,x1,y1=box; best=None; cy,ny=int(j['C'][1]),int(j['N'][1]); cx=int(j['C'][0]); a_,b_=a[...,:3].astype(int),b[...,:3].astype(int)
    for dy in range(-4,5):
        for dx in range(-8,9):
            e=0;n=0
            for y in range(cy+4,y0-1):
                for x in range(cx-8,cx+9):
                    if 0<=y+dy<b.shape[0] and 0<=x+dx<b.shape[1]: e+=abs(a_[y,x]-b_[y+dy,x+dx]).sum(); n+=1
            if best is None or e/n<best[0]: best=(e/n,dx,dy)
    return best
def halves(open_,shut):
    """Half open: only the upper half of what changes."""
    d=(open_!=shut).any(-1); ys=np.flatnonzero(d.any(1)); h=shut.copy(); 
    if len(ys)<2: return open_.copy()
    dark=open_[...,:3].astype(int).sum(-1); low=ys[(len(ys))//2:]; m=d.copy(); m[low[-1]+1:]=0; m[low]=0; h[m]=open_[m]; return h
def both(name):
    """The picture with its mouth open, and with it shut."""
    who=name.split('-')[0]
    if name=='baron': a,b=load('guest-man-42-quarter-speaking',0,2),load('guest-man-42-quarter-speaking',1,2)
    elif name=='baroness': a,b=load('guest-woman-23-quarter-speaking',0,2),load('guest-woman-23-quarter-speaking',1,2)
    elif name in PASTE:
        b=load(name); a=b.copy(); (x0,y0,x1,y1),(X,Y)=PASTE[name]; s=load(who+'-talk',0)[y0:y1+1,x0:x1+1]; a[Y:Y+s.shape[0],X:X+s.shape[1]]=s; return a,b
    elif name in ('concierge-talk','buyer-talk') or not name in J or name+'-talk' in TWO: a,b=load(name if name.endswith('-talk') else name+'-talk',0,2),load(name if name.endswith('-talk') else name+'-talk',1,2)
    else:
        a,f=load(name,0),load(name,1); box=BOX[who]; e,dx,dy=offset(a,f,box,J[name]); x0,y0,x1,y1=box; b=a.copy(); b[y0:y1+1,x0:x1+1]=f[y0+dy:y1+1+dy,x0+dx:x1+1+dx]; print(name,round(e),dx,dy); return a,b
    dark=lambda p:p[...,:3].astype(int).sum(-1)[(a!=b).any(-1)].sum()
    return (a,b) if dark(a)<dark(b) else (b,a)
PASTE={'auctioneer-raise':((38,26,44,28),(39,25)),'auctioneer-throw':((39,27,43,28),(44,32)),'auctioneer-reach':((39,27,43,28),(44,31)),'admirer-scoff':((36,18,41,19),(36,18))}
TWO={'admirer-curious-talk','dealer-explain-talk','dealer-bow-talk','captain-radio-talk','captain-raise-talk','curator-grip-talk','guard-palm-talk'}
def up(j,s): S,E,W,F=j[s]; return W[1]<j['P'][1]-14 or F[1]<W[1]
def turn_(p,o,g): x,y=np.subtract(p,o); return (o[0]+x*np.cos(g)-y*np.sin(g),o[1]+x*np.sin(g)+y*np.cos(g))
def shutgaps(o):
    """No slivers of daylight between an arm and the body it hangs against."""
    on=o[...,3]>0; m=np.zeros_like(on); m[:,1:-1]=~on[:,1:-1]&on[:,:-2]&on[:,2:]; m[125:]=0; ys,xs=np.nonzero(m); o[ys,xs]=o[ys,xs-1]; return o
def strip(name,key=None,swing=7,nod=0,still=()):
    open_,shut=both(name); half=halves(open_,shut); key=key or name; pics=[Pic(key,pic=p) for p in(shut,half,open_)]; out=[]
    for k in range(24):
        a=pics[MOUTH[k]]; j=dict(a.j); b,l=beat(k),beat(k,1); lean=.7*sin(2*pi*k/24)
        sh=lambda q,dx,dy:tuple(np.add(q,(dx,dy)))
        j['C']=sh(j['C'],lean+.4*b,nod*b); j['N']=sh(j['N'],lean,nod*.45*b)
        for s,sg in(('L',1),('R',-1)):
            S,E,W,F=[sh(q,lean,0) for q in j[s]]
            if up(a.j,s) and s not in still:
                g=np.radians(swing)*(l-.35)*sg; W2=turn_(W,E,g*(1 if F[0]>W[0] or abs(F[0]-W[0])<6 else 1)); d=np.subtract(W2,W); W,F=W2,turn_(sh(F,*d),W2,g*.8)
            j[s]=(S,E,W,F)
        out.append(shutgaps(draw(a,j,use={0:pics[0],1:a})))
    return out
JOBS=['concierge-talk','admirer-talk','admirer-curious','admirer-scoff','dealer-talk','dealer-explain','dealer-bow','captain-talk','captain-radio','captain-raise','auctioneer-talk','auctioneer-raise','auctioneer-reach','auctioneer-throw','curator-talk','curator-grip','guard-talk','guard-palm','buyer-talk','valet-talk']
def heads(names,file):
    r=[]
    for n in names:
        o,s=both(n); j=J[n]; y=max(int(j['C'][1]),0); x=int(j['N'][0]); r+=[f[y:y+30,max(x-15,0):x+17] for f in (o,halves(o,s),s)]
    r=[np.pad(f,((0,30-f.shape[0]),(0,32-f.shape[1]),(0,0))) for f in r]; show([r[i:i+9] for i in range(0,len(r),9)],file,6)
if __name__=='__main__':
    heads(['auctioneer-raise','auctioneer-throw','auctioneer-reach','admirer-scoff','admirer-talk','dealer-talk','captain-talk','curator-talk','guard-talk'],'kh.png')
    rows=[]
    for n,k in(('baron','gm-talk'),('baroness','gw-talk')):
        g={'baron':'guest-man-42','baroness':'guest-woman-23'}[n]; f=strip(n,key=k,still=('L',)); save(f,g+'-quarter-speaking'); show([[f[k] for k in(0,2,3,5,8,14,16)]],n+'.png',3)
        print(n,[(int((load(g+'-quarter-speaking',0,2)!=load(g+'-quarter'+s)).any(-1).sum()),s) for s in('','-talk','-laugh')])
    for n in JOBS:
        f=strip(n,still=('L','R') if n in('captain-raise','curator-grip') else ()); save(f,n if n.endswith('-talk') else n+'-talk'); rows.append([f[k] for k in(0,2,3,5,8,14,16)])
    for i in range(0,20,4): show([rows[i]+rows[i+1],rows[i+2]+rows[i+3]],'k%d.png'%(i//4),2)
