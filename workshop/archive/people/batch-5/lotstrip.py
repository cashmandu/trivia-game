"""lotstrip.py name first count step cols out [x y w h zoom]"""
import sys,numpy as np
from PIL import Image,ImageDraw
name,a,n,st,c=sys.argv[1],*map(int,sys.argv[2:6]); out=sys.argv[6]; x,y,w,h,z=map(int,sys.argv[7:12]) if len(sys.argv)>7 else (0,0,320,180,1)
m=np.memmap(f'/tmp/m5/lot/{name}.raw',np.uint8,'r').reshape(-1,180,320,3); sc=open(f'/tmp/m5/lot/{name}.raw.scenes').read().split('\n')
k=[i for i in range(a,min(a+n*st,len(m)),st)]; r=-(-len(k)//c)
im=Image.new('RGB',(c*(w*z+2),r*(h*z+2)))
d=ImageDraw.Draw(im)
for j,i in enumerate(k):
    p=(j%c*(w*z+2),j//c*(h*z+2)); im.paste(Image.fromarray(np.array(m[i,y:y+h,x:x+w])).resize((w*z,h*z),0),p); d.text((p[0]+3,p[1]+h*z-12),f'{i} {sc[i]}',fill=(255,255,0))
im.save(out); print(im.size)
