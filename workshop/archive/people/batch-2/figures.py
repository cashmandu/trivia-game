"""The flirty guest (C11, C12) and the guard (C14): cut out, one size and one palette each."""
import sys, os
from lib import *
from figs import V
DENSITY=150/1.8
def opened(n,k):
    rgb,a,o=get(n,k,gaps=False); b=px.open_gaps(a.copy(),rgb)
    ys,xs=np.nonzero(a>.5); top,tall,mid=ys.min(),np.ptp(ys),(xs.min()+xs.max())/2
    p,c=ndi.label((a>.5)&(b<.5))
    for i,s in enumerate(ndi.find_objects(p),1):       # real gaps beside the body; the rest are white cuffs and collars
        h=((s[0].start+s[0].stop)/2-top)/tall; side=abs((s[1].start+s[1].stop)/2-mid)
        if h>.54 or (.35<h<.41 and side>=57 and not (n=='C11' and k.startswith('talk'))): a=np.where(ndi.binary_dilation(p==i,iterations=2),0,a)
    return rgb,a,o
WHO={
 'admirer':(1.84,[('stand','C11','stand'),('talk-1','C11','talk'),('talk-2','C11','talk-shut'),('bow-1','C11','bow-half'),('bow-2','C11','bow'),('curious','C11','curious'),
   ('scoff','C12','scoff'),('walk-1','C12','walk-left'),('walk-2','C12','walk-right'),('cross-1','C12','cross-wide'),('cross-2','C12','cross-pass'),('leave','C12','back')]),
 'guard':(1.85,[('stand','C14','stand'),('talk','C14','talk'),('walk-1','C14','walk-left'),('walk-2','C14','walk-right'),('palm','C14','palm'),('reach','C14','reach')]),
}
def headbox(rgb,a,o):
    """Where the head is: the top 13 % of the figure."""
    ys,xs=np.nonzero(a>.5); top=ys.min(); tall=640
    row=ys<top+.135*tall
    # the widest run in the top band that holds the crown
    crown=xs[ys<top+.03*tall].mean(); near=xs[row&(np.abs(xs-crown)<60)]
    return [tuple(v/px.UNIT for v in (near.min()+o[0],top+o[1],near.max()+1+o[0],top+.135*tall+o[1]))],crown
for who in sys.argv[1:] or WHO:
    metres,rows=WHO[who]; views={}; first=None
    for name,n,k in rows:
        rgb,a,o=opened(n,k); ys,xs=np.nonzero(a>.5)
        fx,fy=px.feet(a,o); head,crown=headbox(rgb,a,o)
        tall=ys.max()+1-ys.min(); first=first or tall
        hip=xs[(ys>ys.min()+.4*tall)&(ys<ys.min()+.55*tall)]
        ax=(fx+crown+o[0])/2
        if name.startswith('cross') or name.startswith('walk') or name in('reach','leave'): ax=crown+o[0]
        print(who,name,'feet',round(fx),'crown',round(crown+o[0]),'tall',tall)
        views[name]=dict(rgb=rgb,alpha=a,origin=o,anchor=(ax,fy),head=head)
    art=px.make(views,first/(metres*DENSITY),colours=28,skin=.4)
    os.makedirs(f'out/{who}',exist_ok=True)
    for k,i in art.items(): i.save(f'out/{who}/{k}.png')
    w,h=next(iter(art.values())).size; print(who,w,h,'metres %.3f x %.3f'%(w/DENSITY,h/DENSITY))
    s=Image.new('RGBA',(w*6,h*((len(art)+5)//6)),(120,130,120,255))
    for j,i in enumerate(art.values()): s.paste(i,(j%6*w,j//6*h),i)
    s.resize((s.width*2,s.height*2),0).save(f'{who}.png')
