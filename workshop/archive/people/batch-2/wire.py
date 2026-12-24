import re,sys
from PIL import Image
G='/tmp/g26/scenarios/gala/'; O='/tmp/new26/out/'; A=G+'art/'
D=150/1.8
def strip(who,names,to):
    a=[Image.open(f'{O}{who}/{n}.png') for n in names]; w,h=a[0].size
    s=Image.new('RGBA',(w*len(a),h))
    for i,x in enumerate(a): s.paste(x,(i*w,0))
    s.save(A+to+'.png'); return w,h
w,h=strip('admirer',['stand'],'admirer')
for n,t in ((['talk-1','talk-2'],'talk'),(['walk-1','walk-2'],'walk'),(['cross-1','cross-2'],'cross'),(['leave'],'leave'),(['bow-1'],'bow-half'),(['bow-2'],'bow'),(['curious'],'curious'),(['scoff'],'scoff')): strip('admirer',n,'admirer-'+t)
gw,gh=strip('guard',['stand'],'guard')
for n,t in ((['talk','stand'],'talk'),(['walk-1','walk-2'],'walk'),(['palm'],'palm'),(['reach'],'reach')): strip('guard',n,'guard-'+t)
def hand(n,to,left=0,right=0):
    i=Image.open(f'{O}hands/{n}.png'); s=Image.new('RGBA',(i.width+left+right,i.height)); s.paste(i,(left,0)); s.save(A+to+'.png'); return s.size
sizes={t:hand(n,'carter-hands-'+t,l,r) for n,t,l,r in (('reach','taking',90,0),('palms','catching',0,0),('shield','shielding',0,0),('glove','glove',0,0))}
Image.open(O+'hands/legs.png').save(A+'carter-legs.png')
for n in('hallway-rug','cubist-portrait','cubist-still-life'): Image.open(f'{O}{n}.png').save(A+n+'.png')
s=open(G+'stage.json').read()
def sub(old,new,count=1):
    global s
    assert s.count(old)==count,(old,s.count(old)); s=s.replace(old,new)
m=lambda px:('%.2f'%(px/D))
f=lambda art,n=0,fps=0: '"art/%s.png"'%art if not n else '{"art": "art/%s.png", "frames": %d, "framesPerSecond": %d}'%(art,n,fps)
sub('"admirer": {"label": "Guest", "size": [0.63, 1.84], "at": [0.5, 5.65], "color": "#3f293e", "hidden": true, "art": "art/guest-man-20.png", "idle": true}',
 '"admirer": {"label": "Guest", "size": [%s, %s], "at": [3.6, 7.2], "color": "#3f293e", "art": "art/admirer.png", "looks": {"talk": %s, "walk": %s, "cross": %s, "leave": %s, "grip": %s, "reach": %s, "raise": %s, "palm": %s}, "idle": true}'%(m(w),m(h),f('admirer-talk',2,5),f('admirer-walk',2,4),f('admirer-cross',2,6),f('admirer-leave'),f('admirer-bow-half'),f('admirer-bow'),f('admirer-curious'),f('admirer-scoff')))
sub('"guard": {"label": "Guard", "size": [0.7, 1.85], "at": [-42.4, 5.95], "color": "#2f4a38", "idle": true}',
 '"guard": {"label": "Guard", "size": [%s, %s], "at": [-42.4, 5.95], "color": "#2f4a38", "art": "art/guard.png", "looks": {"talk": %s, "walk": %s, "palm": %s, "reach": %s}, "idle": true}'%(m(gw),m(gh),f('guard-talk',2,5),f('guard-walk',2,5),f('guard-palm'),f('guard-reach')))
sub('"severed legs": {"label": "Carter\'s legs", "shape": "card", "size": [0.5, 1.05], "at": [-30.2, 16.8], "color": "#26242e", "hidden": true}',
 '"severed legs": {"label": "Carter\'s legs", "shape": "card", "size": [0.43, 1.05], "at": [-30.2, 16.8], "color": "#26242e", "hidden": true, "art": "art/carter-legs.png"}')
sub('"color": "#d9822b", "facing": "north"}','"color": "#d9822b", "facing": "north", "sides": {"front": "art/cubist-portrait.png"}}')
sub('"color": "#4f8f9a", "facing": "south"}','"color": "#4f8f9a", "facing": "south", "sides": {"front": "art/cubist-still-life.png"}}')
def add(after,label,name,art):
    """a held picture, right under a line that is there already"""
    global s
    i=s.index(after); j=s.index('\n',i); lead=re.search(r'\n( *)[^\n]*$',s[:i+1]).group(1)
    line=s[i:j]; comma=line.endswith(',')
    k=[v for t,v in sizes.items() if 'carter-hands-'+t==art][0]
    s=s[:j]+('' if comma else ',')+f'\n{lead}"{name}": {{"label": "{label}", "size": [{k[0]*.0017:.2f}, {k[1]*.0017:.2f}], "at": [0, 0], "color": "#0b2848", "hidden": true, "art": "art/{art}.png"}}'+(',' if comma else '')+s[j:]
