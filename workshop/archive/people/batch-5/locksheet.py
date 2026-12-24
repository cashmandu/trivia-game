import sys; sys.path.insert(0,'/tmp/m5')
from lock import *
done,shown,A=main(sys.argv[1]); pat=re.compile(sys.argv[2]); S=[s for s in shown if pat.search(s[1])]; per=int(sys.argv[4]) if len(sys.argv)>4 else 6
def rgb(a): 
    o=np.full(a.shape[:2]+(3,),205,np.uint8); m=a[...,3]>127; o[m]=a[m][:,:3].astype(np.uint8); return o
cells=[]
for b,p,base,first,o,*_ in S:
    d=(base!=o).any(2)&((base[...,3]>127)|(o[...,3]>127)); m=rgb(o)//3+150; m[d]=(220,30,60); cells.append(np.concatenate([rgb(base),rgb(first),rgb(o),m],1))
W=max(c.shape[1] for c in cells); H=max(c.shape[0] for c in cells)+6; cells=[np.pad(c,((0,H-c.shape[0]),(0,W+12-c.shape[1]),(0,0)),constant_values=205) for c in cells]
while len(cells)%per: cells.append(cells[0]*0+205)
i=Image.fromarray(np.concatenate([np.concatenate(cells[k:k+per],1) for k in range(0,len(cells),per)],0)); i.save(sys.argv[3]); print(i.size)
