"""The raised arms with a bidding paddle, and who has which. python raised_arm.py <game folder>
Whoever is seen from their left holds up the right arm, and the other way round: the raised one is then always the far one, whose picture lacks it."""
import json,re,sys
G=sys.argv[1]+'/scenarios/gala/'
X,Y,Z=.265,1.26,-.03   # the fist
SKIN={1:'#d4ad97',-1:'#e1ae91'}   # woman-15 holds up the left arm, woman-1 the right one
paddle=[{"name":"handle","tube":[[X,1.2,Z,.026],[X,1.39,Z,.026]],"round":4,"steps":1,"color":"#e6cfa8"},{"name":"edge","ball":[.2,.2,.02],"at":[X,1.47,Z],"round":8,"steps":12,"color":"#7a5a3a"},{"name":"board","ball":[.182,.182,.026],"at":[X,1.47,Z],"round":8,"steps":12,"color":"#b5a78f"}]
def bare(c): return [{"name":"upper arm","tube":[[.175,1.0,0,.08],[.24,.96,-.05,.072],[.28,.95,-.09,.064]],"round":8,"steps":1,"color":c},{"name":"forearm","tube":[[.28,.935,-.09,.06],[.275,1.05,-.07,.066],[X,1.22,Z,.044]],"round":8,"steps":2,"color":c},{"name":"hand","ball":[.07,.095,.075],"at":[X,Y,Z],"round":8,"steps":5,"color":c}]+paddle
def sleeve(c,h): return [{"name":"upper arm","tube":[[.2,.985,0,.12],[.255,.95,-.05,.108],[.29,.94,-.09,.1]],"round":8,"steps":1,"color":c},{"name":"forearm","tube":[[.29,.92,-.09,.092],[.283,1.03,-.07,.1],[.268,1.185,Z,.078]],"round":8,"steps":2,"color":c},{"name":"cuff","tube":[[.268,1.18,Z,.066],[.267,1.205,Z,.064]],"round":8,"steps":1,"color":"#e4dfd8"},{"name":"hand","ball":[.078,.1,.085],"at":[X,Y,Z],"round":8,"steps":5,"color":h}]+paddle
def side(parts,s):
    out=json.loads(json.dumps(parts))
    for q in out:
        for t in q.get('tube',[]): t[0]*=s
        if 'at' in q: q['at'][0]*=s
    return out
def write(n,about,parts):
    L=['{',f'  "about": {json.dumps(about)},','  "size": [0.7, 1.8, 0.4],','  "parts": [']+['    '+json.dumps(p)+(',' if i<len(parts)-1 else '') for i,p in enumerate(parts)]+['  ]','}']
    open(f'{G}models/raised-paddle-{n}.json','w').write('\n'.join(L)+'\n')
for s,sfx,w in((1,'','left'),(-1,'-right','right')):
    write('bare-arm'+sfx,f"The bare {w} arm of someone on a chair, from the shoulder, holding a bidding paddle up. The rest of them is a picture without that arm.",side(bare(SKIN[s]),s))
    write('black-sleeve'+sfx,f"The {w} arm of someone in a black jacket on a chair, from the shoulder, holding a bidding paddle up. The rest of them is a picture without that arm.",side(sleeve('#222223','#c98f69'),s))
RIGHT,LEFT=(1,4,16,46,73),(10,53)
s=open(G+'stage.json').read()
for n in RIGHT+LEFT:
    m=re.search(rf'^ *"bidder {n}": .*$',s,re.M); old=new=m[0]
    new=re.sub(r'"art": "art/(seated-(?:wo)?man-\d+)\.png"',rf'"art": "art/\1-bidding{"-left" if n in RIGHT else ""}.png"',new)
    for v in('quarter','quarter-back','back'): new=re.sub(rf'art/(seated-(?:wo)?man-\d+)-{v}\.png',rf'art/\1-bidding-{v}.png',new)
    s=s.replace(old,new); m=re.search(rf'^ *"bidder {n} paddle": .*$',s,re.M); old=new=m[0]
    if n in RIGHT: new=re.sub(r'(raised-paddle-(?:bare-arm|black-sleeve))\.json',r'\1-right.json',new)
    if '"soft"' not in new: new=re.sub(r'("model": "models/raised[^"]*")',r'\1, "rim": true, "soft": true',new)
    s=s.replace(old,new)
open(G+'stage.json','w').write(s)
