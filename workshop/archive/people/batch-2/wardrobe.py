"""The guests in all their clothes: guest-man-1 to 45 and guest-woman-1 to 45, five views each, and gestures for the two who have them."""
import sys,os,pickle
import numpy as np
from PIL import Image
os.chdir('/tmp/art2'); sys.path[:0]=['/tmp/art2','FILES/art/converter/gala']
import looks
from looks import shift,compact,SKIN,HAIR,CLOTH
from skimage.color import rgb2lab,lab2rgb
import ast
src=open('FILES/art/converter/gala/more_looks.py').read(); tree=ast.parse(src); got={}
for n in tree.body:
    if isinstance(n,ast.Assign) and n.targets[0].id in('MEN','WOMEN'): got[n.targets[0].id]=ast.literal_eval(n.value)
    if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call) and getattr(n.value.func,'attr','')=='update': exec(ast.unparse(n))
MEN=looks.MEN+got['MEN']; WOMEN=looks.WOMEN+got['WOMEN']; assert len(MEN)==len(WOMEN)==45
BODY={'man':['G1','G3','G1','G5','G7'],'woman':['G2','G4','G2','G6','G8']}
def spread():
    """Which of the eight people each look is worn by, so that those who stand together are different people."""
    import json,random,math
    rooms=json.load(open('/tmp/new26/stage-before.json'))['rooms']; at=[]
    for r in rooms.values():
        for t in r['things'].values():
            a=t.get('art','')
            if 'art/guest-' in a: sex,n=a[10:-4].split('-')[-2:]; at.append((sex,int(n),t['at']))
    got={(s,i):BODY[s][(i-1)%5] for s in BODY for i in range(1,46)}; near=[(a[:2],b[:2],1/max(.5,math.dist(a[2],b[2]))**3) for k,a in enumerate(at) for b in at[:k] if a[0]==b[0] and a[:2]!=b[:2] and math.dist(a[2],b[2])<6]
    cost=lambda: sum(w for a,b,w in near if got[a]==got[b]); now=cost(); start=now; r=random.Random(4)
    for _ in range(9000):
        s=r.choice(['man','woman']); a,b=(s,r.randint(1,45)),(s,r.randint(1,45))
        if got[a]==got[b]: continue
        got[a],got[b]=got[b],got[a]; c=cost()
        if c<=now: now=c
        else: got[a],got[b]=got[b],got[a]
    close=min((w for a,b,w in near if got[a]==got[b]),default=0); far=max((w for a,b,w in near if got[a]==got[b]),default=0)
    print('neighbours alike: %.2f -> %.2f, closest two of one body %.1f m'%(start,now,far**(-1/3) if far else 99)); return got
WHOSE=spread()
def body(sex,i): return WHOSE[sex,i]
END={'front':'','quarter':'-quarter','side':'-side','quarter-back':'-quarter-back','back':'-back','lift':'-lift','sip':'-sip','laugh':'-laugh','talk':'-talk'}
BASE={g:pickle.load(open(f'/tmp/new26/out/{g}.pkl','rb')) for g in('G1','G2','G3','G4','G5','G6','G7','G8')}
def dress(sex,i):
    g=body(sex,i); look=(MEN if sex=='man' else WOMEN)[i-1]
    want=dict(zip(('jacket','trousers','bow','hair','skin') if sex=='man' else ('top','skirt','gloves','hair','skin'),look)); want.pop('bow',None)
    if g=='G8': want.update(shawl=[None,'black','ivory','charcoal','grey'][i%5],gloves=None)
    if g=='G6': want.pop('skin')
    out={}
    for k,(a,which,names) in BASE[g].items():
        if k=='quarter' and 'rest' in BASE[g]: continue        # the gestures' own resting pose, so nothing jumps
        lab=rgb2lab(a[...,:3]/255.); on=a[...,3]>0
        for part,colour in want.items():
            if part not in names or colour is None: continue
            to=(SKIN if part=='skin' else HAIR if part=='hair' else CLOTH).get(colour)
            if to is None:
                if colour in('navy',) and g!='G1' or colour=='red' and g!='G2': to={'navy':(20,2,-15),'red':(45,56,38)}[colour]
                else: continue
            m=on&(which==names.index(part)+1)
            spread=.9 if part=='skin' else 1.25 if to[0]>60 else .8 if to[0]<20 else 1.
            if part!='skin' and part!='hair':
                sd=np.std(lab[m][:,0]) if m.any() else 1; spread=min(spread,(7.5 if to[0]>25 else 5)/max(sd,1)*1.2)
            lab=shift(lab,m,to,spread)
        im=np.zeros_like(a); im[on,3]=255; im[on,:3]=np.round(np.clip(lab2rgb(lab[None])[0],0,1)*255).astype(np.uint8)[on]
        out[END['quarter' if k=='rest' else k]]=Image.fromarray(im)
    return out
if __name__=='__main__':
    os.makedirs('/tmp/new26/out/wardrobe',exist_ok=True); n=0
    for sex in('man','woman'):
        rows=[]
        for i in range(1,46):
            for end,im in dress(sex,i).items():
                compact(im).save(f'/tmp/new26/out/wardrobe/guest-{sex}-{i}{end}.png',bits=8); n+=1
                if end in('','-side'): rows.append(im)
        s=Image.new('RGBA',(62*30,154*3),(120,130,120,255))
        for j,im in enumerate(rows): s.paste(im,(j%30*62+(62-im.width)//2,j//30*154+154-im.height),im)
        s.save(f'/tmp/new26/w-{sex}.png')
    print(n)
