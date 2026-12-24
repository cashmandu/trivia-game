"""The way into and out of the guests' gestures: raising the glass, sipping, laughing, talking."""
from tw import *
import os
from front import save
TS=(.12,.36,.64,.88)
def between(who,kind,a,b):
    A=Pic(kind+(a and '-'+a),pic=load(f'guest-{who}-quarter'+(a and '-'+a))); B=Pic(kind+'-'+b,pic=load(f'guest-{who}-quarter-{b}')); out=[]
    (ca,_),(cb,_)=covered(A),covered(B); C=Pic(kind,pic=load(f'guest-{who}-quarter'))
    for t in TS:
        m=A if t<.5 else B; use={1:m}
        if b=='laugh': use={1:m,0:m}
        out.append(draw(m,mix(A.j,B.j,t),use=use))
    return [A.p,*out,B.p]
PAIRS=[('','lift'),('lift','sip'),('','laugh'),('','talk')]
if __name__=='__main__':
    G=sorted({f.split('-quarter')[0][6:] for f in os.listdir(ART) if f.endswith('-quarter-lift.png')}); rows=[]
    for g in (G if 'all' in sys.argv else ['man-42','woman-1','man-11','woman-23']):
        for a,b in PAIRS:
            if not os.path.exists(ART+f'guest-{g}-quarter-{b}.png'): continue
            f=between(g,'gm' if g.startswith('man') else 'gw',a,b); save(f[1:-1],f'guest-{g}-quarter-to-{b}'); rows.append(f)
    if 'all' not in sys.argv: show([sum(rows[i:i+2],[]) for i in range(0,len(rows),2)],'gt.png',2)
