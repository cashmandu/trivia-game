"""Cuts the empty space off a sheet of pictures. Each picture moves in its smaller cell by whole pixels and its place moves
back by as much, so on the feed nothing moves. Pictures that are the same are kept once."""
import numpy as np
from PIL import Image
DENS=150/1.8                    # pixels in a metre
def tight(src,track,strip,out,foot=None,trim=None,upto=None):
    """track: the at, picture and yaw of a take. foot: the row of the floor in a cell. trim: the first picture from which what is
    more than 4 rows under the floor goes (a shadow only falls from something that stands at most 5 cm under the floor)."""
    im=np.array(Image.open(src).convert('RGBA')); rows=strip['rows']; cols=-(-strip['frames']//rows); h,w=im.shape[0]//rows,im.shape[1]//cols; foot=foot or h
    used=sorted(set(track['picture'][:upto])); cell={}; 
    for n in used:
        f=im[n//cols*h:n//cols*h+h,n%cols*w:n%cols*w+w].copy()
        if trim is not None and track['picture'].index(n)>=trim: f[foot+4:]=0
        ys,xs=np.nonzero(f[...,3]); cell[n]=(f,xs.min(),xs.max()+1,ys.min(),max(ys.max()+1,foot))
    W=max(c[2]-c[1] for c in cell.values()); W+=W%2; H=max(c[4]-c[3] for c in cell.values()); made=[]; which={}; seen={}; shift={}
    for n,(f,l,r,t,b) in cell.items():
        x0=int(np.clip(w//2-W//2,r-W,l)); y0=b-H; p=np.zeros((H,W,4),np.uint8); a,c=max(y0,0),max(x0,0); q=f[a:b,c:min(x0+W,w)]; p[a-y0:a-y0+q.shape[0],c-x0:c-x0+q.shape[1]]=q
        assert (p[...,3]>0).sum()==(f[...,3]>0).sum(); key=p.tobytes()
        if key not in seen: seen[key]=len(made); made.append(p)
        which[n]=seen[key]; shift[n]=(x0+W/2-w/2,h-b)
    at=[]; pic=[]
    for v,n,yaw in zip(track['at'],track['picture'],track['yaw']):
        n=n if n in shift else used[-1]; x,y=(s/DENS for s in shift[n]); a=np.radians(yaw); at.append([v[0]+x*np.cos(a),v[1]+y,v[2]-x*np.sin(a)]); pic.append(which[n])
    size=lambda c: (-(-len(made)//c))*c; C=min(range(8,25),key=lambda c:(size(c)-len(made),abs(c*W-len(made)/c*H))); R=-(-len(made)//C); S=np.zeros((R*H,C*W,4),np.uint8)
    for i,p in enumerate(made): S[i//C*H:i//C*H+H,i%C*W:i%C*W+W]=p
    S[S[...,3]==0]=0; paints=np.unique(S.reshape(-1,4),axis=0)
    if len(paints)<=256:        # one byte a pixel in the file, the same colours
        code={tuple(p):i for i,p in enumerate(paints.tolist())}; flat=S.reshape(-1,4).astype(np.uint32); k=flat[:,0]|flat[:,1]<<8|flat[:,2]<<16|flat[:,3]<<24; pk=paints.astype(np.uint32); pk=pk[:,0]|pk[:,1]<<8|pk[:,2]<<16|pk[:,3]<<24; o=np.argsort(pk); idx=o[np.searchsorted(pk[o],k)].astype(np.uint8)
        P=Image.fromarray(idx.reshape(S.shape[:2]),'P'); P.putpalette(paints[:,:3].astype(np.uint8).tobytes()); P.save(out,transparency=bytes(paints[:,3].astype(np.uint8).tolist()))
        assert (np.array(Image.open(out).convert('RGBA'))==S).all()
    else: Image.fromarray(S).save(out)
    print(out,f'{len(track["picture"])} pictures, {len(made)} different, cell {w}x{h} to {W}x{H}, {im.shape[0]*im.shape[1]*4/1e6:.1f} to {S.nbytes/1e6:.1f} MB drawn out, colours {len(paints)}')
    return at,pic,{'frames':len(made),'rows':R,'size':[W/DENS,H/DENS]}
