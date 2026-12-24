import os,sys; sys.path.insert(0,'/tmp/w')
import numpy as np
from PIL import Image
from tw import show
A='/tmp/base/scenarios/gala/art/'
L=lambda n:np.asarray(Image.open(A+n+'.png').convert('RGBA')).copy()
G=sorted({f[:-4] for f in os.listdir(A) if f.startswith('guest-') and f.count('-')==2}); T={}
for g in G: T.setdefault((L(g).shape,g.split('-')[1]),g)
print(T)
def neck(p):
    on=p[...,3]>0; ys=np.flatnonzero(on.any(1)); top=ys.min(); h=p.shape[0]; w=on.sum(1); r=range(top+int(h*.10),top+int(h*.19)); y=min(r,key=lambda y:(w[y],-y)); xs=np.flatnonzero(on[y]); return y,(xs.min()+xs.max())/2
def join(body,head):
    (y,x),(v,u)=neck(body),neck(head); o=body.copy(); o[:y]=0; dx,dy=round(x-u),y-v; ys,xs=np.nonzero(head[:v,:,3]); Y,X=ys+dy,xs+dx; ok=(Y>=0)&(X>=0)&(X<o.shape[1]); o[Y[ok],X[ok]]=head[ys[ok],xs[ok]]; return o
rows=[]
for g in T.values():
    f,q,s,b,k=[L(g+x) for x in('','-quarter','-side','-quarter-back','-back')]; print(g,neck(f),neck(q),neck(s)); rows.append([x[:80] for x in(f,join(f,q),q,join(q,s),s,join(b,s),b)])
show([rows[i]+rows[i+1] for i in range(0,len(rows)-1,2)],'n.png',2)
