"""What the car without brakes runs into, and what comes out of its steering wheel, too late. Metres."""
import sys; sys.argv=[sys.argv[0],'WORK/escape/part/models/']; sys.path.insert(0,'WORK/escape')
from mlib import *
from math import cos,sin
rust=mat("#8e3b2c",.12,speckle=["#8e3b2c","#96412f","#863527","#7a3b2a"],grain=.09)
edge=mat("#7a3125",.15); deep=mat("#6d2c21",.08,speckle=["#6d2c21","#73301f","#652a20"],grain=.09); bar=mat("#a9a59c",.45,.1); dark=mat("#4d211b")
m=Model('shipping-container','A rust red shipping container, 6 m long, standing across the way. Its long side is pressed into folds.')
W,H,D=6.06,2.59,2.44
m.box('body',deep,-W/2+.05,W/2-.05,.12,H-.06,-D/2+.06,D/2-.06)
for x in(-W/2,W/2-.13):
    for z in(-D/2,D/2-.13): m.box('corner post',edge,x,x+.13,0,H,z,z+.13)
for z in(-D/2,D/2-.09):
    m.box('top rail',edge,-W/2,W/2,H-.1,H,z,z+.09); m.box('bottom rail',edge,-W/2,W/2,.02,.17,z,z+.09)
n=21; step=(W-.4)/n
for i in range(n):
    x=-W/2+.2+i*step; m.box('fold',rust,x,x+step*.52,.17,H-.1,-D/2+.012,-D/2+.07)
m.save()
# the airbag: a big white cushion with a seam round it, one across, and a round patch in the middle
m=Model('airbag','An airbag, full: a white cushion as wide as a steering wheel and more, with seams.')
cloth=mat("#c3c6cc",.03); seam=mat("#7d8088")
A,B=.33,.15 # half its width, half its depth; it faces south, to whoever sits there
def skin(r): return B*math.sqrt(max(0,1-(r/A)**2.6))
rs=[0,.06,.12,.18,.24,.27,.3,.32,A]
wave=lambda a,r:1-.035*(r/A)**3*(1+cos(12*a))/2
def ringat(r,s): return [[r*wave(a,r)*cos(a),r*wave(a,r)*sin(a)*1.02,-s*skin(r)] for a in fr(0,2*pi,30)]
front=[ringat(max(r,.0002),1) for r in rs]; back=[ringat(max(r,.0002),-1) for r in rs]
m.add('front',cloth,skin=front[::-1]); m.add('back',cloth,skin=back)
for side in(1,-1): # the same on both sides
    for r in(.1,.235): m.add('seam',seam,tube=[[x,y,z-side*.004,.006] for x,y,z in ringat(r,side)[:-1]],closed=True,round=4,steps=1)
    for k in range(4):
        a=pi/4+k*pi/2; m.add('seam',seam,tube=[[r*cos(a),r*sin(a),-side*(skin(r)+.004),.006] for r in(.1,.14,.19,.235)],round=4,steps=1)
m.save()
