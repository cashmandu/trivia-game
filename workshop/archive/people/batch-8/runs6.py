"""Runs and walks that are painted whole: C21, C22, C25 and C28. python runs6.py <gala art folder> <out>
The head is the same in every picture of a strip, unless it is painted turned another way."""
from walk6 import *
def headlock(fs,ref=0,rows=20,which=None,reach=7,most=6.):
    """Every picture gets the pixels of one head, where its own head was."""
    r=fs[ref].astype(int); top=np.nonzero(r[...,3])[0].min(); H=np.s_[top:top+rows]; on=r[H][...,3]>0; out=[f.copy() for f in fs]; said=[]
    for i,f in enumerate(fs):
        if i==ref or (which and i not in which): continue
        g=f.astype(int); best=(1e9,0,0)
        for dy in range(-reach-4,reach+5):
            for dx in range(-reach-6,reach+7):
                s=np.roll(g,(-dy,-dx),(0,1))[H]; e=np.abs(s[...,:3]-r[H][...,:3])[on].mean()+60*(1-(s[...,3]>0)[on].mean())
                if e<best[0]: best=(e,dx,dy)
        e,dx,dy=best; said.append((i,round(float(e),1),dx,dy))
        if e>most*4: continue
        ys,xs=np.nonzero(r[...,3]); xs=xs[ys<top+rows]; lo,hi=xs.min()+dx-3,xs.max()+dx+4; o=out[i]; o[:top+dy+rows,max(0,lo):hi]=0
        yy,xx=np.nonzero(on); o[yy+top+dy,xx+dx]=fs[ref][yy+top,xx]
    print('heads',said); return np.stack(out)
def painted(sheet,which,art,half,height=158,cells=None,anchor=None,pal=None,prep=None):
    who,cell,_=SHEETS[sheet]; pal=pal_of(art,sheet) if pal is None else pal; out=[]
    for j,i in enumerate(which):
        rgb,a,o=pad(get(sheet,i)); c=cells[j] if cells else cell
        if prep: rgb,a=prep(i,rgb.copy(),a.copy(),o)
        ax=head_x(a,c) if anchor is None else anchor[j]-o[0]; ay=np.nonzero(a>.5)[0].max()+1; off,lab=best_offset(rgb,a,ax,ay,half,height,c); out.append(shrink(rgb,a,ax,ay,half,height,c,pal,off,lab))
    return np.stack(out)
def show(rows,name,s=2):
    W=max(r.shape[0]*r.shape[2] for r in rows); S=Image.new('RGB',(W,sum(r.shape[1]+2 for r in rows)),(206,206,210)); y=0
    for r in rows: i=Image.fromarray(np.concatenate(list(r),1)); S.paste(i,(0,y),i); y+=r.shape[1]+2
    S.resize((S.width*s,S.height*s),0).save(f'/tmp/b6/look/{name}.png')
if __name__=='__main__':
    art,dst=sys.argv[1:3]; R={}
    R['C21-run']=painted('C21',[1,2,3,4],art,72)
    R['C22-away']=painted('C22',[1,2],art,52); R['C22-walk']=painted('C22',[3,4],art,52)
    R['C25-run']=painted('C25',[2,1,3],art,62); R['C25-away']=painted('C25',[4,5],art,40)
    c=SHEETS['C28'][1]; R['C28-walk']=painted('C28',[1,2,3,4],art,42,cells=[c*.978,c,c*.978,c])
    for k,v in R.items(): np.save(f'{dst}/{k}.npy',v)
    show(list(R.values()),'runs')
