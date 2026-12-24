"""Walks from C20, C24, C27 and C29: python walk6.py <gala art folder> <out>
Six pictures a cycle: long step, foot lifted behind, foot swinging past, and the same with the other leg. The long steps and the lifted foot are
painted. The swinging leg is the front leg of a long step, bent at the knee; everything else in that picture is the one before it."""
from conv6 import *
from PIL import ImageDraw
def poly(sh,o,pts):
    m=Image.new('L',(sh[1]*2,sh[0]*2),0); ImageDraw.Draw(m).polygon([((x-o[0])*2,(y-o[1])*2) for x,y in pts],fill=255); return np.asarray(m.resize((sh[1],sh[0]),Image.BOX)).astype(np.float32)/255
def spread_colour(rgb,m):
    """The colours of what is in the mask, carried on past its edge."""
    r,c=ndi.distance_transform_edt(m<.9,return_indices=True)[1]; return rgb[r,c]
def turned(rgb,m,o,centre,degrees,to,sh,so):
    """A piece turned round `centre` (counted forward, so to the right for a leg below its joint) and put with that point at `to`."""
    t=np.radians(degrees); c,s=np.cos(t),np.sin(t); Y,X=np.indices(sh,dtype=np.float32); dx=X+so[0]-to[0]; dy=Y+so[1]-to[1]
    # turning a leg forward by t moves a point below the joint to the right: (0,1) -> (sin t, cos t)
    sx=c*dx-s*dy+centre[0]-o[0]; sy=s*dx+c*dy+centre[1]-o[1]
    f=lambda a: ndi.map_coordinates(a,[sy,sx],order=1,mode='nearest'); a=ndi.map_coordinates(m,[sy,sx],order=1,mode='constant')
    return np.stack([f(rgb[...,i]) for i in range(3)],-1),a
def over(a,b):
    """b on top of a"""
    k=b[1][...,None]; return a[0]*(1-k)+b[0]*k,np.maximum(a[1],b[1])
ang=lambda p,q: np.degrees(np.arctan2(q[0]-p[0],q[1]-p[1]))
def leg(src,L,pose,hip,sh,so,shade=1.):
    """The leg of a long step, bent into another pose: (thigh, shin, foot) in degrees forward of straight down; the foot counts from flat."""
    rgb,a,o=src; H,K,A=L['joints']; m=a*poly(a.shape,o,L['outline']); y,x=np.indices(a.shape); X=x+o[0]; Y=y+o[1]
    along=lambda p,q: ((X-p[0])*(q[0]-p[0])+(Y-p[1])*(q[1]-p[1]))/np.hypot(q[0]-p[0],q[1]-p[1])
    lt,ls=np.hypot(K[0]-H[0],K[1]-H[1]),np.hypot(A[0]-K[0],A[1]-K[1]); R=L.get('knee',26); near=np.hypot(X-K[0],Y-K[1])<R
    shoe=rgb.mean(-1)<L.get('shoe',.2); ca=along(K,A)
    below=ca>ls-4; foot=m*below*((ca>ls+14)|shoe|(X>A[0]+18)); foot=ndi.binary_opening(foot>.5,iterations=2)*m
    thigh=m*(((along(H,K)<lt)&(ca<R))|near); shin=m*((ca>0)|near)*(foot<.5)*(ca<ls+34); 
    th,sn,ft=pose; k=(hip[0]+lt*np.sin(np.radians(th)),hip[1]+lt*np.cos(np.radians(th))); an=(k[0]+ls*np.sin(np.radians(sn)),k[1]+ls*np.cos(np.radians(sn)))
    z=(np.zeros(sh+(3,),np.float32),np.zeros(sh,np.float32)); f0=L['foot']
    z=over(z,turned(spread_colour(rgb,foot),foot,o,A,ft-f0,an,sh,so)); z=over(z,turned(spread_colour(rgb,shin),shin,o,K,sn-ang(K,A),k,sh,so)); z=over(z,turned(spread_colour(rgb,thigh),thigh,o,H,th-ang(H,K),hip,sh,so))
    return z[0]*shade,z[1]
