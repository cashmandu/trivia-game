import sys,re
P=sys.argv[1]+'/scenarios/gala/art/README.md'; s=open(P).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
def after(name,rows): 
    global s
    m=re.search(rf'^\| `{name}` .*\n',s,re.M); assert m,name; s=s[:m.end()]+rows+s[m.end():]
row=lambda who,size,l:''.join(f'| `{who}-{n}` | {size} | {t} | {g} |\n' for n,t,g in l)
r('talking | look `talk` |\n| `dealer-cross`','talking, a strip of 2 | look `talk` |\n| `dealer-cross`')
after('dealer-reach',row('dealer','0.84 x 1.82',[('loupe','lowering his loupe','look `grip`'),('explain','explaining, a finger up','look `point`'),('bow','a small bow','look `palm`')]))
s=re.sub(r'(\| `auctioneer[a-z-]*` \| )0\.84 x 1\.87',r'\g<1>1.01 x 1.88',s)
r('talking | look `talk` |\n| `auctioneer-cross`','talking, a strip of 2 | look `talk` |\n| `auctioneer-cross`')
after('auctioneer-reach',row('auctioneer','1.01 x 1.88',[('swing','the gavel on its way down','look `grip`'),('throw','an underarm throw','look `point`'),('sweep','an arm swept over the room','look `palm`'),('laugh','laughing','look `surrender`')]))
after('buyer-surrender',row('buyer','1.25 x 1.87',[('smug','a smug smile','a gesture, view `front`'),('tie','straightening his tie','a gesture, view `front`'),('away','running away with the case','look `leave`'),('swung','the case swung through','look `reach`')]))
s=re.sub(r'(\| `captain[a-z-]*` \| )0\.79 x 1\.86',r'\g<1>0.82 x 1.86',s)
r('talking | look `talk` |\n| `captain-cross`','talking, a strip of 2 | look `talk` |\n| `captain-cross`')
after('captain-grip',row('captain','0.82 x 1.86',[('badge','taking his badge out','look `reach`'),('radio','speaking into his radio','look `palm`'),('sigh','pushing his cap up','a gesture, view `front`')]))
r('shouting, palm up | look `talk` |','shouting, palm up, a strip of 2 | look `talk` |')
after('valet-calm',row('valet','0.91 x 1.81',[('run','running toward us, a strip of 2','look `walk`'),('knees','out of breath, hands on his knees','look `grip`'),('look-back','looking back over his shoulder','look `reach`')]))
r('talking | look `talk` |\n| `curator-cross`','talking, a strip of 2 | look `talk` |\n| `curator-cross`')
r('walking toward us | look `walk` |\n| `curator-grip`','walking toward us, a strip of 2 | look `walk` |\n| `curator-grip`')
after('curator-surrender',row('curator','0.82 x 1.81',[('ring','turning her signet ring','look `palm`'),('smile','a thin smile','look `reach`')]))
i=s.index('45 men and 45 women, 0.63 x 1.84 m'); j=s.index('### The names on the four doors')
s=s[:i]+'''45 men and 45 women, recoloured from eight people, so that those who stand near each other look different. Each of the eight has a size of their own, 0.53 to 0.76 m wide and 1.59 to 1.89 m tall, and all the pictures of one guest share it.

| Picture | Shows | Goes in |
| --- | --- | --- |
| `guest-man-<number>`, `guest-woman-<number>` | facing us | `art` |
| the same with `-quarter`, `-side`, `-quarter-back` or `-back` | seen from there, heading right | the view of that name |
| the same with `-quarter-lift`, `-quarter-sip`, `-quarter-laugh` or `-quarter-talk` | raising a glass, sipping, laughing, talking | a gesture, view `quarter` |

Only the guests recoloured from two of the eight, a clean-shaven man with short hair and a woman in a sleeveless gown, have the gestures.

'''+s[j:]
r("`guest-man-20`, the guest he was made from, is free for someone else.","No other guest looks like him.") 
m=re.search(r'^\| `carter-portrait` .*\n',s,re.M)
s=s[:m.end()]+'''| `carter-blink`, `carter-worried`, `carter-shocked` | 26 x 26 pixels | the same portrait with another face | `faces` of `carter` in `people` |
| `carter-speaking` | 26 x 26 pixels | the same portrait talking, a strip of 4 | `faces`, `talk` |
'''+s[m.end():]
r('They go in `art`.\n\n| Picture | Size in metres | Shows | Also as |','They go in `art`. Each has a second picture ending in `-turn`, with their head turned, or for the two with a paddle, with the paddle down. Those are for a gesture, view `front`.\n\n| Picture | Size in metres | Shows | Also as |')
open(P,'w').write(s)
