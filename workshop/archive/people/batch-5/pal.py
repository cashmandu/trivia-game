"""pal.py <repo> [list of files] : saves pictures with up to 256 colours as palette pictures, pixel for pixel the same, about half the size."""
import sys,os,io,subprocess,numpy as np
from PIL import Image
R=sys.argv[1]; A=R+'/scenarios/gala/art/'
names=subprocess.run(['git','-C',R,'diff','--cached','--name-only','--diff-filter=AM','--','scenarios/gala/art'],capture_output=True,text=True).stdout.split()
was=now=n=0
for p in names:
    if not p.endswith('.png'): continue
    f=os.path.join(R,p); i=Image.open(f)
    if i.mode=='P': continue
    a=np.array(i.convert('RGBA')); a[a[...,3]==0]=0
    c,inv=np.unique(a.reshape(-1,4),axis=0,return_inverse=True)
    if len(c)>256: print('too many colours',p,len(c)); continue
    o=Image.fromarray(inv.reshape(a.shape[:2]).astype(np.uint8),'P'); o.putpalette(c[:,:3].tobytes()); 
    b=io.BytesIO(); o.save(b,'PNG',optimize=True,transparency=c[:,3].tobytes()) if (c[:,3]<255).any() else o.save(b,'PNG',optimize=True)
    back=np.array(Image.open(io.BytesIO(b.getvalue())).convert('RGBA')); assert (back==a).all(),p
    s=os.path.getsize(f)
    if len(b.getvalue())<s:
        open(f+'.tmp','wb').write(b.getvalue()); os.replace(f+'.tmp',f); was+=s; now+=len(b.getvalue()); n+=1
print(n,'pictures',was,'->',now)