def box_of(rgb,a,ax,ay,half,height,cell,dx=0,dy=0): return (ax-half*cell+dx*cell,ay-height*cell+dy*cell,ax+half*cell+dx*cell,ay+cell+dy*cell)
def lab_of(rgb,a): return rgb2lab(px.clean_edges(rgb,a)).astype(np.float32)
def shrink(rgb,a,ax,ay,half,height,cell,pal,off,lab=None,calm=1.2,contrast=1.12,lift=10):
    lab=lab_of(rgb,a) if lab is None else lab; solid=(a>.5).astype(np.float32); size=(2*half,height+1); b=box_of(rgb,a,ax,ay,half,height,cell,*off)
    small,cov=px.shrink_crisply(lab,solid,b,size,cell,1.); l=50+(small[...,0]-50)*contrast; small[...,0]=np.clip(l+lift*(1-np.clip(l,0,100)/100)**2,0,100)
    on=px.fill_pinholes(px.tidy_outline(cov>=.5,12),small,9); ch=px.settle(small,on,pal,np.full(on.shape,calm,np.float32),np.zeros(on.shape,bool),0,len(pal))
    paint=np.round(np.clip(px.lab2rgb(pal[None])[0],0,1)*255).astype(np.uint8); out=np.zeros(on.shape+(4,),np.uint8); out[on]=np.concatenate([paint[ch[on]],np.full((on.sum(),1),255,np.uint8)],1); return out
def best_offset(rgb,a,ax,ay,half,height,cell,part=.16):
    """Where the grid has to fall so that the face comes out clearest."""
    lab=lab_of(rgb,a); solid=(a>.5).astype(np.float32); ys,_=np.nonzero(a>.5); top=ys.min(); reg=np.zeros(a.shape,bool); reg[top:top+int(part*height*cell)]=True; reg&=ndi.binary_erosion(a>.5,iterations=max(1,round(cell/2))); real=ndi.gaussian_filter(lab[...,0],cell/3)[reg]; ry,rx=np.nonzero(reg); best=None; steps=np.arange(-.5,.5,.25); size=(2*half,height+1)
    for dy in steps:
        for dx in steps:
            b=box_of(rgb,a,ax,ay,half,height,cell,dx,dy); s,_=px.shrink_crisply(lab,solid,b,size,cell,1.)
            r=np.clip(np.round((ry+.5-b[1])/cell-.5).astype(int),0,size[1]-1); c=np.clip(np.round((rx+.5-b[0])/cell-.5).astype(int),0,size[0]-1); q=np.corrcoef(s[...,0][r,c],real)[0,1]
            if best is None or q>best[0]: best=(q,(dx,dy))
    return best[1],lab
def pad(v,n=260):
    rgb,a,o=v; return np.pad(rgb,((n,n),(n,n),(0,0)),mode='edge'),np.pad(a,n),(o[0]-n,o[1]-n)
def head_x(a,cell):
    ys,xs=np.nonzero(a>.5); top=ys.min(); m=(ys<top+22*cell)&(ys>top+3*cell); r=xs[m]; return (np.percentile(r,2)+np.percentile(r,98))/2
