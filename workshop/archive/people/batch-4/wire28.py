"""Puts the pictures of this batch into the game: python wire28.py <repo>. Safe to run again."""
import sys,re,json,os,shutil
from PIL import Image
sys.path.insert(0,'/tmp/w')
repo=sys.argv[1]; A=repo+'/scenarios/gala/art/'; M='/tmp/w/made/'; made={f[:-4] for f in os.listdir(M)}
STRIDE=dict(admirer=.60,dealer=.55,captain=.64,valet=.86,concierge=.57,buyer=.88,guard=.66,curator=.6,crocodile=1.6,finland=.6,sweden=.7,norway=.7,denmark=.7)
EYES={'concierge':[[35,10,3],[40,10,4]],'buyer-grip':[[55,11,3],[60,11,4]],'dealer':[[30,11,4],[36,11,4]],'admirer':[[34,12,2],[39,12,4]],'guard':[[35,13,3],[40,13,4]],'captain':[[31,14,2],[35,14,3]],'valet':[[34,13,3],[39,13,3]],'auctioneer':[[39,20,2],[45,20,2]]}
GUEST={('man',(50,154)):[[21,10,2],[27,10,2]],('man',(56,152)):[[24,11,3],[30,11,3]],('man',(62,154)):[[28,12,2],[33,12,3]],('woman',(60,151)):[[27,12,2],[33,12,2]],('woman',(50,138)):[[22,13,1],[28,13,1]],('woman',(60,149)):[[27,13,2],[33,13,2]],('woman',(46,147)):[[20,11,1],[27,11,1]]}
GOWN={(60,151),(50,138),(60,149)}
def pics(t):
    out=[t['art']]; 
    for looks in [t.get('looks') or {}]+[v.get('looks') or {} for v in (t.get('views') or {}).values() if isinstance(v,dict)]: out+=[v if isinstance(v,str) else v['art'] for v in looks.values()]
    for v in (t.get('views') or {}).values(): out.append(v if isinstance(v,str) else v['art'])
    for g in t.get('gestures',[]): out+=[s[0] for s in g['steps']]
    return [p[4:-4] for p in out]
from tweens import ALL,name
def strips(looks):
    for k,v in looks.items():
        o=v if isinstance(v,dict) else {'art':v}; n=o['art'][4:-4]
        if k in('walk','cross','leave'):
            if n=='crocodile': o={'art':'art/crocodile-walk.png'}; n='crocodile-walk'
            if n in made: o={'art':'art/%s.png'%n,'frames':12 if 'crocodile' in n else 16,'steps':2}
        elif k=='talk' and n in made: o={'art':o['art'],'frames':24,'framesPerSecond':12}
        elif n+'-talk' in made: o['talk']={'art':'art/%s-talk.png'%n,'frames':24,'framesPerSecond':12}
        if n=='auctioneer-laugh': o['laugh']=True
        looks[k]=o if len(o)>1 else o['art']
def wire(key,t):
    before=json.dumps(t)
    if 'art' not in t or t.get('shape','card')!='card': return t
    a=t['art'][4:-4]; who=a.split('-')[0]
    if a=='delegation-sweden-leaving': t.update(frames=16,stride=.7); return t
    guest=a.startswith('guest-')
    if not (guest or t.get('looks')) or who in('carter','rear'): return t
    strips(t.get('looks') or {})
    if key=='crocodile': t['looks']['walk']=dict(t['looks']['cross'])
    for v in (t.get('views') or {}).values():
        if isinstance(v,dict): strips(v.get('looks') or {})
    if guest:
        size=Image.open(A+a+'.png').size; e=GUEST.get((a.split('-')[1],size))
        if e: t['eyes']=e
        if a.split('-')[1]=='woman' and size in GOWN: t['loose']=True
        for g in t.get('gestures',[]):
            if any('-laugh' in s[0] for s in g['steps']): g['laugh']=True
    else:
        if STRIDE.get(key.split(' ')[0] if key in STRIDE else who): t['stride']=STRIDE.get(key,STRIDE.get(who))
        if a in EYES: t['eyes']=EYES[a]
        if who=='curator': t['loose']=True
        if key=='dealer': t['gestures']=[{'view':'front','steps':[['art/dealer-raise.png',1.4],['art/dealer-loupe.png',.6]]}]
        if key=='curator' and t.get('idle'): t['gestures']=[{'view':'front','steps':[['art/curator-ring.png',2.2]]}]
    P=set(pics(t)); c=[]
    if guest:
        q=a+'-quarter'
        for x,y in(('','-lift'),('-lift','-sip'),('','-laugh'),('','-talk'),('','-speaking')):
            if q+x in P and q+y in P: c.append({'from':'art/%s.png'%(q+x),'to':'art/%s.png'%(q+y),'art':'art/%s-to-%s.png'%(q,'talk' if y=='-speaking' else y[1:])})
    else:
        for x,y in ALL:
            if x in P and y in P: c.append({'from':'art/%s.png'%x,'to':'art/%s.png'%y,'art':'art/%s.png'%name(x,y)})
    if c: t['changes']=c
    return t
if __name__=='__main__':
    if 'crocodile' in made: shutil.copy(M+'crocodile.png',A+'crocodile-walk.png'); made.discard('crocodile'); made.add('crocodile-walk')
    for n in made:
        if n!='crocodile-walk': shutil.copy(M+n+'.png',A+n+'.png')
    p=repo+'/scenarios/gala/stage.json'; L=open(p).read().split('\n'); n=0; used=set()
    for i,l in enumerate(L):
        m=re.match(r'^(\s*)"([^"]+)": (\{.*\})(,?)$',l)
        if not m or '"art"' not in l: continue
        t=json.loads(m[3]); old=json.dumps(t); wire(m[2],t); new=json.dumps(t,ensure_ascii=False)
        if new!=m[3] and json.dumps(t)!=old: L[i]=m[1]+json.dumps(m[2],ensure_ascii=False)+': '+new+m[4]; n+=1
    s='\n'.join(L); json.loads(s); open(p,'w').write(s); print(n,'lines changed'); print('not used:',sorted(x for x in made if 'art/'+x+'.png' not in s))
