# look.py raw offset first last step x0,y0,x1,y1 scale cols out : contact sheet with take numbers
import sys,numpy as np
from PIL import Image,ImageDraw
raw,off,a,b,st,crop,sc,cols,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),[int(v) for v in sys.argv[6].split(',')],int(sys.argv[7]),int(sys.argv[8]),sys.argv[9]
f=np.memmap(raw,np.uint8,'r').reshape(-1,180,320,4); T=list(range(a,b+1,st)); w,h=(crop[2]-crop[0])*sc,(crop[3]-crop[1])*sc; R=-(-len(T)//cols); S=Image.new('RGB',(cols*(w+4),R*(h+4))); d=ImageDraw.Draw(S)
for i,t in enumerate(T):
    im=Image.fromarray(np.array(f[t+off][crop[1]:crop[3],crop[0]:crop[2],:3])).resize((w,h),0); x,y=i%cols*(w+4),i//cols*(h+4); S.paste(im,(x,y)); d.text((x+4,y+3),str(t),fill='white')
S.save(out); print(S.size,len(T))
