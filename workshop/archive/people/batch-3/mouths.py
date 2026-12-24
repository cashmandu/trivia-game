"""Moving mouths and blinks for pictures that have none. Every changed pixel is a colour, and nearly always a whole mouth, from the same person's own pictures."""
import numpy as np
from legs import art,strip,save
def copy(to,frm,box,at,flip=False):
    x0,y0,x1,y1=box; b=frm[y0:y1+1,x0:x1+1]; b=b[:,::-1] if flip else b; X,Y=at; w=to[Y:Y+b.shape[0],X:X+b.shape[1]]; ok=(b[...,3]>0)&(w[...,3]>0); w[ok]=b[ok]
def put(to,frm,at,*spots):
    for x,y in spots: to[y,x]=frm[at[1],at[0]]
def mouths():
    r={}
    a=art('concierge-talk'); c=a.copy(); copy(c,art('concierge'),(36,15,43,18),(35,15)); r['concierge-talk']=[a,c]
    a=art('buyer-talk'); c=a.copy(); put(c,a,(51,17),*[(x,18) for x in range(48,53)]); r['buyer-talk']=[a,c]
    a=art('guard-palm'); c=a.copy(); copy(c,art('guard-talk',1,2),(36,19,42,22),(36,23)); r['guard-palm']=[a,c]
    a=art('admirer-curious'); c=a.copy(); copy(c,art('admirer-talk',0,2),(36,18,41,19),(32,20)); r['admirer-curious']=[c,a]
    a=art('dealer-explain'); c=a.copy(); copy(c,art('dealer-talk',0,2),(35,17,40,19),(36,17)); r['dealer-explain']=[c,a]
    a=art('dealer-bow'); d=art('dealer-talk',0,2); c=a.copy(); put(c,d,(38,18),(34,25),(35,25),(36,25)); r['dealer-bow']=[c,a]
    a=art('curator-grip'); c=a.copy(); copy(c,art('curator-talk',0,2),(31,16,36,19),(29,16),True); r['curator-grip']=[c,a]
    k=art('captain-talk',0,2)
    a=art('captain-radio'); c=a.copy(); put(c,k,(36,21),(31,21),(32,21)); put(c,k,(36,22),(32,22)); r['captain-radio']=[c,a]
    a=art('captain-raise'); c=a.copy(); put(c,k,(36,21),(33,21),(34,21)); put(c,k,(36,22),(34,22)); r['captain-raise']=[c,a]
    return r
# where the eyes are, and a place with the colour of the lid
LIDS={'concierge':((41,8),[(x,10) for x in (35,36,37,40,41,42,43)]),'buyer-grip':((52,10),[(x,11) for x in (55,56,57,60,61,62,63)]),'dealer':((34,10),[(x,11) for x in (30,31,32,33,36,37,38,39)]),
 'admirer':((36,12),[(x,12) for x in (34,35,39,40,41,42)]),'guard':((35,12),[(36,14)]+[(x,13) for x in (35,36,37,40,41,42,43)]),'captain':((29,14),[(31,14),(32,14),(31,15),(35,14),(36,14),(37,14),(35,15),(38,15)]),'valet':((32,13),[(x,13) for x in (34,35,36,39,40,41)])}
def lids():
    r={}
    for n,(at,spots) in LIDS.items(): a=art(n); put(a,a.copy(),at,*spots); r[n.replace('buyer-grip','buyer')+'-blink']=a
    return r
if __name__=='__main__':
    for n,f in mouths().items(): save(strip(f),n)
    for n,f in lids().items(): save(f,n)
