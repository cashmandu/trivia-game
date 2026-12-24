"""The buyer's new pictures with the Lot 13 case in the place of the brass one: python lot13.py <gala art folder with the new pictures> <part 3's src/art-src> <out>
brass.py of part 3 does the work; here it only learns the colours of the new case. Nothing is drawn."""
import sys; ART,CASE,OUT=sys.argv[1:4]
import os,numpy as np; os.makedirs(OUT,exist_ok=True)
sys.argv=['x','/tmp/g12','/tmp/b6',CASE]; sys.path.insert(0,'FILES/new-plot/parts/3-chase/src'); import brass
from PIL import Image
from collections import Counter
def colours(im):
    a=np.array(im.convert('RGBA')); return Counter(map(tuple,a[a[...,3]>0][:,:3].tolist()))
trunk=Counter()
for n in ('brass-case','brass-case-end'): trunk+=colours(Image.open(f'{ART}/{n}.png'))
body=Counter()
for n in ('buyer','buyer-leave','buyer-surrender'): body+=colours(Image.open(f'{ART}/{n}.png'))
T={c for c,n in trunk.items() if n>10 and c not in body}
from skimage.color import rgb2lab
def hue(c): l,a,b=rgb2lab(np.array([[c]])/255.)[0,0]; return l,np.hypot(a,b),np.degrees(np.arctan2(b,a))
def swap(im,side,low=99):
    kind={c:hue(c) for c in colours(im)}; skin=lambda c:brass.SKIN((*c,255)) and kind[c][2]<62
    brass.TAN={c for c,(l,C,h) in kind.items() if 68<h<100 and C>17 and l<72 and c not in body}
    brass.EDGE={c for c,(l,C,h) in kind.items() if C>4.5 and 25<h<105 and l<80 and not (skin(c) and l>38)}
    return brass.swap(im,side,low)
def grow(im,w): o=Image.new('RGBA',(w,im.height)); o.paste(im,((w-im.width)//2,0)); return o
JOBS=[('buyer-cross',2,'front','cross'),('buyer-cross-left',2,'front','cross-left'),('buyer-cross-back',2,'front','cross-back'),('buyer-cross-back-left',2,'front','cross-back-left'),('buyer-away',2,'end','away')]
if __name__=='__main__':
    show=[]
    for n,k,side,new in JOBS:
        im=Image.open(f'{ART}/{n}.png').convert('RGBA'); w=im.width//k; W=w+8; out=Image.new('RGBA',(W*k,im.height)); told=[]
        for i in range(k):
            one=grow(im.crop((i*w,0,i*w+w,im.height)),W); got=swap(one,side); told.append('none' if not got else (got[1],round(got[2][0]),round(got[2][1]),got[3])); out.paste(got[0] if got else one,(i*W,0)); show+=[one,got[0] if got else one]
        out.save(f'{OUT}/buyer-lot-13-{new}.png'); print(n,W,told)
    S=Image.new('RGB',(sum(i.width for i in show[:10])+0,320),(206,206,210)); x=y=0
    for j,i in enumerate(show):
        if j==10: x,y=0,160
        S.paste(i,(x,y),i); x+=i.width
    S.resize((S.width*2,S.height*2),0).save('/tmp/b6/look/l13.png'); print(S.size)
