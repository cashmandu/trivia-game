"""python white.py <repo>: scraps of the white paper left in people's pictures: small light spots next to a see-through pixel."""
import sys,os,re,glob,numpy as np
from PIL import Image
from scipy import ndimage as N
repo=sys.argv[1]; F={}
for s in glob.glob(repo+'/scenarios/*/stage.json'):
    for m in re.finditer(r'"art":\s*"art/([^"]+)\.png",\s*"frames":\s*(\d+)',open(s).read()): F[m[1]]=int(m[2])
A=repo+'/scenarios/gala/art/'; who=re.compile(r'^(dealer|captain|buyer|valet|curator|auctioneer|admirer|guard|concierge|delegation)')
def scraps(f,k_only=None):
    i=np.array(Image.open(A+f).convert('RGBA')); n=F.get(f[:-4],1); w=i.shape[1]//n; out=[]
    for k in range(n):
        a=i[:,k*w:(k+1)*w]; on=a[...,3]>127; c=a[...,:3].astype(int); light=on&(c.min(-1)>150)&(c.max(-1)-c.min(-1)<30)
        l,m=N.label(light,np.ones((3,3)))
        for z in range(1,m+1):
            q=l==z; s=q.sum()
            if s>26: continue
            ring=N.binary_dilation(q)&~q; o=(~on[ring]).mean()
            if o<.2: continue
            ys,xs=np.nonzero(q); out.append((k,int(ys.min()),int(xs.min()),int(ys.max()),int(xs.max()),int(s),round(float(o),2)))
    return out,n
if __name__=='__main__':
    for f in sorted(os.listdir(A)):
        if not who.match(f) or 'picture' in f or re.search('fist|palm.png',f) and f.startswith('curator'): continue
        o,n=scraps(f)
        if o: print(f[:-4],n,[x for x in o if x[0]==0][:12],len(o))
