# Draws the gala's floor plan and ceiling heights from the built stage.json, plus the planned rooms.
import json,subprocess,sys
repo,out=sys.argv[1:3]
V='WORK/gala-map/v2/'
P=json.load(open(V+'plan.json')); st=json.load(open(repo+'/scenarios/gala/stage.json'))['rooms']
M,A=st['museum'],st['auction']
R={r['id']:r for r in P['rooms']}
R['street']['note']='Built'
R['salon'].update(name='Salon',r=[-45,19.7,-37,26.7],lab=[-41,25.6])
R['gallery']['note']='16 by 25.6 metres, 6 high'
R['hallway'].pop('note')
for k in('back','cloak','stairs'):
    R[k].pop('note',None); R[k]['name']=R[k]['name'].split(',')[0]; R[k]['plan']=1; R[k]['c']='#56617a'; R[k]['t']='#fff'
R['back']['r']=[-63.2,5.0,-40,6.6]; R['back']['name']='Back corridor'; R['back']['lab']=[-55,6.95]
P['rooms'].insert(0,{"id":"passage","name":"","r":[-43.3,18.5,-41,19.7],"c":"#b98a63","one":1,"lab":[-42,19],"q":[3]})
P['rooms'].append({"id":"sidepass","name":"","r":[-63.3,6.6,-60.7,8],"c":"#b98a63","one":1,"lab":[-62,7],"q":[3]})
R['lobby']['lab']=[-43.2,14.3]
D={d['id']:d for d in P['doors']}
D['entrance'].update(a=[-1.5,0],b=[1.5,0])
for k,y in(('picasso',10.4),('van gogh',16.8),('dali',23.2),('monet',29.6)): D[k].update(a=[-27,y-.67],b=[-27,y+.67])
D['curtain'].update(a=[-43.15,19.7],b=[-41.65,19.7]); D['auction way in'].update(a=[-43.15,18.5],b=[-41.65,18.5])
D['auction exit'].update(a=[-62.75,8],b=[-61.25,8]); D['corridor west'].update(a=[-62.75,6.6],b=[-61.25,6.6])
D['lobby opening'].update(a=[-45,13.7],b=[-45,18.3])
D['corridor east'].update(a=[-40,5.2],b=[-40,6.4])
for k in('corridor west','corridor east','stair foot','side door','hallway west'): D[k]['plan']=1
def ppl(room,test): return [[t['at'][0],t['at'][-1]] for k,t in st[room]['things'].items() if test(k,t)]
g=ppl('museum',lambda k,t:'guest' in k)
P['guests']=[p for p in g if p[0]>-11]; P['galleryGuests']=[p for p in g if p[0]<=-11]
P['bidders']=ppl('auction',lambda k,t:'bidder' in k)
print(len(P['guests']),len(P['galleryGuests']),len(P['bidders']))
T={t['n']:t for t in P['things']}
i=0
for n in [k for k in A['things'] if k.endswith('seats')]:
    t=A['things'][n]; x,y=t['at'][0],t['at'][-1]; w=t['size'][0]; T[f'seats{i}']={"n":f'seats{i}',"r":[x-.25,y-w/2,x+.25,y+w/2],"c":"#8a081c","s":1}; i+=1
P['things']=list(T.values())
def at(room,n): a=st[room]['things'][n]['at']; return [a[0],a[-1]]
W={p['n']:p for p in P['people']}
for n,r in(('concierge','museum'),('dealer','museum'),('auctioneer','auction'),('buyer','auction')): W[n]['at']=at(r,n)
P['marks'].update({"3A":[-66.6,16.25],"3B":[-51.6,16.25],"3C":at('auction','crate')})
T['croc crate']['r']=[-64.6,13.2,-63.4,15.0]
T['lectern']['r']=[-63.85,18.0,-63.35,18.65]
T['dali piece']=None; P['things']=[t for t in P['things'] if t]
P['route']['3']=[[-38.2,23.2],[-39.6,21.7],[-42.4,20.7],[-42.4,16.25],[-49.4,16.25]]
P['route']['4']=[[-49.4,16.25],[-62,16.25],[-62,5.8],[-39,5.8],[-37.6,5],[-30.9,4.9],[-29.8,5.5]]
P['heights']=[h for h in P['heights'] if h.get('item')!='Chandelier']
for h in P['heights']:
    if h.get('item')=='Copper bell': h.update(base=6.4,size=[1.75,2.3])
    if h.get('item')=='Grand piano': h.update(base=6.7,size=[2.09,2.1])
    if h.get('item')=='Marble head': h.update(base=3,size=[1.53,2.4])
    if h['id'] in('back','cloak','stairs','pier'): h['plan']=1
s=open(V+'page2.html').read().replace('/*PLAN*/',json.dumps(P,ensure_ascii=False))
def sub(a,b,n=1):
    global s
    assert s.count(a)>=1,a
    s=s.replace(a,b)
