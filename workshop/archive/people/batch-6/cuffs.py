"""Takes the last specks of skin and bracelet out of the hand pictures: the corner under the cuff, the gaps between the
fingers. Each speck gets the colour of the glove around it. python3 cuffs.py <game>/shared/art"""
import glob,sys
import numpy as np;from PIL import Image;from scipy import ndimage as ndi
for f in sorted(glob.glob(sys.argv[1]+'/carter-*-*.png')):
    if 'arm' in f.split('/')[-1]:continue
    a=np.asarray(Image.open(f).convert('RGBA')).copy();c=a.astype(int);on=c[...,3]>0
    m=on&(c[...,0]-c[...,2]>14)
    if 'right' in f:m[95:113]=False                            # the bracelet
    glove=on&~m&(c[...,0]-c[...,2]<8);at=ndi.distance_transform_edt(~glove,return_indices=True)[1]
    if m.any():a[m,:3]=a[at[0][m],at[1][m],:3];Image.fromarray(a).save(f,optimize=True);print(f.split('/')[-1],int(m.sum()))
