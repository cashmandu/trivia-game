"""ba.py name first count step out [x y w h zoom cols]: before (g11) over after (g12)"""
import sys,numpy as np
from PIL import Image,ImageDraw
name,a,n,st=sys.argv[1],*map(int,sys.argv[2:5]); out=sys.argv[5]; x,y,w,h,z,c=map(int,sys.argv[6:12]) if len(sys.argv)>6 else (0,0,320,180,1,6)
M=[np.memmap(f'/tmp/b6/film/{name}{v}.raw',np.uint8,'r').reshape(-1,180,320,3) for v in (sys.argv[12].split(',') if len(sys.argv)>12 else ('_11','_12'))]; k=list(range(a,min(a+n*st,min(map(len,M))),st)); r=-(-len(k)//c)
im=Image.new('RGB',(c*(w*z+2),r*2*(h*z+2)+r*4)); d=ImageDraw.Draw(im)
for j,i in enumerate(k):
    for q,m in enumerate(M): p=(j%c*(w*z+2),j//c*(2*(h*z+2)+4)+q*(h*z+2)); im.paste(Image.fromarray(np.array(m[i,y:y+h,x:x+w])).resize((w*z,h*z),0),p); d.text((p[0]+3,p[1]+h*z-12),f'{i}',fill=(255,255,0))
im.save(out); print(im.size,len(M[0]))
