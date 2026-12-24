"""The rug (T7) and the two paintings (T8, T9), straight down to their size in the game."""
from lib import *
from skimage.color import rgb2lab,lab2rgb
from sklearn.cluster import KMeans
import glob
for num,name,size,colours,calm in (('T7','hallway-rug',(750,250),24,2.0),('T8','cubist-portrait',(125,158),32,1.0),('T9','cubist-still-life',(117,83),32,1.0)):
    im=np.asarray(Image.open(glob.glob(f'in/{num}-*.png')[0]).convert('RGB')).astype(np.float32)/255
    h,w=im.shape[:2]; lab=rgb2lab(im).astype(np.float32); solid=np.ones((h,w),np.float32)
    k=min(w/size[0],h/size[1]); bw,bh=size[0]*k,size[1]*k; box=((w-bw)/2,(h-bh)/2,(w+bw)/2,(h+bh)/2)
    small,_=px.shrink_crisply(lab,solid,box,size,k)
    pix=small.reshape(-1,3); some=pix[np.random.default_rng(1).permutation(len(pix))[:20000]]
    pal=KMeans(colours,n_init=4,random_state=3).fit(some).cluster_centers_
    on=np.ones(small.shape[:2],bool)
    c=px.settle(small,on,pal,np.full(on.shape,calm,np.float32),~on,0,0)
    paint=np.round(np.clip(lab2rgb(pal[None])[0],0,1)*255).astype(np.uint8)
    Image.fromarray(paint[c]).save(f'out/{name}.png'); print(name,box,size)
a,b,c=[Image.open(f'out/{n}.png') for n in('hallway-rug','cubist-portrait','cubist-still-life')]
s=Image.new('RGB',(1500,1000)); s.paste(a.resize((1500,500),0),(0,0)); s.paste(b.resize((375,474),0),(0,510)); s.paste(c.resize((585,415),0),(400,510)); s.save('flat.png')