W4={
 'C24':dict(hem=[(440,424),(554,424),(560,419),(588,419),(594,424),(600,424)],stance=[(478,424),(556,424),(554,500),(546,560),(536,578),(538,600),(531,625),(536,642),(556,652),(582,662),(582,680),(484,680),(488,560)],keep=[(496,400),(536,400),(536,455),(496,455)],hand=[(496,400),(536,400),(536,455),(496,455)],hip=(528,420),
   far=dict(src=3,joints=((856,420),(893,532),(934,632)),outline=[(858,424),(893,424),(904,470),(914,520),(922,560),(948,615),(1000,612),(1000,680),(904,680),(904,645),(886,590),(868,545),(836,486)],foot=16),
   near=dict(src=1,joints=((208,420),(252,532),(300,636)),outline=[(163,424),(258,424),(275,500),(292,565),(322,618),(374,618),(374,676),(268,676),(272,648),(250,590),(228,540),(203,502),(163,446)],foot=14)),
 'C27':dict(hem=[(480,352),(620,352)],stance=[(485,352),(592,352),(589,400),(580,440),(570,480),(562,530),(556,600),(554,640),(560,662),(585,675),(612,688),(612,712),(500,712),(511,600),(508,520),(497,440)],keep=[(583,360),(612,380),(612,448),(588,448)],hand=[(520,390),(576,390),(576,462),(530,462)],hip=(543,400),
   far=dict(src=3,joints=((862,400),(904,530),(944,648)),outline=[(862,400),(886,400),(908,460),(924,520),(936,585),(966,640),(1022,636),(1022,700),(905,700),(914,664),(890,600),(868,535),(846,484)],foot=14),
   near=dict(src=1,joints=((246,400),(302,530),(348,652)),outline=[(203,390),(292,390),(306,440),(324,520),(338,575),(372,645),(432,642),(432,708),(325,708),(330,668),(302,600),(276,535),(252,492),(205,430)],foot=14)),
 'C29':dict(hem=[(440,410),(620,410)],stance=[(490,410),(566,410),(562,470),(557,530),(551,575),(547,600),(545,640),(552,662),(575,676),(600,686),(600,704),(501,704),(504,560),(494,440)],keep=[(585,380),(612,380),(612,440),(585,440)],hand=[(508,395),(556,395),(556,465),(516,465)],hip=(538,408),
   far=dict(src=3,joints=((868,408),(902,528),(944,650)),outline=[(868,410),(900,410),(912,470),(922,530),(936,588),(958,640),(1022,632),(1022,694),(918,694),(922,664),(900,606),(874,535),(846,474)],foot=17),
   near=dict(src=1,joints=((214,408),(248,530),(292,652)),outline=[(170,410),(252,410),(262,470),(272,520),(281,570),(308,648),(368,645),(368,700),(262,700),(268,666),(250,604),(228,548),(206,500),(170,440)],foot=13)),
}
def swing(sheet,which,pose,shade=1.):
    """The second picture with its lifted leg taken away and a bent one in its place, behind the leg he stands on or in front of it."""
    w=W4[sheet]; rgb,a,o=pad(get(sheet,2)); y,x=np.indices(a.shape); above=(y+o[1])<np.interp(x+o[0],[p[0] for p in w['hem']],[p[1] for p in w['hem']])
    hand=poly(a.shape,o,w['keep']); st=a*np.maximum(np.maximum(above,poly(a.shape,o,w['stance'])),hand); L=w[which]; sr=get(sheet,L['src']); l=leg(sr,L,pose,w['hip'],a.shape,o,shade)
    if which=='far': return (*over(l,(rgb,st)),o)
    skin=ndi.binary_closing((rgb.max(-1)>.36)&(rgb[...,0]>rgb[...,2]+(.06 if sheet!='C29' else -.02)),iterations=4); mine=ndi.binary_opening(poly(a.shape,o,w['hand'])*skin>.5,iterations=2); top=a*np.maximum(above,ndi.binary_dilation(mine,iterations=2)); return (*over(over((rgb,st),l),(rgb,top)),o)
def frames(sheet,art,poses):
    who,cell,_=SHEETS[sheet]; pal=pal_of(art,sheet); seq=[]
    if sheet=='C20': P={i:pad(get(sheet,i)) for i in range(1,5)}; seq=[P[1],P[4],P[2],P[3],P[4],P[2]]
    else:
        P={i:pad(get(sheet,i)) for i in range(1,5)}
        lift,sw=poses; near=swing(sheet,'near',lift); seq=[P[1],P[2],swing(sheet,'far',sw,.86),P[3],near,swing(sheet,'near',sw)]
    return who,cell,pal,seq
def strip(sheet,art,poses=((14,-44,-52),(30,-6,-12)),half=56,height=158):
    who,cell,pal,seq=frames(sheet,art,poses); out=[]; off={}
    ref=seq[1]; o,_=best_offset(ref[0],ref[1],head_x(ref[1],cell),np.nonzero(ref[1]>.5)[0].max()+1,half,height,cell)
    for i,(rgb,a,_) in enumerate(seq):
        same=i in(2,4,5) and sheet!='C20'; src=seq[1][1] if same else a      # built on the second picture: exactly the same grid
        ax,ay=head_x(src,cell),np.nonzero(src>.5)[0].max()+1; out.append(shrink(rgb,a,ax,ay,half,height,cell,pal,o))
    return who,np.stack(out)
if __name__=='__main__':
    art,dst=sys.argv[1:3]; rows=[]
    for s in sys.argv[3:] or ['C24','C27','C29','C20']:
        who,f=strip(s,art); np.save(f'{dst}/{s}-walk.npy',f); rows.append(np.concatenate(list(f),1)); print(s,who,f.shape)
    im=Image.fromarray(np.concatenate(rows,0)); b=Image.new('RGB',im.size,(206,206,210)); b.paste(im,(0,0),im); b.resize((b.width*2,b.height*2),0).save('/tmp/b6/look/walks.png')
