import sys; sys.path.insert(0,'/tmp/new26')
import numpy as np
from PIL import Image,ImageDraw
def g(rgb,a,out,box=None,z=2,st=20):
    im=Image.fromarray((np.clip(rgb*255,0,255)*a[...,None]+np.array([120,150,120])*(1-a[...,None])).astype('uint8')); x0,y0,x1,y1=box or (0,0,im.width,im.height); im=im.crop((x0,y0,x1,y1)); im=im.resize((im.width*z,im.height*z),0 if z>4 else 1); d=ImageDraw.Draw(im)
    for x in range(x0-x0%st,x1,st): d.line([((x-x0)*z,0),((x-x0)*z,im.height)],fill=(255,255,0) if x%(5*st)==0 else (170,170,70)); d.text(((x-x0)*z+1,1),str(x),fill=(255,255,255))
    for y in range(y0-y0%st,y1,st): d.line([(0,(y-y0)*z),(im.width,(y-y0)*z)],fill=(255,255,0) if y%(5*st)==0 else (170,170,70)); d.text((1,(y-y0)*z+1),str(y),fill=(255,255,255))
    im.save(out)
