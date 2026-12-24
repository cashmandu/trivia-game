import numpy as np
from PIL import Image
import glob
from figs import V
rows=[]
def one(num,name,box):
    im=Image.open(glob.glob(f'in/{num}-*.png')[0]).convert('RGB'); l,t,r,b=box; l,t=max(0,l),max(0,t); r,b=min(im.width,r),min(im.height,b)
    c=np.asarray(im)[t:b,l:r]; side=max(c.shape[:2])+40; T=(side-c.shape[0])//2; L=(side-c.shape[1])//2
    Image.fromarray(np.pad(c,((T,side-c.shape[0]-T),(L,side-c.shape[1]-L),(0,0)),mode='edge')).save(f'crop/{num}-{name}.png')
    np.save(f'crop/{num}-{name}.npy',np.array([l,t,L,T])); rows.append(f'/tmp/new26/crop/{num}-{name}.png\t/tmp/new26/cut/{num}-{name}.png')
one('C2','door',V['C2']['door'])
one('C13','legs',(180,120,660,1200))
for n,v in V.items():
    for k,x in v.items():
        if (n,k)!=('C2','door'): one(n,k,x)
open('l1.txt','w').write('\n'.join(rows[::2])); open('l2.txt','w').write('\n'.join(rows[1::2])); print(len(rows))
