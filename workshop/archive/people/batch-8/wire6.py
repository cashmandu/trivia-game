"""Puts the pictures C21 to C31 and M6 to M9 into a scenario: python wire6.py <repo> <folder with the finished pictures>. Safe to run again."""
import sys,re,json,shutil,glob,os
repo,FIN=sys.argv[1:3]; S=f'{repo}/scenarios/gala/'
GALA='captain-cross captain-run captain-run-left captain-run-away captain-startled valet-cross dealer-cross dealer-glove buyer-cross buyer-cross-left buyer-cross-back buyer-cross-back-left buyer-away guard-walk auctioneer-raise auctioneer-raise-talk admirer-quarter admirer-cuff guest-man-42-quarter-watch guest-man-42-quarter-aside guest-woman-23-quarter-hair guest-woman-23-quarter-aside'.split()
GALA+=[os.path.basename(f)[:-4] for f in glob.glob(FIN+'/buyer-*.png')+glob.glob(FIN+'/captain-*.png') if os.path.basename(f)[:-4] in 'buyer-blink buyer-grip-talk buyer-grip buyer-leave-case buyer-quarter-back buyer-quarter-left buyer-quarter buyer-raise buyer-side buyer-smug buyer-swung buyer-tie captain-badge captain-grip captain-radio-talk captain-radio captain-raise-case'.split()]
STRIP={'captain-cross':(6,2),'valet-cross':(6,2),'dealer-cross':(6,2),'captain-run':(4,2),'buyer-cross':(2,1),'buyer-cross-back':(2,1),'buyer-away':(2,2),'guard-walk':(4,2)}
def gesture(t,view,steps):
    g=t.setdefault('gestures',[]); one={'view':view,'steps':steps}
    if one not in g: g.append(one)
def wire(name,t,room):
    a=t.get('art','')[4:-4]
    for l in t.get('looks',{}).values():
        if isinstance(l,dict) and l['art'][4:-4] in STRIP: l['frames'],l['steps']=STRIP[l['art'][4:-4]]
    if a=='captain' and room=='cloakroom': t['looks']['leave']={'art':'art/captain-run-away.png','frames':2,'steps':2,'stride':1.15}; t['looks']['startled']='art/captain-startled.png'
    if a=='dealer': t['looks']['surrender']='art/dealer-glove.png'; gesture(t,'front',[['art/dealer-glove.png',2]])
    if a=='admirer':
        t['looks']['point']='art/admirer-cuff.png'; gesture(t,'front',[['art/admirer-cuff.png',2]]); out={}
        for k,v in t.items():
            if k in('facing','views'): continue
            out[k]=v
            if k=='color': out['facing']='camera'
            if k=='looks': out['views']={'quarter':'art/admirer-quarter.png'}
        t.clear(); t.update(out)
    if name=='baron': t['views']['quarter']['looks']['reach']='art/guest-man-42-quarter-watch.png'; gesture(t,'quarter',[['art/guest-man-42-quarter-watch.png',1.8]]); gesture(t,'quarter',[['art/guest-man-42-quarter-aside.png',2]])
    if name=='baroness': t['views']['quarter']['looks'].pop('reach',None); t['views']['quarter']['looks']['point']='art/guest-woman-23-quarter-hair.png'; gesture(t,'quarter',[['art/guest-woman-23-quarter-hair.png',1.6]]); gesture(t,'quarter',[['art/guest-woman-23-quarter-aside.png',2]])
def lines(path):
    T=open(path).read().split('\n'); n=0; room=None
    for i,l in enumerate(T):
        r=re.match(r'^    "([^"]+)": \{$',l); room=r[1] if r else room
        m=re.match(r'^(\s*)"([^"]+)": (\{.*\})(,?)$',l)
        if not m or '"art"' not in l: continue
        t=json.loads(m[3]); was=json.dumps(t); 
        if not isinstance(t.get('art'),str): continue
        wire(m[2],t,room)
        if json.dumps(t)!=was: T[i]=m[1]+json.dumps(m[2],ensure_ascii=False)+': '+json.dumps(t,ensure_ascii=False)+m[4]; n+=1
    s='\n'.join(T); json.loads(s); open(path,'w').write(s); print(path,n,'lines')
if __name__=='__main__':
    for n in [] if '--json' in sys.argv else GALA: shutil.copy(f'{FIN}/{n}.png',f'{S}art/{n}.png')
    print(len(GALA),'pictures'); lines(S+'stage.json')
