import sys,numpy as np
from PIL import Image,ImageDraw
# look.py raw out first last step [x0 y0 x1 y1] zoom cols
raw,out,a,b,st=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]); box=tuple(map(int,sys.argv[6].split(','))) if len(sys.argv)>6 else (0,0,480,270); z=int(sys.argv[7]) if len(sys.argv)>7 else 1; cols=int(sys.argv[8]) if len(sys.argv)>8 else 6
n=480*270*4; m=np.memmap(raw,np.uint8,'r'); T=len(m)//n; F=[]
for i in range(a,min(b,T),st):
    f=Image.fromarray(np.array(m[i*n:(i+1)*n]).reshape(270,480,4)[...,:3]).crop(box); f=f.resize((f.width*z,f.height*z),0); ImageDraw.Draw(f).text((3,3),str(i),fill='yellow'); F.append(f)
w,h=F[0].size; s=Image.new('RGB',(w*cols,h*(-(-len(F)//cols))))
for k,f in enumerate(F): s.paste(f,(k%cols*w,k//cols*h))
s.save(out); print(T,s.size)
