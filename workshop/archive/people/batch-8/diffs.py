"""diffs.py name: frames where before and after differ, as ranges with the box that differs"""
import sys,numpy as np
A,B=[np.memmap(f'/tmp/b6/film/{sys.argv[1]}{v}.raw',np.uint8,'r').reshape(-1,180,320,3) for v in ('_11','_12')]
o=[]; 
for i in range(min(len(A),len(B))):
    d=np.abs(A[i].astype(np.int16)-B[i]).max(2)>12; d[:32,:120]=0
    n=int(d.sum())
    if n>12: y,x=np.nonzero(d); o.append((i,n,x.min(),y.min(),x.max(),y.max()))
r=[]
for t in o:
    if r and t[0]-r[-1][1]<=3: q=r[-1]; q[1]=t[0]; q[2]=max(q[2],t[1]); q[3]=min(q[3],t[2]); q[4]=min(q[4],t[3]); q[5]=max(q[5],t[4]); q[6]=max(q[6],t[5])
    else: r.append([t[0],t[0],*map(int,t[1:])])
print(len(A),len(B)); [print(*q) for q in r]
