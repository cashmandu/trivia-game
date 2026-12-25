"""zoom.py sheet.png out.png x y w h scale cols: the same cut-out of every picture on a sheet of 320 x 180 pictures"""
import sys
from PIL import Image
s=Image.open(sys.argv[1]).convert('RGB');x,y,w,h,k,cols=map(int,sys.argv[3:9])
from math import ceil
pw,ph=324,184
# find the pitch: pictures of 320x180 with a gap
nx,ny=round(s.width/pw),round(s.height/ph);gx=(s.width-nx*320)//max(1,nx-1) if nx>1 else 0;gy=(s.height-ny*180)//max(1,ny-1) if ny>1 else 0
cells=[(i*(320+gx),j*(180+gy)) for j in range(ny) for i in range(nx)]
crops=[s.crop((a+x,b+y,a+x+w,b+y+h)) for a,b in cells];crops=[c for c in crops if c.getextrema()!=((255,255),)*3 and max(e[1]-e[0] for e in c.getextrema())>8]
o=Image.new('RGB',(cols*(w*k+4),ceil(len(crops)/cols)*(h*k+4)),(255,0,255))
for i,c in enumerate(crops):o.paste(c.resize((w*k,h*k),0),((i%cols)*(w*k+4),(i//cols)*(h*k+4)))
o.save(sys.argv[2]);print(len(crops),o.size)
