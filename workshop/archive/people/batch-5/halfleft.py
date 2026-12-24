# halfleft.py <repo> : someone half turned to the left, for people with a flower or a badge on one side.
# The head comes from the half-turned picture, flipped; the body is the everyday front, so nothing changes sides.
import sys; from PIL import Image; import numpy as np
A=sys.argv[1]+'/scenarios/gala/art/'
L=lambda n:np.array(Image.open(A+n+'.png').convert('RGBA'))
for front,quarter,cut,dx,dy in [('buyer-grip','buyer-quarter',23,4,0),('captain','captain-quarter',25,-1,1)]:
    f=L(front); q=np.roll(np.roll(L(quarter)[:,::-1],dx,1),dy,0); o=f.copy(); o[:cut]=q[:cut]
    if front=='buyer-grip': # his collar stands beside the chin
        o[21:23]=f[21:23]
        for y in (21,22):
            r=q[y,:,:3].astype(int); skin=(q[y,:,3]>0)&(r[:,0]-r[:,2]>50); s=f[y,:,:3].astype(int); old=(f[y,:,3]>0)&(s[:,0]-s[:,2]>50)
            o[y][skin]=q[y][skin]
    Image.fromarray(o).save(A+quarter+'-left.png')
