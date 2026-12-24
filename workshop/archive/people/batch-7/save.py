"""Saves a hand as a small palette picture, glove and gold each with colours of their own."""
from PIL import Image
import numpy as np
def few(c,n):
    q=Image.fromarray(c.reshape(1,-1,3)).quantize(n,method=Image.Quantize.MEDIANCUT,dither=0);p=np.array(q.getpalette()[:3*n],np.uint8).reshape(-1,3);return p[np.asarray(q)[0]]
def save(a,path,glove=20,gold=7):
    a=a.copy();on=a[...,3]>0;c=a[...,:3].astype(int)
    g=on&(c[...,0]-c[...,2]>40)&(c[...,0]>80);rows=np.arange(a.shape[0])[:,None];g&=(rows>90)&(rows<122);l=on&~g
    a[l,:3]=few(a[l][:,:3],glove)
    if g.any():a[g,:3]=few(a[g][:,:3],gold)
    a[~on]=0;keys,i=np.unique(a.reshape(-1,4),axis=0,return_inverse=True);i=i.reshape(a.shape[:2])
    m=Image.fromarray(i.astype(np.uint8),'P');m.putpalette(keys[:,:3].astype(np.uint8).tobytes());m.info['transparency']=bytes(keys[:,3].astype(np.uint8).tolist())
    m.save(path,transparency=bytes(keys[:,3].astype(np.uint8).tolist()),optimize=True);return len(keys)
