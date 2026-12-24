import numpy as np, glob
from PIL import Image
B={'M1':{'group':(200,20,1130,740)},
'M2':{'quarter':(20,115,236,670),'side':(255,115,425,670),'quarterBack':(440,115,636,670),'run-a':(636,130,975,670),'run':(965,130,1330,670)},
'M3':{'quarter':(60,60,325,730),'side':(410,60,600,730),'quarterBack':(680,60,950,730),'look-back':(965,80,1300,725)},
'M4':{'quarter':(120,60,345,725),'side':(440,60,610,725),'quarterBack':(690,60,915,725),'startled':(975,60,1255,725)},
'M5':{'quarter':(120,55,345,725),'side':(435,55,600,725),'quarterBack':(690,55,910,725),'startled':(955,55,1260,725)}}
rows=[]
for n,v in B.items():
    im=np.asarray(Image.open(glob.glob(f'src/{n}-*.png')[0]).convert('RGB'))
    for k,(l,t,r,b) in v.items():
        c=im[t:b,l:r]; side=max(c.shape[:2])+40; T=(side-c.shape[0])//2; L=(side-c.shape[1])//2
        Image.fromarray(np.pad(c,((T,side-c.shape[0]-T),(L,side-c.shape[1]-L),(0,0)),mode='edge')).save(f'crop/{n}-{k}.png'); np.save(f'crop/{n}-{k}.npy',np.array([l,t,L,T])); rows.append(f'/tmp/m5/crop/{n}-{k}.png\t/tmp/m5/cut/{n}-{k}.png')
for i in range(3): open(f'l{i}.txt','w').write('\n'.join(rows[i::3]))
