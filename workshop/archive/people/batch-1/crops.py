import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from views import V
P='/tmp/zipin/x/plates/'
os.makedirs('crop',exist_ok=True)
rows=[]
only=sys.argv[1:]
for num,views in V.items():
    if only and num not in only: continue
    f=sorted(g for g in glob.glob(P+num+'-*') if g.endswith('.png'))[0]
    plate=np.asarray(Image.open(f).convert('RGB')).copy()
    alpha=np.asarray(Image.open(f'sheet/{num}.png').convert('RGBA'))[...,3]/255
    fg=alpha>0.4
    lab,n=ndi.label(fg,np.ones((3,3)))
    area=np.bincount(lab.ravel(),minlength=n+1)
    for name,(l,t,r,b) in views.items():
        l,t,r,b=[round(v*1.5) for v in (l,t,r,b)]
        l,t=max(0,l),max(0,t); r,b=min(plate.shape[1],r),min(plate.shape[0],b)
        inside=np.bincount(lab[t:b,l:r].ravel(),minlength=n+1)
        mine=[i for i in range(1,n+1) if inside[i]>0 and inside[i]>=0.6*area[i]]
        other=[i for i in range(1,n+1) if inside[i]>0 and inside[i]<0.6*area[i]]
        crop=plate[t:b,l:r].copy()
        note=[(i,int(inside[i]),int(area[i])) for i in other if inside[i]>40]
        if other:
            mask=ndi.binary_dilation(np.isin(lab[t:b,l:r],other),iterations=5)&~ndi.binary_dilation(np.isin(lab[t:b,l:r],mine),iterations=2)
            clean=~ndi.binary_dilation(fg[t:b,l:r],iterations=6)
            if clean.any():
                rr,cc=ndi.distance_transform_edt(~clean,return_distances=False,return_indices=True)
                crop[mask]=crop[rr[mask],cc[mask]]
        side=max(crop.shape[:2])+24
        top=(side-crop.shape[0])//2; left=(side-crop.shape[1])//2
        # carry the backdrop on past the edge, but never stretch the subject out: use the border's own background
        square=np.pad(crop,((top,side-crop.shape[0]-top),(left,side-crop.shape[1]-left),(0,0)),mode='edge')
        Image.fromarray(square).save(f'crop/{num}-{name}.png')
        np.save(f'crop/{num}-{name}.npy',np.array([l,t,r,b,left,top,side]))
        rows.append((f'/tmp/art2/crop/{num}-{name}.png',f'/tmp/art2/cut/{num}-{name}.png'))
        if note: print(num,name,'parts of other things:',note)
os.makedirs('cut',exist_ok=True)
open('q1.txt','w').write('\n'.join('\t'.join(r) for r in rows[::2])); open('q2.txt','w').write('\n'.join('\t'.join(r) for r in rows[1::2]))
print(len(rows))
