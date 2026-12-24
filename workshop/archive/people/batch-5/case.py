# case.py <repo> : the captain keeps the buyer's case in his left hand, so his right one is free for the badge and the radio.
# The hand with the case is his own, from captain-grip, flipped onto the other arm.
import sys, subprocess, io; from PIL import Image; import numpy as np
R=sys.argv[1]; P='scenarios/gala/art/'; A=R+'/'+P
L=lambda n:np.array(Image.open(A+n+'.png').convert('RGBA'))
S=lambda a,n:Image.fromarray(a).save(A+n+'.png')
stand,radio,talk=L('captain'),L('captain-radio'),L('captain-radio-talk')
grip=np.array(Image.open(sys.argv[2]).convert('RGBA'))
m=grip[:,::-1]; c=m[...,:3].astype(int); warm=(m[...,3]>0)&(c[...,0]-c[...,2]>8)
y,x=np.mgrid[:m.shape[0],:m.shape[1]]; X,Y=x-34,y-76
take=(warm&(Y>=6)&(Y<=39)&(X>=4))|((m[...,3]>0)&(X>=17)&(X<=24)&(Y>=9)&(Y<=15))
take&=~((Y<13)&(X<16))
skin=lambda a:(a[...,3]>0)&(a[...,0].astype(int)-a[...,2]>25)&(a[...,0]>70)
def hold(a,dy=0):
    o=a.copy(); t=np.roll(take,dy,0); s=np.roll(m,dy,0)
    old=skin(a)&(Y>=6)&(Y<=18)&(X>=14)
    o[t]=s[t]
    for j,i in zip(*np.where(old&~t)):
        inside=(a[j,i+1:i+12,3]>0).sum()>0 and i<34+17
        o[j,i]=a[j+6,34+13] if inside else 0
    return o
S(hold(stand),'captain-grip'); S(hold(radio),'captain-radio')
w=stand.shape[1]; S(np.concatenate([hold(talk[:,k*w:k*w+w]) for k in range(talk.shape[1]//w)],1),'captain-radio-talk')
S(hold(L('captain-badge')),'captain-badge'); S(hold(L('captain-raise')),'captain-raise-case')
# The buyer talks with the case still in his hand: the open mouth of buyer-talk in the face that belongs to that body.
g,t=L('buyer-grip'),L('buyer-talk'); w=g.shape[1]; o=g.copy(); o[17,57:61]=t[19,[w+48,w+49,w+51,w+52]]
S(np.concatenate([g,o],1),'buyer-grip-talk')
