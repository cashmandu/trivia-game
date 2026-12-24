import sys,numpy as np
from PIL import Image
name,a,n,step=sys.argv[1],*map(int,sys.argv[2:5]); x,y,w,h,z=map(int,sys.argv[5:10]); 
dirs=sys.argv[11].split(',') if len(sys.argv)>11 else ['today','calm']; per=int(sys.argv[12]) if len(sys.argv)>12 else 12
rows=[]
for d in dirs:
    m=np.memmap(f'/tmp/m5/{d}/{name}.raw',np.uint8,'r'); m=m.reshape(-1,270,480,4); print(d,len(m))
    c=[np.array(m[min(len(m)-1,a+i*step),y:y+h,x:x+w,:3]) for i in range(n)]
    for k in range(0,n,per):
        r=c[k:k+per]; r+= [np.zeros_like(r[0])]*(per-len(r)); rows.append(np.concatenate(r,1))
i=Image.fromarray(np.concatenate(rows,0)); i.resize((i.width*z,i.height*z),0).save(sys.argv[10])
