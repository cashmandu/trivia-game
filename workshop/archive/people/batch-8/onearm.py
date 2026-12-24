"""Seated guests who hold up a paddle: their pictures without the arm that hangs on that side. python onearm.py <art with seated-*.png> <out>
The rounded shoulder stays, because the raised arm (a model) starts behind it. The side picture shows no hanging arm, so it is used as it is.
`-bidding` is without the left arm; `-bidding-left` is its front the other way round, for whoever holds up the right one."""
import sys,io,os,numpy as np
from PIL import Image
A,O=sys.argv[1:3]; os.makedirs(O,exist_ok=True); rd=lambda p: np.array(Image.open(p).convert('RGBA')).astype(int)
def small(a,p):
    a=a.astype(np.uint8); a[a[...,3]==0]=0; c,inv=np.unique(a.reshape(-1,4),axis=0,return_inverse=True)
    o=Image.fromarray(inv.reshape(a.shape[:2]).astype(np.uint8),'P'); o.putpalette(c[:,:3].tobytes()); b=io.BytesIO(); o.save(b,'PNG',optimize=True,transparency=c[:,3].tobytes()); open(p,'wb').write(b.getvalue()); assert (np.array(Image.open(p).convert('RGBA'))==a).all()
def edge(steps):
    """{from this row: the last column that stays}, counted from the outside of the arm's side"""
    row=np.zeros(200,int); 
    for y,x in sorted(steps.items()): row[y:]=x
    return row
# for the arm on the right of the picture the last column that stays, on the left the first one
MAN={'':(1,{0:99,34:51,36:50,38:49,40:48,42:47,57:45,64:47}),'-quarter':(1,{0:99,38:44,64:45}),
     '-quarter-back':(-1,{0:0,34:11,37:12,40:13,42:14,48:15}),'-back':(-1,{0:0,34:10,37:11,40:12,42:13,43:14,44:15,50:16,54:15})}
WOMAN={'':(1,{0:99,33:46,35:45,37:44,38:43,39:41}),'-quarter':(1,{0:99,33:41,35:40}),
     '-quarter-back':(-1,{0:0,32:16,34:17,35:30}),'-back':(-1,{0:0,33:13,35:14,37:15,38:16,39:30})}
def without(a,way,steps,skin):
    a=a.copy(); H,W=a.shape[:2]; E=edge(steps); on=a[...,3]>0
    bare=on&(a[...,1]>0.52*a[...,0])
    for y in range(20,H):
        row=range(W-1,-1,-1) if way>0 else range(W)
        for x in row:
            if not on[y,x]: continue
            if (x<=E[y]) if way>0 else (x>=E[y]): break
            if skin and not bare[y,x]: break          # from here on it is the gown
            a[y,x]=0
    return a
if __name__=='__main__':
    for who,sides,skin in(('woman-1',WOMAN,1),('woman-15',WOMAN,1),('man-16',MAN,0)):
        for v,(way,steps) in sides.items():
            a=without(rd(f'{A}/seated-{who}{v}.png'),way,steps,skin); small(a,f'{O}/seated-{who}-bidding{v}.png')
            if v=='': small(a[:,::-1],f'{O}/seated-{who}-bidding-left.png')
