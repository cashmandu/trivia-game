import json,re,sys
p=sys.argv[1] if len(sys.argv)>1 else 'WORK/trivia-game/scenarios/gala/stage.json'
M='WORK/trivia-game/scenarios/gala/models/'
lines=open(p).read().split('\n')
def dims(n):
    import subprocess
    return SZ[n]
SZ=json.load(open('/tmp/w/3d/sizes.json'))
room=None;done={}
def fmt(d):
    return json.dumps(d,ensure_ascii=False)
CUBE=['black','silver','red','silver','black','red','black','red','silver','black','silver','black','red','silver']
R=[
(r'falling keys|valet key|key in hand','car-keys',{'fitw':1}),(r'puddle with keys','keys-in-puddle',{'facing':'west'}),(r'signet ring','signet-ring',{'facing':'west'}),
(r'magnet','crane-magnet',{}),(r'magnet chain','crane-chain',{'dy':.86}),
(r'shut gate','port-gate',{'at':[0,42.16]}),(r'broken gate','port-gate-broken',{'at':[0,42.74]}),
(r'crusher front','crusher-end',{'facing':'south'}),(r'crusher west side','crusher-side',{'facing':'east'}),(r'crusher east side','crusher-side',{'facing':'west'}),
(r'cube \d+ car','DROP',{}),(r'cube \d+','cube',{}),(r'(west|east|yard) lamp$','street-lantern',{'room':('port gate','scrapyard')}),(r'crusher lamp','flood-light',{'keep':1}),
# name pattern, model, options
(r'suv$|car ahead|car across|second car across|parked car \d','suv',{}),
(r'suv with its door open','suv-door-open',{'facing':'west','color':'#1b2230'}),
(r'(picasso|van gogh|dali|monet) door$','panelled-door',{'panel':1}),
(r'(picasso|van gogh|dali|monet) door frame','door-casing',{}),
(r'ornate door$','ornate-door',{}),
(r'(west|east) rope \d|rope$','rope-barrier',{}),
(r'rope post \d','brass-post',{}),(r'velvet rope \d','velvet-rope',{'facing':'east','fit':'w'}),
(r'(west|east) (entrance|front) lamp|(left|right) ornate door light|curtain passage light|side passage light|(north|south) wall light \d|side door light','wall-sconce',{'wall':1}),
(r'street lamp( \d+)?$','street-lantern',{}),
(r'dali ceiling light \d|salon (west|east) light|hall ceiling light \d|way in light|(west|east) light|counter light \d|corridor light \d|backstage light','ceiling-panel',{'keep':1}),
(r'.* spot( \d+)?$','track-spot',{'spot':1}),
(r'melting watch plinth|study pedestal|lamp stand','stone-plinth',{'keep':1}),
(r'red curtain|side door curtain','red-curtain',{'panel':1}),(r'black curtain','black-curtain',{'panel':1}),
(r'(left|right) stage curtain','stage-curtain',{'panel':1}),
(r'(left|right) wall panel','oak-panelling',{'panel':1}),
(r'(left|right) roller','canvas-roller',{}),(r'canvas|more canvas','loose-canvas',{'facing':'east'}),
(r'lamp$','desk-lamp',{'facing':'east','up':.4}),
(r'(left|right) press post','iron-screw',{}),(r'press plate','press-plate',{}),
(r'copper bell','copper-bell-with-clapper',{}),(r'inside of the bell','copper-bell',{}),(r'clapper','bell-clapper',{'facing':'east'}),
(r'plate (one|two|three)','dinner-plate',{'facing':'south'}),
(r'row \d .* seats','chair-row',{'force':'west'}),(r'lectern','lectern',{'facing':'east'}),
(r'crate$','crocodile-crate',{}),(r'crate lid','crate-lid',{'panel':1}),
(r'piano|piano from below','grand-piano',{'facing':'south'}),(r'hoist rope','piano-straps',{'keeph':1,'facing':'south'}),(r'last key','piano-key',{'facing':'east'}),
(r'chandelier( from below)?','crystal-chandelier',{}),(r'(chandelier|middle of the|bottom of the) chain','gold-chain',{}),
(r'steps','stage-steps',{}),(r'lower step','DROP',{}),
(r'c4','explosive-block',{'facing':'east'}),
(r'(west|east) skylight pane','skylight-pane',{}),
(r'fur coat \d','fur-coat',{'facing':'north'}),(r'stretched rope','stretched-rope',{}),
(r'guest list','clipboard',{'facing':'south'}),(r'pistol','big-pistol',{'facing':-20}),
(r'crate front half','shipping-crate-front',{}),(r'crate back half','shipping-crate-back',{}),
(r'plank \d','rough-board',{'panel':1,'only':'pier'}),
(r'(north|south) shaft light|backstage floor light','flood-light',{'keep':1}),
(r'pier lamp','dock-lamp',{}),(r'lamp post','dock-lamp-post',{'facing':'south'}),
]
SKIP={'melting watch spot'} if 0 else set()
out=[]
for ln in lines:
    m=re.match(r'^    "([\w ]+)": \{$',ln)
    if m: room=m[1]
    m=re.match(r'^(\s+)"([^"]+)": (\{.*\})(,?)$',ln)
    if not m or '"label"' not in ln: out.append(ln);continue
    d=json.loads(m[3]);n=m[2];hit=None
    if n=='mona lisa':
        d.update(shape='box',size=[.74,1,.04],sides={'front':d.pop('art')});out.append(f'{m[1]}"{n}": {fmt(d)}{m[4]}');continue
    if d.get('shape')=='model': out.append(ln);continue
    for pat,mod,o in R:
        if re.fullmatch(pat,n) and o.get('only',room)==room and not (mod=='rough-board' and room!='pier'): hit=(mod,o);break
    if not hit or (n=='lamp' and 'light' not in d): out.append(ln);continue
    mod,o=hit
    if mod=='cube': mod='crushed-car-'+CUBE[int(n[5:])-1]
    if mod=='DROP': 
        if not m[4]: out[-1]=out[-1].rstrip(',')
        done[n]='dropped';continue
    s=[round(v,3) for v in SZ[mod]]
    at=d['at'];top=(at[1] if len(at)==3 else 0)+d['size'][1]
    if o.get('keep'): s=d['size']
    if mod=='velvet-rope': s=[1.06,s[1],s[2]]
    if o.get('spot'):
        s=[.15,.432,.143];at=[at[0],round(top-.432,3),at[2]];d['light']['up']=-.03
        d['color']=d['light'].get('color',d['color'])
        d['light'].setdefault('color',d['color']);d['color']='#17161b'
    if o.get('wall') and d['size']==[.5,.2,.14]: at=[at[0],2.7,at[2]]
    if mod=='street-lantern' and 0: pass
    if mod=='piano-straps': s=[s[0],1.2,s[2]]
    if 'light' in d and not o.get('spot') and mod!='crystal-chandelier' : d['light'].setdefault('up',{'ceiling-panel':-.02,'wall-sconce':.21,'street-lantern':.1,'dock-lamp':0,'desk-lamp':.3}.get(mod,s[1]/2))
    if mod=='crystal-chandelier' and 'light' in d: d['light']['up']=.9
    if mod in('grand-piano',): at=[at[0],round(top-s[1]-.05,3),at[2]]
    if mod=='gold-chain': s=[s[0],1.02,s[2]]
    if o.get('fitw'): k=d['size'][0]/s[0];s=[round(v*k,3) for v in s]
    if 'dy' in o: at=[at[0],round(at[1]+o['dy'],3),at[2]]
    if 'at' in o: at=o['at']
    new={'label':d['label'],'shape':'panel' if o.get('panel') else 'model','size':s,'at':at}
    f=d.get('facing',o.get('facing'))
    if o.get('facing') is not None and 'facing' not in d: f=o['facing']
    if 'force' in o: f=o['force']
    if f is not None: new['facing']=f
    if mod=='stage-curtain': s[0]=2.5
    if mod=='stage-steps': new['at']=[-62.6,16.25]
    if mod=='piano-straps': new['at']=[at[0],7.75,at[2]];new['size']=[s[0],2.2,s[2]]
    new['color']=d['color'];new['model']=f'models/{mod}.json'
    for k,v in d.items():
        if k not in new and k not in('art','sides','glow','shape','looks'): new[k]=v
    out.append(f'{m[1]}"{n}": {fmt(new)}{m[4]}');done[n]=mod
i=next(k for k,l in enumerate(out) if '"broken gate"' in l)
for s,x in(('west',-4.2),('east',4.2)): out.insert(i+1,f'        "{s} gate lamp": '+fmt({"label":"Gate lamp","shape":"model","size":[.36,.16,.36],"at":[x,3.79,42.4],"color":"#ffdca8","model":"models/street-lantern.json","light":{"reach":9,"strength":1,"up":.08}})+',')
open(p,'w').write('\n'.join(out));print(len(done),'converted')