sub("""`stroke="${S}" stroke-width="7"`));""","""r.plan?'stroke="#c9d2e3" stroke-width="3" stroke-dasharray="10 7"':`stroke="${S}" stroke-width="7"`));""")
sub("""`stroke="${d.id=='curtain'?'#c4122f':'#f6efdc'}" stroke-width="9"`""","""`stroke="${d.id=='curtain'?'#c4122f':d.plan?'#c9d2e3':'#f6efdc'}" stroke-width="${d.plan?5:9}" ${d.plan?'stroke-dasharray="4 4"':''}`""")
sub("tx(-29.1,24.8,'Giant watch',15)","tx(-29.05,24.8,'Melting watch',13.5)");sub('Array.from({length:16}','Array.from({length:32}'); sub("tx(-48.4,20.4,'Buyer',15)","tx(-48.4,20.4,'Buyer',15)+box([-63.05,15.45,-62.2,17.05],'#c98f4e')")
sub("""+`<circle cx="${X(-52.2)}" cy="${Y(16.25)}" r="20" fill="#ffe9a8" stroke="#a06d18" stroke-width="3"/>`""","""+`<circle cx="${X(-50)}" cy="${Y(16.25)}" r="30" fill="none" stroke="#ffe9a8" stroke-width="4"/>`+tx(-47.1,14.0,'Chandelier',15)""")
sub("tx(-47.8,10.6,","tx(-47.4,10.6,");sub("tx(-47.8,9.8,'8 rows',15)","tx(-47.4,9.8,'8 rows a side',15)")
sub("tx(-66.4,13.2,'Crocodile',15,'#fff')","tx(-66.6,12.4,'Crocodile',15,'#fff')")
sub("box([-67.6,15.3,-66,17.2],'#0b0b12','rx=\"12\"')+tx(-67.1,17.6,'Piano',15,'#fff')","box([-67.4,15.3,-65.8,17.2],'#0b0b12','rx=\"12\"')+tx(-67.3,17.6,'Piano',15,'#fff')")
sub("g(3,tx(-40.0,19.0,'Red curtain',14,'#fff'))","g(3,tx(-38.7,18.7,'Red curtain',14,'#fff'))")
sub("'Separate places, reached by a cut'","'Separate places, reached by a cut (not built yet)'")
for a in("'Landing',15","'Finland',1.6,-.2","'Denmark',.35,.55","'Sweden',-1.6,-.2","'Norway',1.55,-.35","'Captain',-1.7,-.2"):
    if 'Landing' not in a: sub(a,a+",'#fff'")
# legend for what is still a plan
sub("// start and scale","h+=box([-44.6,-4.6,-42.4,-3.2],'#56617a','stroke=\"#c9d2e3\" stroke-width=\"3\" stroke-dasharray=\"10 7\"')+`<text x=\"${X(-41.8)}\" y=\"${Y(-4.15)}\" font-size=\"17\" fill=\"#fff\">Planned for questions 4 and 5, not built yet</text>`;\n// start and scale")
sub("r.h?'#e3d3b4':'#1b3357')","r.plan?'#56617a':r.h?'#e3d3b4':'#1b3357',r.plan?'stroke=\"#c9d2e3\" stroke-width=\"2\" stroke-dasharray=\"8 6\"':'')")
sub("+(r.item?T(c,F+40,r.item,14,'#ff9a80'):'')","+(r.item?T(c,F+40,r.item,14,'#ff9a80'):r.plan?T(c,F+40,'Not built yet',14,'#c9d2e3'):'')")
open('page.html','w').write(s)
open('shoot.cjs','w').write('''const {chromium}=require('playwright');const fs=require('fs');(async()=>{const out=process.argv[2];const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1958,height:1100},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://WORK/gala-map/draw/page.html');await p.waitForTimeout(800);
const F='Jost, Futura, "Century Gothic", sans-serif';
for(const[id,name,w,h,t]of[['map','map',1958,1010,'The Last Lot, floor plan'],['hts','heights',1440,360,'The Last Lot, ceiling heights']]){
 let s=await p.evaluate(i=>{const e=document.getElementById(i);for(const x of e.querySelectorAll('*'))for(const a of['data-q','data-k','class','role','tabindex','aria-label'])x.removeAttribute(a);return new XMLSerializer().serializeToString(e).replace(/^<svg[^>]*>/,'').replace(/<\\/svg>$/,'')},id);
 s=s.replace(/(\\d+\\.\\d{3,})/g,m=>String(+(+m).toFixed(2))).replace(/></g,'>\\n<');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family='${F}'>\\n<title>${t}</title>\\n<rect width="${w}" height="${h}" fill="#0b1d38"/>\\n${s}\\n</svg>\\n`;
 fs.writeFileSync(`${out}/${name}.svg`,svg);
 const p2=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1.5});
 await p2.setContent('<link href="https://fonts.googleapis.com/css2?family=Jost:wght@400;500;600&display=swap" rel="stylesheet"><style>*{margin:0}svg{display:block}</style>'+svg);await p2.waitForTimeout(700);
 console.log(await p2.evaluate(()=>document.fonts.check('16px Jost')&&[...document.fonts].length));
 await p2.screenshot({path:`${out}/${name}.png`});}
await b.close()})()''')
subprocess.run(['node','shoot.cjs',out],check=True)
