"""Garret's seated pictures with the repairs of calm-people: python seat.py <main art> <repaired art> <out>. A seated picture is the standing one from the waist up; where one of its pixels was repaired there, it is repaired here."""
import sys,glob,os,numpy as np
from PIL import Image
M,R,O=sys.argv[1:4]; os.makedirs(O,exist_ok=True); rd=lambda p: np.array(Image.open(p).convert('RGBA')).astype(int)
rows=[]; odd=[]
for f in sorted(glob.glob(M+'/seated-*.png')):
    n=os.path.basename(f)[:-4]; g=n.replace('seated-','guest-'); s,m,r=rd(f),rd(f'{M}/{g}.png'),rd(f'{R}/{g}.png')
    for a in(s,m,r): a[a[...,3]==0]=0
    if s.shape!=m.shape or r.shape!=m.shape: odd.append((n,s.shape,m.shape,r.shape)); continue
    on=s[...,3]>0; same=(s==m).all(-1); own=on&~same; H=np.nonzero(on)[0].max()
    d=(m!=r).any(-1); box=d&(np.indices(d.shape)[0]<=H)&(same); lost=box&on; gain=box&~on&(r[...,3]>0)
    rows.append((n,int(on.sum()),int(own.sum()),int(lost.sum()),int(gain.sum()),H,np.abs(m-r)[...,:3].sum(-1)[lost].mean() if lost.any() else 0))
print('odd',odd[:5],len(odd))
print(len(rows),'own pixels',sum(r[2]>0 for r in rows),'with repairs',sum(r[3]>0 for r in rows))
for r in sorted(rows,key=lambda r:-r[3]): 
    if r[3]: print('%-34s on %5d own %4d repaired %4d gained %3d waist %d change %.0f'%r)
import io
def small(a,p):
    a=a.astype(np.uint8); c,inv=np.unique(a.reshape(-1,4),axis=0,return_inverse=True); assert len(c)<=256
    o=Image.fromarray(inv.reshape(a.shape[:2]).astype(np.uint8),'P'); o.putpalette(c[:,:3].tobytes()); b=io.BytesIO(); o.save(b,'PNG',optimize=True,transparency=c[:,3].tobytes()); open(p,'wb').write(b.getvalue()); assert (np.array(Image.open(p).convert('RGBA'))==a).all()
cut=[]
for n,*_ in rows:
    s=rd(f'{M}/{n}.png'); r=rd(f"{R}/{n.replace('seated-','guest-')}.png"); m=rd(f"{M}/{n.replace('seated-','guest-')}.png"); on=s[...,3]>0; H=np.nonzero(on)[0].max(); up=np.indices(on.shape)[0]<=H
    cut.append(int(((m[...,3]>0)&up&~on).sum())); o=np.where(on[...,None],r,0); o[o[...,3]==0]=0
    if (o!=s*(s[...,3:]>0)).any(): small(o,f'{O}/{n}.png')
print('cut away above the waist',max(cut),'| written',len(os.listdir(O)))
W=['seated-man-29','seated-man-29-side','seated-man-35','seated-woman-4-quarter-back','seated-woman-16-back','seated-woman-3-quarter-back','seated-man-38-quarter-back','seated-woman-1','seated-man-10-quarter','seated-man-29-back']
S=Image.new('RGB',(len(W)*250,800),(226,224,218))
for i,n in enumerate(W):
    for q,D in enumerate((M,O)):
        a=Image.open(f'{D}/{n}.png').convert('RGBA'); a=a.crop((0,0,a.width,78)); a=a.resize((a.width*4,312),0) if a.width*4<=320 else a; S.paste(a,(i*250-10,q*400+20),a)
S.save('/tmp/s/seat.png')
