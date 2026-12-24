"""Main characters: the old sheet and the new one together, so every picture of a person shares one size and one palette."""
import sys,os
from lib import *
os.chdir('/tmp/art2')
from people import PEOPLE,OPTIONS
DENSITY=150/1.8
NEW={ # person: new sheet, {file: view on the sheet}
 'dealer':('C3',{'talk-shut':'talk-shut','explain':'explain','loupe':'loupe','bow':'bow','cross-new':'cross'}),
 'auctioneer':('C4',{'talk-shut':'talk-shut','swing':'swing','sweep':'sweep','throw':'throw','laugh':'laugh'}),
 'buyer':('C5',{'smug':'smug','tie':'tie','cross-2':'cross','away':'away','swung':'swung'}),
 'captain':('C8',{'talk-shut':'talk-shut','radio':'radio','badge':'badge','sigh':'sigh','cross-new':'cross'}),
 'curator':('C9',{'talk-shut':'talk-shut','walk-2':'walk','ring':'ring','smile':'smile','cross-new':'cross'}),
 'valet':('C10',{'run-1':'run-left','run-2':'run-right','talk-shut':'shut','knees':'knees','look-back':'back-look'}),
}
def crown(a,tall=640):
    ys,xs=np.nonzero(a>.5); top=ys.min(); c=np.median(xs[ys<top+.05*tall]); m=(ys<top+.15*tall)&(np.abs(xs-c)<.09*tall)
    return top,c,xs[m].min(),xs[m].max()+1
def bits(a,least=60):
    p,n=ndi.label(a>.5,np.ones((3,3))); s=np.bincount(p.ravel()); return np.where((s[p]>=least)|(a<=.5),a,0)
def run(folder):
    c=PEOPLE[folder]; views={}; first=None
    for file,(view,head,*extra) in c['views'].items():
        rgb,alpha,origin=px.load(c['sheet'],view,**OPTIONS.get((c['sheet'],view),{})); alpha=bits(alpha)
        fx,fy=px.feet(alpha,origin); hx=(head[0]+head[2])/2*px.UNIT; ys,xs=np.nonzero(alpha>.5); tall=np.ptp(ys)+1
        if first is None: first=tall
        views[file]=dict(rgb=rgb,alpha=alpha,origin=origin,anchor=((fx+hx)/2,fy),head=head,**(extra[0] if extra else {}))
    sheet,wanted=NEW[folder]
    _,a,_=get(sheet,'stand',gaps=False); ys,_x=np.nonzero(a>.5); r=first/(np.ptp(ys)+1); print(folder,'scale %.3f'%r)
    for file,view in wanted.items():
        rgb,a,o=get(sheet,view,gaps=folder=='curator' or file=='sigh',biggest=False); a=bits(a,300)
        if folder=='curator' or file=='sigh':      # backdrop caught between arm and coat
            lab=px.rgb2lab(rgb); y0,y1=np.nonzero(a>.5)[0].min(),np.nonzero(a>.5)[0].max(); t=(np.indices(a.shape)[0]-y0)/(y1-y0)
            a=np.where(ndi.binary_dilation((lab[...,0]>66)&(np.hypot(lab[...,1],lab[...,2])<12)&(t>.27)&(t<.62),iterations=3),0,a)
        size=(round(a.shape[1]*r),round(a.shape[0]*r))
        big=lambda v:np.asarray(Image.fromarray(v.astype(np.float32)).resize(size,Image.LANCZOS))
        rgb=np.clip(np.stack([big(rgb[...,i]) for i in range(3)],-1),0,1); a=np.clip(big(a),0,1)
        fx,fy=px.feet(a,(0,0)); top,cx,l,rr=crown(a,first)
        views[file]=dict(rgb=rgb,alpha=a,origin=(0,0),anchor=((fx+cx)/2 if file not in('cross-2','away','swung','run-1','run-2') else cx,fy),head=(l/px.UNIT,top/px.UNIT,rr/px.UNIT,(top+.15*first)/px.UNIT))
    art=px.make(views,first/(c['metres']*DENSITY),colours=34,skin=.36)
    out=f'/tmp/new26/out/{folder}'; os.makedirs(out,exist_ok=True)
    for k,i in art.items(): i.save(f'{out}/{k}.png')
    w,h=i.size; print(folder,w,h,'%.2f x %.2f'%(w/DENSITY,h/DENSITY)); n=len(art); cols=min(n,1800//(2*w)); s=Image.new('RGBA',(w*cols,h*-(-n//cols)),(120,130,120,255))
    for j,i in enumerate(art.values()): s.paste(i,(j%cols*w,j//cols*h),i)
    s.resize((s.width*2,s.height*2),0).save(f'/tmp/new26/p-{folder}.png')
for f in sys.argv[1:]: run(f)
