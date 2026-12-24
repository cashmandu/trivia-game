"""The six on chairs in their second pose, on the same canvas and in the same colours as the pictures we have, then in every bidder's clothes."""
from lib import *
import os; os.chdir('/tmp/art2'); import looks
from looks import parts,wear,CLOTH,HAIR,SKIN,BIDDERS,compact
from skimage.color import rgb2lab,lab2rgb
OLD='/tmp/g26/scenarios/gala/art/'
def gold(lab): return (lab[...,1]>1)&(lab[...,2]>20)&(lab[...,2]>lab[...,1]*2)&(lab[...,0]>25)
def frame(m):            # the chair: ignore stray gold
    p,n=ndi.label(ndi.binary_dilation(m,iterations=2)); s=np.bincount(p[m]); s[0]=0; ys,xs=np.nonzero(m&(p==s.argmax())); return xs.min(),ys.min(),xs.max()+1,ys.max()+1
out='/tmp/new26/out/bidders'; os.makedirs(out,exist_ok=True); show=[]
for n in range(1,7):
    a,lab,on,p=parts(f'bidders/bidder-{n}'); was=np.asarray(Image.open(OLD+f'bidder-{n}.png').convert('RGBA')); assert was.shape==a.shape,(was.shape,a.shape)
    top={1:36,2:51,3:39,4:38,5:52,6:37}[n]; H,W=on.shape
    g=on&gold(lab); g[:top]=0; box=frame(g)
    rgb,al,o=get('C6',f'bidder-{n}',gaps=False); l2=rgb2lab(rgb); m=(al>.5)&gold(l2); m[:int(al.shape[0]*.3)]=0; b2=frame(m)
    cell=4.92; al=px.open_gaps(al,rgb)
    ys,xs=np.nonzero(al>.5); up=ys.min()+.25*np.ptp(ys); hx=np.median(xs[ys<ys.min()+.1*np.ptp(ys)])
    im=px.make({'x':dict(rgb=rgb,alpha=al,origin=(0,0),anchor=((b2[0]+b2[2])/2,b2[3]),head=((hx-40)/px.UNIT,ys.min()/px.UNIT,(hx+40)/px.UNIT,up/px.UNIT))},cell,colours=48,skin=.35,alone=True)['x']
    new=np.asarray(im); L=rgb2lab(new[...,:3]/255.); no=new[...,3]>0
    best=None; big=np.zeros((H+60,W+120),bool); big[30:30+H,60:60+W]=g; ng=no&gold(L); ng[:int(new.shape[0]*.3)]=0
    for dy in range(-6,7):
        for dx in range(-20,40):
            y0=30+H-new.shape[0]+dy; x0=60+dx+(W-new.shape[1])//2
            if y0<0 or x0<0: continue
            s=(big[y0:y0+new.shape[0],x0:x0+new.shape[1]]&ng[:big.shape[0]-y0,:big.shape[1]-x0]).sum()
            if best is None or s>best[0]: best=(s,y0,x0)
    s,y0,x0=best; can=np.zeros((H+60,W+120,3)); co=np.zeros((H+60,W+120),bool)
    can[y0:y0+new.shape[0],x0:x0+new.shape[1]]=L; co[y0:y0+new.shape[0],x0:x0+new.shape[1]]=no
    lost=co.sum()-co[30:30+H,60:60+W].sum(); L=can[30:30+H,60:60+W]; no=co[30:30+H,60:60+W]
    print(n,'cell %.2f'%cell,'chair overlap %.2f'%(s/max(1,ng.sum())),'cut off',lost,(H,W),new.shape[:2])
    oy,ox=np.nonzero(on); names=list(p); lb=np.zeros(on.shape,int)
    for i,k in enumerate(names,1): lb[p[k]&on]=i
    ny,nx=np.nonzero(no); d=((L[ny,nx][:,None]-lab[oy,ox][None])**2).sum(-1); 
    snap=d.argmin(1); L2=np.zeros_like(L); L2[ny,nx]=lab[oy[snap],ox[snap]]
    far=d/36+((ny[:,None]-oy[None])**2+(nx[:,None]-ox[None])**2)/30.; k=np.argsort(far,1)[:,:5]; votes=lb[oy[k],ox[k]]
    q=np.zeros(on.shape,int); q[ny,nx]=[np.bincount(v,minlength=5).argmax() for v in votes]
    P={k:(q==i) for i,k in enumerate(names,1)}
    for i,(jacket,hair,skin) in enumerate(BIDDERS[n]):
        r=L2.copy(); w=wear(r,P,'jacket',jacket,CLOTH); w=wear(w,P,'hair',hair,HAIR); w=wear(w,P,'skin',skin,SKIN,.9)
        o=np.zeros((H,W,4),np.uint8); o[no,3]=255; o[no,:3]=np.round(np.clip(lab2rgb(w[None])[0],0,1)*255)[no]
        name=f'bidder-{n}'+(f'-{"abcdef"[i-1]}' if i else ''); im=Image.fromarray(o); compact(im).save(f'{out}/{name}-turn.png',bits=8); show+=[Image.open(OLD+name+'.png').convert('RGBA'),im]
s=Image.new('RGBA',(52*18,130*3),(120,130,120,255))
for j,i in enumerate(show): s.paste(i,(j%18*52,j//18*130+130-i.height),i)
s.resize((s.width*2,s.height*2),0).save('/tmp/new26/p-bidders.png'); print(len(show)//2)
