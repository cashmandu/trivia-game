"""Carter's six faces, side by side on one grid and in one palette, as her portrait."""
from lib import *
import os; os.chdir('/tmp/art2'); from special import flat
rgb=np.asarray(Image.open('/tmp/new26/c1full.png')).astype(np.float32)/255
S=278; X,Y=72,14; tiles=[rgb[r*416+Y:r*416+Y+S,c*416+X:c*416+X+S] for r,c in((0,0),(0,1),(0,2),(1,0),(1,1),(1,2))]
os.makedirs('/tmp/new26/out/faces',exist_ok=True); rows=[]
for crisp in(1.2,1.6,2.2):
    im=flat(np.concatenate(tiles,1),(156,26),30,focus=(.0,.35,.5,.95),crisp=crisp,calm=.2,contrast=1.14,lift=5); im.save(f'/tmp/new26/out/faces/{crisp}.png'); rows.append(im.convert('RGB'))
s=Image.new('RGB',(156,78)); [s.paste(i,(0,j*26)) for j,i in enumerate(rows)]; s.resize((1248,624),0).save('/tmp/new26/z8.png')