add('"carter hands": {',"Carter's hands",'hands on her glove','carter-hands-glove')
add('"paddle": {',"Carter's hands",'catching hands','carter-hands-catching')
add('"catching hands": {',"Carter's hands",'shielding hands','carter-hands-shielding')
add('"banana in hand": {',"Carter's hand",'taking hand','carter-hands-taking')
open(G+'stage.json','w').write(s)
s=open(G+'scenario.json').read()
sub('''        { "pause": 1 },
        { "move": "appear", "thing": "admirer", "note": "he walks up while she looks away, until there are pictures of him walking" }
''','''        { "pause": 1 }
''')
sub('''        { "move": "look", "at": [0.5, 1.5, 5.65] },
        { "pause": 0.3 },
        { "move": "pose", "thing": "admirer", "pose": "reach" },
        { "speaker": "admirer", "line": "Madam,''','''        { "together": [
          { "move": "slide", "thing": "admirer", "to": [0.5, 5.65] },
          { "inOrder": [{ "pause": 0.2 }, { "move": "look", "at": [0.5, 1.5, 5.65] }] }
        ] },
        { "pause": 0.2 },
        { "move": "pose", "thing": "admirer", "pose": "grip", "note": "half way into his bow, and half way out of it below" },
        { "move": "pose", "thing": "admirer", "pose": "reach" },
        { "pause": 0.7 },
        { "move": "pose", "thing": "admirer", "pose": "grip" },
        { "move": "pose", "thing": "admirer", "pose": "stand" },
        { "speaker": "admirer", "line": "Madam,''')
sub('''ravishing tonight." },
        { "move": "pose", "thing": "admirer", "pose": "stand" },
''','''ravishing tonight." },
''')
sub('''I despise peasants." },
''','''I despise peasants." },
          { "inOrder": [{ "pause": 1.8 }, { "move": "slide", "thing": "admirer", "to": [4.6, 3.2] }] },
''')
sub('''"at": [1, 1.5, 5.65], "seconds": 1.2 }] }
''','''"at": [1, 1.5, 5.65], "seconds": 1.2 }] }
''')
sub('''        { "speaker": "carter", "line": "Ooh, snacks." },
        { "move": "hide", "thing": "banana" },
''','''        { "speaker": "carter", "line": "Ooh, snacks." },
        { "move": "hold", "thing": "taking hand", "amount": 0.72 },
        { "pause": 0.15 },
        { "move": "hide", "thing": "banana" },
''')
sub('''        { "move": "hold", "thing": "banana in hand" },
''','''        { "move": "hold", "thing": "taking hand", "amount": 0, "seconds": 0.3 },
        { "move": "hold", "thing": "banana in hand" },
''')
sub('''            { "move": "hold", "thing": "c4", "seconds": 0.15 }
          ] }
''','''            { "move": "hold", "thing": "c4", "amount": 1.45, "seconds": 0.15 }
          ] },
          { "inOrder": [{ "pause": 1.1 }, { "move": "hold", "thing": "catching hands", "amount": 0.38, "seconds": 0.4 }] }
''')
sub('''        { "move": "hide", "thing": "c4" },
''','''        { "move": "hide", "thing": "c4" },
        { "move": "hide", "thing": "catching hands" },
''')
sub('''        { "move": "fall", "thing": "piano from below", "onto": "camera", "seconds": 1 },
''','''        { "together": [
          { "move": "fall", "thing": "piano from below", "onto": "camera", "seconds": 1 },
          { "inOrder": [{ "pause": 0.35 }, { "move": "hold", "thing": "shielding hands", "seconds": 0.3 }] }
        ] },
''')
sub('''        { "move": "hide", "thing": "piano from below" },
''','''        { "move": "hide", "thing": "piano from below" },
        { "move": "hide", "thing": "shielding hands" },
''')
sub('''      "beats": [{ "speaker": "carter", "line": "Okay, so many doors. Which room do I take, babe?" }],
''','''      "beats": [
        { "move": "hold", "thing": "hands on her glove" },
        { "pause": 0.7 },
        { "move": "hold", "thing": "hands on her glove", "amount": 0 },
        { "speaker": "carter", "line": "Okay, so many doors. Which room do I take, babe?" }
      ],
''')
open(G+'scenario.json','w').write(s)
