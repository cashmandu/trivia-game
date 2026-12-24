"""Puts the 18 pictures' results into a copy of the game: python wire26.py <copy of the repository>"""
import sys,os,re,json,shutil
sys.path[:0]=['/tmp/art2']; os.chdir('/tmp/art2')
from PIL import Image,ImageOps
from looks import compact
sys.path.insert(0,'/tmp/new26'); import wardrobe
R=sys.argv[1]+'/scenarios/gala/'; ART=R+'art/'; O='/tmp/new26/out/'
im=lambda p:Image.open(O+p+'.png').convert('RGBA'); flip=ImageOps.mirror
def save(i,name): compact(i).save(ART+name+'.png',bits=8)
def strip(*f):
    s=Image.new('RGBA',(sum(i.width for i in f),f[0].height)); x=0
    for i in f: s.paste(i,(x,0)); x+=i.width
    return s
PLAIN={ # file in the converter -> name in the game
 'dealer':dict(stand='',cross='-cross',back='-leave',reach='-reach',loupe='-loupe',explain='-explain',bow='-bow',**{'raise':'-raise'}),
 'auctioneer':dict(stand='',cross='-cross',back='-leave',reach='-reach',swing='-swing',sweep='-sweep',throw='-throw',laugh='-laugh',**{'raise':'-raise'}),
 'buyer':dict(stand='',talk='-talk',side='-stroll',back='-leave',case='-grip',cross='-cross',smug='-smug',tie='-tie',away='-away',swung='-swung',**{'raise':'-raise'}),
 'captain':dict(stand='',cross='-cross',back='-leave',point='-point',grip='-grip',radio='-radio',badge='-badge',sigh='-sigh',**{'raise':'-raise'}),
 'curator':dict(stand='',cross='-cross',back='-leave',grip='-grip',surrender='-surrender',ring='-ring',smile='-smile'),
 'valet':dict(stand='',cross='-cross',back='-leave',breath='-palm',knees='-knees',talk='-calm',**{'look-back':'-look-back'})}
SIZE={}
for who,files in PLAIN.items():
    for f,n in files.items(): save(im(f'{who}/{f}'),who+n)
    SIZE[who]=im(f'{who}/stand').size
for who in('dealer','auctioneer','captain','curator'): save(strip(im(f'{who}/talk'),im(f'{who}/talk-shut')),f'{who}-talk')
save(strip(im('valet/shout'),im('valet/talk-shut')),'valet-talk'); save(strip(im('valet/run-1'),im('valet/run-2')),'valet-run')
save(strip(im('curator/walk'),flip(im('curator/walk'))),'curator-walk'); save(flip(im('buyer/cross')),'buyer-bolt')
for n in os.listdir(O+'bidders'):
    shutil.copy(O+'bidders/'+n,ART+n)
F=im('faces/1.6'); T=[F.crop((i*26,0,i*26+26,26)).convert('RGB') for i in range(6)]
for n,t in(('portrait',T[0]),('blink',T[1]),('worried',T[4]),('shocked',T[5]),('speaking',strip(T[2],T[3],T[2],T[0]).convert('RGB'))): save(t.convert('RGBA'),'carter-'+n)
# the guests
for f in os.listdir(ART):
    if re.match(r'guest-(man|woman)-\d+',f): os.remove(ART+f)
st=open(R+'stage.json').read(); lines=st.split('\n'); used=set(); G=0
HEAD={}
for i,l in enumerate(lines):
    m=re.search(r'"art": "art/guest-(man|woman)-(\d+)\.png"',l)
    if not m: continue
    sex,n=m[1],int(m[2]); used.add((sex,n)); name=f'art/guest-{sex}-{n}'; w,h=Image.open(O+f'wardrobe/guest-{sex}-{n}.png').size
    was=json.loads('['+re.search(r'"size": \[([^\]]*)\]',l)[1]+']'); grow=was[1]/1.80          # people keep being a little taller or shorter
    g=wardrobe.body(sex,n); grow=1+(grow-1)*.5
    l=re.sub(r'"size": \[[^\]]*\]','"size": [%.2f, %.2f]'%(w*1.8/150*grow,h*1.8/150*grow),l)
    v=', '.join(f'"{k}": "{name}-{e}.png"' for k,e in(('quarter','quarter'),('side','side'),('quarterBack','quarter-back'),('back','back')))
    l=re.sub(r'"views": \{[^}]*\}','"views": {'+v+'}',l)
    if g in('G1','G2'):
        q=name+'-quarter'; S=lambda *s:'{"view": "quarter", "steps": ['+', '.join(f'["{q}-{a}.png", {t}]' for a,t in s)+']}'
        T3=[S(('lift',.35),('sip',1.2),('lift',.35)),S(('laugh',1.5)),S(('talk',1.8))]
        l=l.replace('"idle": true','"idle": true, "gestures": ['+', '.join(T3)+']')
    G+=1; lines[i]=l
