"""Finds the hands on Cashus's pictures C15 to C18. python3 cut.py lists them."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../sources/batch-3/');F={'C15':'C15-Carter-bare-arms.png','C16':'C16-Carter-door-lever.png','C17':'C17-Carter-car-handles.png','C18':'C18-Carter-push-and-hold.png'}
def parts(k):
    a=np.asarray(Image.open(D+F[k]).convert('RGB')).astype(int)
    bg=np.median(a[:20].reshape(-1,3),0);d=np.abs(a-bg).max(2);m=d>26
    m=ndi.binary_opening(m,iterations=1);l,n=ndi.label(ndi.binary_dilation(m,iterations=3));out=[]
    for i,s in enumerate(ndi.find_objects(l),1):
        mm=(l[s]==i)&m[s]
        if mm.sum()<4000:continue
        out.append((s[0].start,s[1].start,s[0].stop,s[1].stop,int(mm.sum())))
    return a,sorted(out,key=lambda b:(b[0]//360,b[1]))
if __name__=='__main__':
    for k in F:
        a,p=parts(k);print(k,len(p));[print('  ',q) for q in p]
