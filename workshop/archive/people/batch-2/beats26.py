"""The new poses and faces in the gala's scenes: python beats26.py <copy of the repository>"""
import sys,json
P=sys.argv[1]+'/scenarios/gala/scenario.json'; L=open(P).read().split('\n')
def scene(n):
    i=next(k for k,l in enumerate(L) if l.startswith(f'    "{n}": {{')); j=i
    while not L[j].startswith('    }'): j+=1
    return i,j
def find(n,bit,nth=0):
    i,j=scene(n); hits=[k for k in range(i,j) if bit in L[k]]; assert len(hits)>nth,(n,bit); return hits[nth]
def put(n,bit,*beats,before=False,nth=0):
    k=find(n,bit,nth); pad=L[k][:len(L[k])-len(L[k].lstrip())]; new=[pad+b+',' for b in beats]
    if before: L[k:k]=new
    else:
        if L[k].endswith('['): new=['  '+x for x in new]
        if L[k].endswith('['): new[-1]=new[-1]
        elif not L[k].endswith(','): L[k]+=','; new[-1]=new[-1][:-1]
        L[k+1:k+1]=new
def swap(n,old,new): k=find(n,old); assert L[k].count(old)==1; L[k]=L[k].replace(old,new)
pose=lambda t,p:f'{{ "move": "pose", "thing": "{t}", "pose": "{p}" }}'
face=lambda f:f'{{ "move": "face", "face": "{f}" }}'
wait=lambda s:f'{{ "pause": {s} }}'
# dealer
put('salon','A restorer, are you?',wait(.35),pose('dealer','grip'),wait(.35),pose('dealer','stand'),before=True)
put('canvas','Allow me to demonstrate.',pose('dealer','palm'),before=True); put('canvas','Allow me to demonstrate.',pose('dealer','stand'))
put('copper bell','That rings a bell.',pose('dealer','point'),before=True); put('copper bell','That rings a bell.',pose('dealer','stand'))
# auctioneer
put('auction','"pose": "point"','{ "move": "pose", "thing": "auctioneer", "pose": "grip", "seconds": 0.12 }',before=True); swap('auction','"pose": "point"','"pose": "reach"')
put('auction','"pause": 1.5',pose('auctioneer','palm'),wait(1.2))
put('piano','Delivery included.',pose('auctioneer','surrender'),wait(.8))
put('piano','"move": "fall", "thing": "piano from below"',face('shocked'),before=True)
put('think quick','Oh Fuuuu',face('worried'),before=True); put('think quick','Oh Fuuuu',face('shocked'))
put('crocodile','He’s usually asleep.',pose('auctioneer','stand'),before=True); put('crocodile','He’s usually asleep.',pose('auctioneer','surrender'))
put('crocodile','"move": "throw", "thing": "crocodile", "arc": 0.3',face('shocked'),before=True)
swing='{ "move": "pose", "thing": "auctioneer", "pose": "grip", "seconds": 0.12 }'
put('going, gone','"pose": "reach"',swing,before=True); put('sold','"pose": "reach"',swing,before=True)
# buyer
put('claim ticket','"move": "charge", "thing": "buyer"',pose('buyer','reach'),face('shocked'))
# captain
put('norway','"thing": "captain", "pose": "raise"',pose('captain','reach'),before=True)
put('norway','I’ve got him. Sending',pose('captain','palm'),before=True); put('norway','I’ve got him. Sending',pose('captain','grip'))
# curator
put('slingshot','"appear", "thing": "curator"',pose('curator','palm'))
put('slingshot','Watch your step.',pose('curator','reach'),wait(.5),pose('curator','stand'),before=True)
put('slingshot','"to": [-28, 4.5]',face('worried'),before=True) if False else None
put('slingshot','"move": "slide", "thing": "hook", "to": [-27.6, 4.5]',face('shocked'),before=True)
# valet
k=find('the warning','"waiting": ['); pad=L[k][:len(L[k])-len(L[k].lstrip())]
assert L[k].strip()=='"waiting": [{ "move": "swing", "thing": "valet", "degrees": 2, "times": 1, "seconds": 1.2 }],'
L[k:k+1]=[pad+'"waiting": [']+[pad+'  '+b for b in(wait(1.2)+',',pose('valet','grip')+',',wait(1.5)+',',pose('valet','reach')+',',wait(1)+',',pose('valet','palm'))]+[pad+'],']
put('reversing','¡Cuidado!',pose('valet','stand'),before=True); put('reversing','Aw, you too!','X') if False else None
put('reversing','"move": "tumble"',face('shocked'),before=True)
# Carter's face elsewhere
put('the guest list','"line": "Uhhh…"',face('worried'),before=True); put('the pistol','"move": "slide", "thing": "pistol", "to": [0.2',face('shocked'),before=True)
put('on the list','Cornucopia',face('calm'),before=True); put('charmed','Ew, what the fuck?',face('worried'),before=True)
put('charmed','"pause": 11.1',face('calm'),before=True) if False else None
put('the banana','"thing": "banana in hand", "amount": 0,',face('worried')); put('six million','WHAT?',face('shocked')); 
for n in('a woman of taste','philistine'): put(n,'"speaker": "carter"',face('calm'),before=True)
put('the informant calls','"beats": [',face('calm')); put('lilies','Are those piranhas?',face('worried'),before=True); put('lilies','"move": "sink", "metres": 2.9',face('shocked'),before=True)
put('the pier','"appear", "thing": "left eye barely open"',face('worried'),before=True)
put('over Barcelona','"at": [-34.5, 0, 4], "seconds": 1.2',face('shocked'),before=True)
s='\n'.join(L); old='"portrait": "art/carter-portrait.png" },'; assert s.count(old)==1
s=s.replace(old,'''"portrait": "art/carter-portrait.png", "faces": {
      "blink": "art/carter-blink.png",
      "talk": { "art": "art/carter-speaking.png", "frames": 4, "framesPerSecond": 8 },
      "worried": "art/carter-worried.png",
      "shocked": "art/carter-shocked.png"
    } },'''); json.loads(s); open(P,'w').write(s)