for sex,n in used:
    for f in os.listdir(O+'wardrobe'):
        m=re.fullmatch(rf'guest-{sex}-{n}((?:-[a-z]+)*)\.png',f)
        if m: shutil.copy(O+'wardrobe/'+f,ART+f'guest-{sex}-{n}'+('-quarter'+m[1] if m[1] in('-lift','-sip','-laugh','-talk') else m[1])+'.png')
B=0
for i,l in enumerate(lines):
    m=re.search(r'"art": "art/(bidder-(\d)(?:-[a-f])?)\.png"',l)
    if not m: continue
    n=m[1]; up=m[2] in'25'
    if up: l=l.replace(f'"art": "art/{n}.png"',f'"art": "art/{n}-turn.png"')
    other=f'art/{n}.png' if up else f'art/{n}-turn.png'
    lines[i]=l.replace('"idle": "seated"',f'"idle": "seated", "gestures": [{{"view": "front", "steps": [["{other}", {2.2 if up else 2.6}]]}}]'); B+=1
st='\n'.join(lines)
talk=lambda w:'"talk": {"art": "art/%s-talk.png", "frames": 2, "framesPerSecond": 5}'%w
def swap(old,new,count=1):
    global st
    assert st.count(old)==count,(old,st.count(old)); st=st.replace(old,new)
for w in('dealer','auctioneer'): swap(f'"talk": "art/{w}-talk.png"',talk(w))
for w in('captain','curator'): swap(f'"talk": "art/{w}-talk.png"',talk(w),2)
swap('"talk": "art/valet-talk.png"','"walk": {"art": "art/valet-run.png", "frames": 2, "framesPerSecond": 6}, '+talk('valet'))
swap('"walk": "art/curator-walk.png"','"walk": {"art": "art/curator-walk.png", "frames": 2, "framesPerSecond": 3}')
swap('"size": [0.84, 1.87], "at": [-64.3','"size": [%.2f, %.2f], "at": [-64.3'%tuple(v*1.8/150 for v in SIZE['auctioneer'])); swap('"label": "Captain", "size": [0.79, 1.86]','"label": "Captain", "size": [0.82, 1.86]',2)
swap('"reach": "art/dealer-reach.png"}','"reach": "art/dealer-reach.png", "grip": "art/dealer-loupe.png", "point": "art/dealer-explain.png", "palm": "art/dealer-bow.png"}, "idle": true')
swap('"reach": "art/auctioneer-reach.png", "point": "art/auctioneer-reach.png"}','"reach": "art/auctioneer-reach.png", "grip": "art/auctioneer-swing.png", "point": "art/auctioneer-throw.png", "palm": "art/auctioneer-sweep.png", "surrender": "art/auctioneer-laugh.png"}, "idle": true')
swap('"art": "art/buyer-grip.png", "looks": {"cross": "art/buyer-cross.png", "leave": "art/buyer-bolt.png"}','"art": "art/buyer-grip.png", "looks": {"cross": "art/buyer-cross.png", "leave": "art/buyer-away.png"}, "idle": true, "gestures": [{"view": "front", "steps": [["art/buyer-smug.png", 2]]}, {"view": "front", "steps": [["art/buyer-tie.png", 1.8]]}]')
swap('"raise": "art/buyer-raise.png"}','"raise": "art/buyer-raise.png", "reach": "art/buyer-swung.png"}',2)
i=st.index('"at": [-34.02, 3.9]'); j=st.index('"grip": "art/captain-grip.png"}',i); k=len('"grip": "art/captain-grip.png"}')
st=st[:j]+'"grip": "art/captain-grip.png", "palm": "art/captain-radio.png", "reach": "art/captain-badge.png"}, "idle": true, "gestures": [{"view": "front", "steps": [["art/captain-sigh.png", 1.6]]}]'+st[j+k:]
swap('"grip": "art/curator-grip.png"}','"grip": "art/curator-grip.png", "palm": "art/curator-ring.png", "reach": "art/curator-smile.png"}, "idle": true')
swap('"palm": "art/valet-palm.png"}','"palm": "art/valet-palm.png", "grip": "art/valet-knees.png", "reach": "art/valet-look-back.png"}')
open(R+'stage.json','w').write(st); json.loads(st); print('guests',G,'looks',len(used),'bidders',B)
