"""python3 write.py <scenario's art folder>: the strip of the right hand with the banana, as a small palette picture."""
import sys,numpy as np
from PIL import Image
a=np.load('small.npy');n,h,w,_=a.shape
a=np.concatenate(list(a),1).copy();on=a[...,3]>0;c=a[...,:3].astype(int)
sat=on&(c.max(2)-c.min(2)>24);dark=on&~sat
def few(v,k):
    q=Image.fromarray(v.reshape(1,-1,3)).quantize(k,method=Image.Quantize.MEDIANCUT,dither=0);p=np.array(q.getpalette()[:3*k],np.uint8).reshape(-1,3);return p[np.asarray(q)[0]]
a[dark,:3]=few(a[dark][:,:3],22);a[sat,:3]=few(a[sat][:,:3],40);a[~on]=0
keys,i=np.unique(a.reshape(-1,4),axis=0,return_inverse=True);i=i.reshape(a.shape[:2]);al=bytes(keys[:,3].astype(np.uint8).tolist())
m=Image.fromarray(i.astype(np.uint8),'P');m.putpalette(keys[:,:3].astype(np.uint8).tobytes());m.save(sys.argv[1]+'/carter-right-banana.png',transparency=al,optimize=True);print(m.size,len(keys))
