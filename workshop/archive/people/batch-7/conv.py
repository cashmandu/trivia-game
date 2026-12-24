"""Carter's gloved hands from Cashus's pictures C15 to C18: straightened, without the bare arm, with the wrist where the game wants it.
R and L in a name: the hand on the picture. A left hand, turned over by flip, is a right one."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from cut import parts
W,H,WX,WY=116,144,58,94;SCALE=.4
# sheet, number, wrist, middle of the cuff's edge, flip
FIG={
'R-open':('C15',0,(214,296),(222,403)),'L-open':('C15',2,(838,296),(819,403)),
'R-relaxed':('C16',0,(294,275),(336,352)),'R-spread':('C16',1,(710,275),(752,352)),'R-curl':('C16',2,(1119,275),(1160,352)),
'R-closed':('C16',3,(289,617),(332,692)),'R-closed2':('C16',4,(703,612),(747,686)),'R-letgo':('C16',5,(1117,615),(1160,690)),
'R-reach':('C17',0,(165,273),(125,350)),'L-hook':('C17',1,(470,273),(428,350)),'L-hook2':('C17',2,(778,272),(738,352)),'L-palm':('C17',3,(1090,268),(1052,350)),
'R-palm':('C17',4,(238,615),(287,690)),'R-in':('C17',5,(552,612),(600,690)),'R-in2':('C17',6,(872,612),(920,690)),'R-palm2':('C17',7,(1170,612),(1225,690)),
'R-push':('C18',0,(233,293),(265,372)),'R-flat':('C18',1,(527,300),(557,378)),'L-stretch':('C18',2,(838,295),(822,373)),'L-take':('C18',3,(1113,303),(1072,375)),
'L-half':('C18',4,(190,613),(150,672)),'L-fist':('C18',5,(498,608),(457,670)),'R-pinch':('C18',6,(852,628),(878,693)),'L-cup':('C18',7,(1083,640),(1055,675)),
}
GOLD,EDGE=106,138 # where the bracelet and the edge of the cuff are, in pixels from the top
TURN={} # degrees some are turned further
SIZE={} # some are drawn larger than the others: how much smaller to make them, so that all wrists are equally wide
SH={}
def sheet(k):
    if k not in SH:SH[k]=parts(k)
    return SH[k]
def figure(name,scale=SCALE,over=4,shift=(0,0)):
    k,n,w,c=FIG[name];a,p=sheet(k);y0,x0,y1,x1,_=p[n]
    pad=60;Y0,X0=max(0,y0-pad),max(0,x0-pad);cell=a[Y0:y1+pad,X0:x1+pad].astype(float)
    bg=np.median(a[:20].reshape(-1,3),0);d=np.abs(cell-bg).max(2);m=d>40
    l,_n=ndi.label(m);s=ndi.sum(m,l,range(1,_n+1));keep=np.isin(l,[i+1 for i,v in enumerate(s) if v>400]);m=keep
    # bare skin: anything warm beyond the edge of the cuff
    ax=np.array([w[0]-c[0],w[1]-c[1]],float);ax/=np.hypot(*ax)
    yy,xx=np.mgrid[:cell.shape[0],:cell.shape[1]];along=((xx+X0-c[0])*ax[0]+(yy+Y0-c[1])*ax[1]) # >0 towards the fingers
    dark=cell.max(2)<120;warm=(cell[...,0]-cell[...,2]>18)
    skin=(along<25)&~dark;m&=~skin;m&=~(along<-26)
    l,_n=ndi.label(m);s=ndi.sum(m,l,range(1,_n+1));m=np.isin(l,[i+1 for i,v in enumerate(s) if v>250])
    # rotate so ax points up, wrist at WX,WY
    ang=np.arctan2(ax[0],-ax[1])+np.radians(TURN.get(name,0));f=scale*SIZE.get(name,1)*over
    ca,sa=np.cos(ang),np.sin(ang)
    oy,ox=np.mgrid[:H*over,:W*over];ux=(ox+.5-(WX+shift[0])*over)/f;uy=(oy+.5-(WY+shift[1])*over)/f
    sx=w[0]+ux*ca-uy*sa-X0-.5;sy=w[1]+ux*sa+uy*ca-Y0-.5
    A=ndi.map_coordinates(m.astype(float),[sy,sx],order=1);C=[ndi.map_coordinates(cell[...,i]*m,[sy,sx],order=1) for i in range(3)]
    q=lambda z:z.reshape(H,over,W,over).mean((1,3))
    al=q(A);rgb=np.stack([q(z)/np.maximum(al,1e-6) for z in C],2)
    out=np.zeros((H,W,4),np.uint8);out[...,:3]=np.clip(rgb+.5,0,255);out[...,3]=(al>=.5)*255;out[al<.5]=0
    return out
def placed(name,like=None):
    """The same, with its bracelet, or the edge of its cuff, exactly where those of the other hands are, or moved as another figure is."""
    a=figure(like or name);c=a.astype(int);on=c[...,3]>0;rows=np.arange(H)
    gold=on&(c[...,0]-c[...,2]>45)&(c[...,0]>90)&(np.abs(rows[:,None]-100)<16)
    if gold.sum()>40:
        ys=np.nonzero(gold)[0];down=GOLD-(ys.min()+ys.max())/2
    else:
        mid=on[:,WX-8:WX+8].sum(1)>8;down=EDGE-np.nonzero(mid)[0].max()
    y=int(round(GOLD+2-down));xs=np.nonzero(on[y])[0];side=WX-(xs.min()+xs.max())/2
    return figure(name,shift=(side,down))
def flip(a):return a[:,::-1]
