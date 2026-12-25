"""The floor plan of Lot 13 with the art hallway, from the one before. PX 1562+22x, PY 752.4-22y"""
import re,sys
f='/home/user/trivia-game/scenarios/lot-13/map/map.svg'; s=open(f).read()
P=lambda x,y:(round(1562+22*x,1),round(752.4-22*y,1))
def cut(a,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,'')
def sub(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
def group(inside): # the smallest <g> … </g> that holds this
    global s
    i=s.index(inside); a=s.rfind('<g>',0,i); b=s.index('</g>',i)+5
    s=s[:a]+s[b:]
sub('<title>The Last Lot, floor plan</title>','<title>Lot 13, floor plan</title>')
# places that are not reached any more
i=s.index('<text x="1641.2" y="26.4"'); j=s.index('</text>',i)+8; s=s[:i]+s[j:]
group('Cargo pier'); group('Guard hut')
for m in ['4B','4C','5A','5D','5T','5B']: group(f'>{m}</text>')
while '>4D</text>' in s: group('>4D</text>')
for m in ['font-size="22" fill="#fff" text-anchor="middle" font-weight="600">3½','font-weight="600">4</text>','font-weight="600">5</text>']: group(m)
group('Side door'); group('>Cloakroom<')
# the coatroom: only the start of it is seen
i=s.index('<rect x="779" y="628"'); j=s.index('Captain</text>')+len('Captain</text>\n'); s=s[:i]+s[j:]
i=s.index('<circle cx="1530" cy="904"'); j=s.index('Valet</text>')+len('Valet</text>\n'); s=s[:i]+s[j:]
sub('<rect x="682" y="594" width="264" height="158.4" fill="#e0d4b7"/>','<rect x="682" y="594" width="264" height="158.4" fill="#5b6479"/>')
group('points="693,752.4 732.6,752.4"'); group('points="946,677.6 946,629.2"')
# the door to the four-door room, further in
x,_=P(-21.625,0); sub('points="1236.4,594 1298,594"',f'points="{x-30.8:.1f},594 {x+30.8:.1f},594"')
rope=P(-23.95,0)[0]
s=s.replace('1100,676.3 1100,599.7',f'{rope},676.3 {rope},599.7').replace('<circle cx="1100" ',f'<circle cx="{rope}" ')
sub('<text x="1110" y="619" font-size="14" fill="#1a1512">Rope</text>',f'<text x="{rope-6}" y="668" font-size="14" fill="#1a1512" text-anchor="end">Rope</text>')
sub('<text x="1190" y="619" font-size="18"','<text x="1198" y="617" font-size="18"')
sub('>Hallway</text>','>Art hallway</text>')
# the third plinth stands in the corner
a,b=P(-12.3,9)
sub('<rect x="1065.9" y="493.9" width="33" height="33"',f'<rect x="{a-16.5:.1f}" y="{b-16.5:.1f}" width="33" height="33"')
sub('<circle cx="1082.4" cy="510.4" r="10.5"',f'<circle cx="{a}" cy="{b}" r="10.5"')
sub('<text x="1148.4" y="554.4" font-size="22"','<text x="1118" y="463" font-size="22"'); sub('<text x="1148.4" y="573.1"','<text x="1118" y="481"')
# art on the walls, the canvas white
art=''
for (x,y,w,c) in [(-13.125,7.05,1.7,'#d8a13c'),(-13.125,3.35,1.4,'#815f46'),(-16.5,7.05,.8,'#0b0b12'),(-17.55,7.05,.9,'#0b0b12'),(-18.6,7.05,.8,'#6b7f52'),(-21.625,3.35,1.1,'#d8a13c'),(-17.375,3.35,2.2,'#fff')]:
    a,b=P(x,y); art+=f'<rect x="{a-11*w:.1f}" y="{b-3:.1f}" width="{22*w:.1f}" height="6" fill="{c}" stroke="#1b2b45" stroke-width="1.5"/>\n'
a,b=P(-17.375,3.35); art+=f'<path d="M{a-7} {b-2}q7 7 14 0" fill="none" stroke="#e0a800" stroke-width="3" stroke-linecap="round"/>\n'
a,b=P(-22.9,4.1); art+=f'<circle cx="{a}" cy="{b}" r="7" fill="#8a081c" stroke="#fff" stroke-width="2"/>\n'
art+=f'<text x="{a-8}" y="{702}" font-size="14" fill="#fff" text-anchor="middle">Guard</text>\n<text x="{P(-17.375,0)[0]}" y="702" font-size="14" fill="#fff" text-anchor="middle">Banana</text>\n'
i=s.index('<g>\n<text x="1198" y="617"'); s=s[:i]+'<g>\n'+art+'</g>\n'+s[i:]
# her way
def line(pts,dash=''):
    p=' '.join(f'{a},{b}' for a,b in pts)
    return f'<g>\n<polyline points="{p}" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round" opacity=".85"/>\n<polyline points="{p}" fill="none" stroke="#e8401f" stroke-width="5" stroke-linejoin="round"/>\n</g>\n'
old='points="1672,926 1621,926 1566.4,917.4 1562,870 1574,826 1562,741.4 1562,675.4 1320,631.4 1267.2,627 1262.8,558.8 1278.2,424.6 1293.6,312.4"'
assert s.count(old)==2
way=[P(-10.1,5.2),P(-12.75,5.1),P(-13.3,5.75),P(-16.1,5.35),P(-17.375,4.6),P(-19.5,5.3),P(-21.4,5.6),P(-21.625,8.9),P(-16,9.4),P(-13.5,10.6)]
s=s.replace(old,'points="1672,926 1621,926 1566.4,917.4 1562,870 1574,826 1562,741.4 1562,675.4 '+' '.join(f'{a},{b}' for a,b in way)+' 1278.2,424.6 1293.6,312.4"')
group('points="814,605 925,653 1320,657.8')
end=P(-52.5,5.7); old='points="475.2,394.9 198,394.9 198,624.8 761,624.8 814,605"'; assert s.count(old)==2
s=s.replace(old,f'points="475.2,394.9 198,394.9 198,624.8 {end[0]},{end[1]}"')
b0,b1,b2=P(-52.5,5.7),P(-38.6,5.6),P(-36.4,3.6)
i=s.index('<g>\n<circle cx="1293.6" cy="312.4" r="20"')
bed=f'<g>\n<polyline points="{b0[0]},{b0[1]} {b1[0]},{b1[1]} {b2[0]},{b2[1]}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="4 8" stroke-linecap="round" stroke-linejoin="round"/>\n<circle cx="{b2[0]}" cy="{b2[1]}" r="6" fill="#fff"/>\n<text x="814" y="712" font-size="14" fill="#fff" text-anchor="middle">The buyer gets away with the bed</text>\n<circle cx="{end[0]}" cy="{end[1]}" r="9" fill="#e8401f" stroke="#fff" stroke-width="3"/>\n<text x="{end[0]}" y="{end[1]+34}" font-size="17" fill="#fff" text-anchor="middle" font-weight="600">Stops here for now</text>\n</g>\n'
a,b=P(-17.375,4.6)
q=f'<g>\n<circle cx="{a}" cy="{b}" r="20" fill="#e8401f" stroke="#fff" stroke-width="3"/>\n<text x="{a}" y="{b+8.36:.2f}" font-size="24" fill="#fff" text-anchor="middle" font-weight="600">⅔</text>\n</g>\n'
s=s[:i]+bed+q+s[i:]
open(f,'w').write(s)
