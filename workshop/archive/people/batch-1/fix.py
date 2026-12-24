"""Crops that touch a neighbour: keep only what is inside a hand-placed outline, then paint the rest as backdrop."""
import glob, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from views import V
P='/tmp/zipin/x/plates/'
plate=lambda n: np.asarray(Image.open(sorted(g for g in glob.glob(P+n+'-*') if g.endswith('.png'))[0]).convert('RGB')).copy()
def poly(shape,pts):
    im=Image.new('L',(shape[1]*2,shape[0]*2),0); ImageDraw.Draw(im).polygon([(x*3,y*3) for x,y in pts],fill=255)
    return np.asarray(im.resize((shape[1],shape[0]),Image.BOX))>127
R12=[(158,40),(158,295),(166,305),(173.5,325),(174,346),(179.5,350),(180,420),(170,425),(170,480)]
R23=[(330,40),(330,190),(323.7,192),(323.7,236),(321,300),(318,318),(317,345),(315.5,420),(310,428),(309,436),(302.5,441),(301,452),(301,480)]
R34=[(462,80),(443,200),(443,295),(450,310),(456,345),(462,420),(462,480)]
KEEP={
 ('05','case'):[(496,80),(612,80),(603,226),(606.5,245),(608,259),(608.7,268),(606.5,277),(601.5,282),(598,283.6),(594.5,280.5),(594.3,284),(592.5,291),(592,300),(590,345),(596,385),(612,395),(612,440),(496,440)],
 ('05','cross'):[(748,80),(612,80),(603,226),(606.5,245),(608,259),(608.7,268),(606.5,277),(601.5,282),(598,283.6),(594.5,280.5),(594.3,284),(592.5,291),(592,300),(590,345),(596,385),(612,395),(612,440),(748,440)],
 ('10','bidder-1'):[(18,40)]+R12+[(18,480)],
 ('10','bidder-2'):R12+R23[::-1],
 ('10','bidder-3'):R23+R34[::-1],
}
if __name__=='__main__':
    rows=[]
    for (num,name),pts in KEEP.items():
        im=plate(num); sheet=np.asarray(Image.open(f'sheet/{num}.png').convert('RGBA'))[...,3]/255
        fg=sheet>0.4
        keep=poly(im.shape,pts)
        if (num,name)==('05','cross'):   # the arm in front of it hides one corner of his case: carry the brass on
            hole=poly(im.shape,[(605.6,246),(609.5,247.2),(609.5,288),(600,291.3),(594.3,286),(597,276)])&~keep|(poly(im.shape,[(605.6,246),(609.5,247.2),(609.5,288),(600,291.3),(594.3,286),(597,276)])&poly(im.shape,[(592,240),(609.5,240),(609.5,284),(592,284)]))
            ys,xs=np.nonzero(hole); src=round(610.5*1.5)
            sy=np.clip(np.round(ys+(src-xs)*0.38).astype(int),0,im.shape[0]-1)
            im[ys,xs]=im[sy,src+(xs%3)]; keep|=hole
        off=ndi.binary_dilation(fg&~keep,iterations=6)&~keep
        clean=~ndi.binary_dilation(fg,iterations=7)
        rr,cc=ndi.distance_transform_edt(~clean,return_distances=False,return_indices=True)
        im[off]=im[rr[off],cc[off]]
        # anything solid of the neighbour that the soft mask missed
        l,t,r,b=[round(v*1.5) for v in V[num][name]]
        crop=im[t:b,l:r]; side=max(crop.shape[:2])+24; top=(side-crop.shape[0])//2; left=(side-crop.shape[1])//2
        Image.fromarray(np.pad(crop,((top,side-crop.shape[0]-top),(left,side-crop.shape[1]-left),(0,0)),mode='edge')).save(f'crop/{num}-{name}.png')
        np.save(f'crop/{num}-{name}.npy',np.array([l,t,r,b,left,top,side]))
        rows.append((f'/tmp/art2/crop/{num}-{name}.png',f'/tmp/art2/cut/{num}-{name}.png'))
    # the curtain and the lectern that touch a hand
    im=plate('03'); a=im.astype(int); yy,xx=np.mgrid[:im.shape[0],:im.shape[1]]
    red=(a[...,0]>a[...,1]+12)&(xx>round(842*1.5)); red=ndi.binary_opening(red,iterations=1)
    red=ndi.binary_dilation(red,iterations=2)&(xx>round(842*1.5))&~((a.min(2)>120)&(a[...,0]-a[...,1]<12)); 
    dark=(xx>round(861*1.5))&(a.max(2)<110)&~((yy>round(222*1.5))&(yy<round(236*1.5))&(xx<round(860*1.5)))
    gone=red|dark; ref=im[:, round(835*1.5)-0]
    im[gone]=np.array([205,205,205])
    l,t,r,b=[round(v*1.5) for v in V['03']['reach']]; crop=im[t:b,l:min(r,1344)]
    side=max(crop.shape[:2])+24; top=(side-crop.shape[0])//2; left=(side-crop.shape[1])//2
    Image.fromarray(np.pad(crop,((top,side-crop.shape[0]-top),(left,side-crop.shape[1]-left),(0,0)),mode='edge')).save('crop/03-reach.png')
    np.save('crop/03-reach.npy',np.array([l,t,min(r,1344),b,left,top,side])); rows.append(('/tmp/art2/crop/03-reach.png','/tmp/art2/cut/03-reach.png'))
    im=plate('04')
    board=poly(im.shape,[(828,257),(836.5,251.4),(849,251.4),(853,253.2),(860,254.6),(863,253.6),(864.5,251),(870,251.4),(876,253.8),(880,254.6),(883.5,253.4),(885.5,251.2),(897,251),(897,265),(828,265)])
    coat=board&(np.mgrid[:im.shape[0],:im.shape[1]][1]<round(834.5*1.5))
    im[board]=np.array([233,233,233]); ys,xs=np.nonzero(coat); im[ys,xs]=im[round(250*1.5)-(ys%4),xs]
    l,t,r,b=[round(v*1.5) for v in V['04']['reach']]; crop=im[t:b,l:min(r,1344)]
    side=max(crop.shape[:2])+24; top=(side-crop.shape[0])//2; left=(side-crop.shape[1])//2
    sq=np.pad(crop,((top,side-crop.shape[0]-top),(left,side-crop.shape[1]-left),(0,0)),mode='edge')
    Image.fromarray(sq).save('crop/04-reach.png'); np.save('crop/04-reach.npy',np.array([l,t,min(r,1344),b,left,top,side])); rows.append(('/tmp/art2/crop/04-reach.png','/tmp/art2/cut/04-reach.png'))
    open('q3.txt','w').write('\n'.join('\t'.join(r) for r in rows)); print(len(rows))
