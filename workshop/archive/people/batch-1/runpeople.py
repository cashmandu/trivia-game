import sys, os, json, time
from px import load, make, feet, UNIT
from people import PEOPLE, OPTIONS
import numpy as np
DENSITY=150/1.8
def run(folder):
    c=PEOPLE[folder]; views={}; first=None
    for file,(view,head,*extra) in c['views'].items():
        rgb,alpha,origin=load(c['sheet'],view,**OPTIONS.get((c['sheet'],view),{}))
        from scipy import ndimage as ndi
        parts,n=ndi.label(alpha>0.5,np.ones((3,3))); size=ndi.sum(parts>0,parts,range(1,n+1))
        alpha=np.where(np.isin(parts,1+np.flatnonzero(size>=60))|(alpha<=0.5),alpha,0)
        fx,fy=feet(alpha,origin); h0=head[0] if isinstance(head,list) else head; hx=(h0[0]+h0[2])/2*UNIT
        ys,xs=np.nonzero(alpha>0.5)
        tall=ys.max()+1-ys.min()
        if first is None: first=tall
        # heads stay put between standing views; walking ones hang from the middle of the body
        body=xs[(ys>ys.min()+0.35*tall)&(ys<ys.min()+0.5*tall)]
        anchor={'feet':fx}.get('feet')
        print(f"{folder:11}{file:15} feet {fx:7.1f} head {hx:7.1f} tall {tall}")
        if c.get('alone'): fx=hx=(xs.min()+xs.max()+1)/2+origin[0]
        views[file]=dict(rgb=rgb,alpha=alpha,origin=origin,anchor=((fx+hx)/2,fy),head=head,**(extra[0] if extra else {}))
    cell=c['unit']*UNIT/DENSITY if 'unit' in c else first/(c['metres']*DENSITY)
    t=time.time(); art=make(views,cell,colours=c.get('colours',28),skin=c.get('skin',0.4),alone=c.get('alone',False))
    os.makedirs(f'out/{folder}',exist_ok=True)
    for file,im in art.items(): im.save(f'out/{folder}/{file}.png')
    for file,im in (art.items() if c.get('alone') else list(art.items())[:1]): print(f'   {folder}/{file}: {im.width} x {im.height}, size [{im.width/DENSITY:.2f}, {im.height/DENSITY:.2f}], cell {cell:.2f}, {time.time()-t:.0f} s')
for f in sys.argv[1:]: run(f)
