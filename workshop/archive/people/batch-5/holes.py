"""python holes.py <repo>: small see-through spots inside people, where the room would shine through."""
import sys,os,re,glob,numpy as np
from PIL import Image
from scipy import ndimage as N
repo=sys.argv[1]; F={}
for s in glob.glob(repo+'/scenarios/*/stage.json'):
    for m in re.finditer(r'"art":\s*"art/([^"]+)\.png",\s*"frames":\s*(\d+)',open(s).read()): F[m[1]]=int(m[2])
A=repo+'/scenarios/gala/art/'; who=re.compile(r'^(dealer|captain|buyer|valet|curator|auctioneer|admirer|guard|concierge|delegation|gallery-guard|bidder)')
for f in sorted(os.listdir(A)):
    if not who.match(f) or 'picture' in f: continue
    i=np.array(Image.open(A+f).convert('RGBA')); n=F.get(f[:-4],1); w=i.shape[1]//n; out=[]
    for k in range(n):
        on=i[:,k*w:(k+1)*w,3]>127; l,c=N.label(~on); 
        for z in range(1,c+1):
            m=l==z; ys,xs=np.nonzero(m)
            if m[0].any() or m[-1].any() or m[:,0].any() or m[:,-1].any(): continue
            if m.sum()<=14: out.append((k,int(ys.min()),int(xs.min()),int(m.sum())))
    if out: print(f,n,out[:14],len(out))
