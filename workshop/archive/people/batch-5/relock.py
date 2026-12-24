"""python relock.py <repo> <original repo> [--write]: locks the poses once more, more carefully. A pixel now comes from the standing
picture only where the two are the same to the eye (Lab distance under 7) or below the hem, and the hem itself always stays the pose's own."""
import sys,json,re,numpy as np
from PIL import Image
sys.path.insert(0,'/tmp/m5')
import lock as K
from skimage.color import rgb2lab
from scipy import ndimage as N
repo,orig=sys.argv[1:3]; A=repo+'/scenarios/gala/art/'; O=orig+'/scenarios/gala/art/'
LOW={'auctioneer':.63,'dealer':.60,'captain':.63,'admirer':.60,'buyer':.62,'valet':.60,'curator':.57,'guard':.63,'concierge':.70}
rd=lambda p:np.array(Image.open(p).convert('RGBA')).astype(np.int16)
def de(a,b):
    oa,ob=a[...,3]>127,b[...,3]>127; d=np.sqrt(((rgb2lab(a[...,:3].clip(0,255)/255.)-rgb2lab(b[...,:3].clip(0,255)/255.))**2).sum(-1)); d[oa!=ob]=99; d[~oa&~ob]=0; return d
def lock(base,pose,low):
    h=base.shape[0]; dx,dy=K.fits(base,pose,False); q=K.move(pose,dx,dy); path=K.seam(base,q,int(h*low),int(h*.97))
    below=np.arange(h)[:,None]>path[None,:]; d=de(base,q); same=d<7
    n=sum(np.roll(np.roll(same,i,0),j,1).astype(int) for i in(-1,0,1) for j in(-1,0,1)); same&=n>=7
    l,c=N.label(same); size=np.bincount(l.ravel()); same&=size[l]>=30 # no crumbs
    return dx,dy,below|same
if __name__=='__main__':
    import glob,os
    done=[os.path.basename(f) for f in glob.glob('/tmp/m5/locked/*.png')]; rows=[]
    for f in sorted(done):
        who=f.split('-')[0].replace('.png','')
        if f.endswith('-talk.png') or who not in LOW or not os.path.exists(O+f): continue
        now=rd(A+f); o=rd(O+f); base=rd(A+('buyer-grip.png' if f in('buyer-smug.png','buyer-tie.png') else who+'.png'))
        if (now==o).all() or now.shape!=base.shape or o.shape!=base.shape: print('left alone',f,now.shape,o.shape); continue
        # was this pose locked on another picture than the plain one?
        dx,dy,keep=lock(base,o,LOW[who]); new=np.where(keep[...,None],base,K.move(o,dx,dy)); q=K.move(o,dx,dy)
        s=lambda a,b:int(((a!=b).any(-1)&((a[...,3]>0)|(b[...,3]>0))).sum())
        print('%-26s shift %2d,%2d  against standing: original %4d, locked %4d, now %4d'%(f[:-4],dx,dy,s(base,o),s(base,now),s(base,new)))
        rows.append((f,base,o,now,new))
        if '--write' in sys.argv:
            Image.fromarray(new.astype(np.uint8)).save(A+f); t=f[:-4]+'-talk.png'
            if os.path.exists(A+t):
                T=rd(A+t); w=now.shape[1]; n=T.shape[1]//w; out=[]
                for k in range(n): x=T[:,k*w:(k+1)*w]; m=(x!=now).any(-1); out.append(np.where(m[...,None],x,new))
                Image.fromarray(np.concatenate(out,1).astype(np.uint8)).save(A+t); print('   and',t,n,[s(x,new) for x in out])
    sc=3; W=[]
    for f,*p in rows:
        im=np.concatenate([x[8:] for x in p],1); im=np.where(im[...,3:]>127,im[...,:3],(70,150,160)).astype(np.uint8); W.append(im)
    h=max(i.shape[0] for i in W); per=2; R=[]
    w=max(i.shape[1] for i in W)
    for k in range(0,len(W),per): R.append(np.concatenate([np.pad(i,((0,h-i.shape[0]),(0,w-i.shape[1]+8),(0,0))) for i in W[k:k+per]]+[np.zeros((h,w+8,3),np.uint8)]*(per-len(W[k:k+per])),1))
    for j in range(0,len(R),3): im=np.concatenate(R[j:j+3]); Image.fromarray(im).resize((im.shape[1]*2,im.shape[0]*2),0).save(f'/tmp/m5/relock{j//3}.png'); print(j//3,im.shape,[r[0][:-4] for r in rows[j*per:(j+3)*per]])
