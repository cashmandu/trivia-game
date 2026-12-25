"""Cuts Carter's right hand out of picture 13 (it holds an auction paddle there), straightens it like every other hand of the game, and splits it into what is behind the thing she holds and what is in front of it."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
R='/home/user/trivia-game/'
MORE=24                   # rows above those of the other hands, for what sticks out at the top
W,H=116,144+MORE;S=6
WRIST=(58,106+MORE)            # the middle of the bracelet
SRC=(299,342);ANG=np.radians(31);SC=.53
ca,sa=np.cos(ANG),np.sin(ANG)
def to_sprite(x,y):
    """source pixels -> sprite pixels"""
    x,y=(x-SRC[0])*SC,(y-SRC[1])*SC
    return WRIST[0]+x*ca-y*sa,WRIST[1]+x*sa+y*ca
def z(x,y):
    """pixels of the enlarged cut-out (5 times, from 190,170) -> sprite pixels"""
    return to_sprite(190+x/5,170+y/5)
def grid():
    yy,xx=np.mgrid[:H*S,:W*S];x=(xx+.5)/S-WRIST[0];y=(yy+.5)/S-WRIST[1]
    return SRC[0]+(x*ca+y*sa)/SC,SRC[1]+(-x*sa+y*ca)/SC
def sample(a,sx,sy,order=3):
    return np.stack([ndi.map_coordinates(a[...,i],[sy-.5,sx-.5],order=order,mode='nearest') for i in range(a.shape[2])],2)
def hand():
    a=np.asarray(Image.open(R+'workshop/pictures/13-Carter-hands-with-objects.webp').convert('RGB')).astype(float)
    sx,sy=grid();c=sample(a,sx,sy).clip(0,255)
    return c,sx,sy
if __name__=='__main__':
    c,sx,sy=hand();Image.fromarray(c.astype(np.uint8)).save('straight.png');print(z(235,180),z(250,740),z(75,240),z(190,400),z(215,640))
