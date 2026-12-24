"""Keep everything still that a pose doesn't use: python lock.py <repo> [sheet.png]
Every pose, gesture and talking picture of someone is laid over their standing picture. It is first
shifted a little so that the bodies meet, then the legs (and whatever else is the same) come from the
standing picture, pixel for pixel. Nothing is drawn: every pixel comes from one of the two pictures."""
import sys,json,re,numpy as np
from PIL import Image
sys.path.insert(0,'/tmp/m5')
from pairs import pairs,MOVE
NEAR=30
LOW=.57 # below everyone's hanging hands, so nobody gets a third one
SKIP=re.compile(r'swing|knees|look-back|swung|rear-mirror|surrender|carter|throw|buyer-raise|buyer-grip|guard-reach|valet-palm')
def load(p): return np.array(Image.open(p).convert('RGBA')).astype(np.int16)
def move(a,dx,dy):
    o=np.zeros_like(a); h,w=a.shape[:2]
    o[max(0,dy):h+min(0,dy),max(0,dx):w+min(0,dx)]=a[max(0,-dy):h+min(0,-dy),max(0,-dx):w+min(0,-dx)]; return o
def off(a,b):
    oa,ob=a[...,3]>127,b[...,3]>127; c=abs(a[...,:3]-b[...,:3]).max(2).astype(float); c[~oa&~ob]=0; c[oa!=ob]=140; return c
def fits(base,pose,seated):
    h=base.shape[0]; top=pose[...,3]>127; best=None
    for dy in range(-3,4):
        for dx in range(-7,8):
            q=move(pose,dx,dy); 
            if (q[...,3]>127).sum()<top.sum()-6: continue
            s=slice(int(h*.18),int(h*.62)); c=off(base,q)[s]; sc=np.minimum(c,60).sum()*(1+.004*(abs(dx)+abs(dy)))
            if best is None or sc<best[0]: best=(sc,dx,dy)
    return best[1:]
def seam(base,q,lo,hi):
    """For every column the row where the standing picture takes over."""
    c=off(base,q); c=np.maximum(c-12,0); h,w=c.shape; two=c[:-1]+c[1:]; two=np.vstack([two,two[-1:]]) # the join lies between two rows
    INF=1e9; D=np.full((h,w),INF); P=np.zeros((h,w),int); two=two+.6; two[:lo]=INF; two[hi:]=INF; D[:,0]=two[:,0]
    J=12
    for x in range(1,w):
        # a step of any height costs what it cuts through
        a,b=c[:,x-1],c[:,x]; cum=np.concatenate([[0],np.cumsum((a+b)/2+1.2)])
        for y in range(lo,hi):
            y0,y1=max(lo,y-60),min(hi,y+61); r=np.arange(y0,y1); cost=D[r,x-1]+abs(cum[r]-cum[y]); k=int(np.argmin(cost)); D[y,x]=cost[k]+two[y,x]; P[y,x]=r[k]
    y=int(np.argmin(D[:,-1])); path=np.zeros(w,int)
    for x in range(w-1,-1,-1): path[x]=y; y=P[y,x]
    return path
def lock(base,pose):
    """Answers the shift and where the standing picture shows."""
    h=base.shape[0]; dx,dy=fits(base,pose,False); q=move(pose,dx,dy); path=seam(base,q,int(h*LOW),int(h*.97))
    rows=np.arange(h)[:,None]; below=rows>path[None,:]
    same=off(base,q)<=NEAR
    # no single stray pixels: a pixel only stays if most round it do
    n=sum(np.roll(np.roll(same,i,0),j,1) for i in(-1,0,1) for j in(-1,0,1)); same&=n>=5
    return dx,dy,below|same,path
def main(repo,sheet=None):
    A=repo+'/scenarios/gala/'; done={}; shown=[]
    P=pairs(repo); 
    # a picture that is laid over more than one: the plain one wins
    for (b,p),(l,k) in sorted(P.items(),key=lambda i:('-grip' in i[0][0],i[0])):
        if k in('blink','startled') and k=='blink': continue
        if SKIP.search(p) or b.startswith('shared') or p.startswith('shared') or k.endswith(' talk'): continue
        if p in done or b in done: continue
        base=load(A+b); strip=load(A+p); w=base.shape[1]; n=1 if isinstance(l,str) else l.get('frames',1)
        if strip.shape[1]!=w*n or strip.shape[0]!=base.shape[0]: print('size',b,p); continue
        dx,dy,keep,path=lock(base,strip[:,:w]); out=[]
        first=strip[:,:w]
        for i in range(n):
            f=strip[:,i*w:(i+1)*w]; q=move(f,dx,dy); o=np.where(keep[...,None],base,q); act=move((f!=first).any(2)[...,None].astype(np.int16),dx,dy)[...,0]>0; o=np.where(act[...,None],q,o); out.append(o)
        o=np.concatenate(out,1); before=(off(base,first)>0).sum(); after=((base!=out[0]).any(2)&((base[...,3]>127)|(out[0][...,3]>127))).sum(); body=(base[...,3]>127).sum()
        done[p]=(dx,dy,keep,o,b,first); shown.append((b,p,base,first,out[0],100*before/body,100*after/body,dx,dy))
    # the same pose while talking: the same shift and the same still parts
    for (b,p),(l,k) in P.items():
        if not k.endswith(' talk') or b not in done or p in done: continue
        dx,dy,keep,o,_,first=done[b]; strip=load(A+p); w=first.shape[1]; n=l['frames']; ref=load(A+b); out=[]
        for i in range(n):
            f=strip[:,i*w:(i+1)*w]; act=move((f!=ref).any(2)[...,None].astype(np.int16),dx,dy)[...,0]>0; out.append(np.where(act[...,None],move(f,dx,dy),o))
        done[p]=(dx,dy,keep,np.concatenate(out,1),b,first)
    return done,shown,A
if __name__=='__main__':
    done,shown,A=main(sys.argv[1])
    for p,d in done.items(): Image.fromarray(d[3].astype(np.uint8)).save('/tmp/m5/locked/'+p[4:])
    seen=set()
    for b,p,_,_,_,x,y,dx,dy in shown:
        print('%-26s %-34s %4d%% -> %3d%%  shift %d,%d'%(b[4:-4],p[4:-4],x,y,dx,dy))
