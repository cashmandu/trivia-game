"""Writes stage.json, scenario.json and script.md of my part, next to what assemble.py made."""
import json,os
e=json.load(open('out/entries.json')); spot=lambda at,aim,**k:{'label':'Spot','shape':'model','size':[.15,.432,.143],'at':at,'color':'#17161b','model':'models/track-spot.json','light':{'aim':aim,'reach':12,'up':-.03,'color':'#ffecd0',**k}}
stand=e['things']['bag stand']; X,_,Z=stand['at']
T={'crate':{'at':[-64,1,12.5]},'crate lid':{'at':[-63.36,1,12.5]},'crocodile':{'at':[-63.2,1,12.5]},'crate spot':{'at':[-60.9,9.368,11.8],'light':{'aim':[-63.9,1.6,12.5]}},
 'bag spot':spot([-60.9,9.368,15.2],[-64,1.9,15.2],spread=24,strength=1.7,bounce=0),'buyer':{'at':[-60.95,9.3]},**e['things'],**e['new']}
A='art/baroness'; Q=A+'-quarter'; MOUTH={'frames':3,'order':[0,1,2,1,2,0,1,2,2,1,2,0],'framesPerSecond':6}
guest={'baroness':{'size':[.744,1.8],'art':A+'.png','eyes':[[27,13,2],[32,13,3]],'views':{'quarter':{'art':Q+'.png','blink':Q+'-blink.png','looks':{'talk':{'art':Q+'-speaking.png',**MOUTH},
 'grip':Q+'-lift.png','raise':Q+'-sip.png','palm':Q+'-laugh.png','reach':{'art':Q+'-offer.png','talk':{'art':Q+'-offer-speaking.png',**MOUTH}}}},'side':A+'-side.png','quarterBack':None,'back':A+'-back.png'},
 'gestures':[{'view':'quarter','steps':[[Q+'-lift.png',.35],[Q+'-sip.png',1.2],[Q+'-lift.png',.35]]}]}}
json.dump({'rooms':{'museum':{'things':guest},'auction':{'takes':{'dog steals the handbag':'takes/dog-steals-the-handbag.json'},'things':T}}},open('part/stage.json','w'),indent=1)
act=lambda part:{'move':'act','take':'dog steals the handbag','part':part}; say=lambda who,line:{'speaker':who,'line':line}; pause=lambda s:{'pause':s}; hide=lambda n:{'move':'hide','thing':n}; pose=lambda p,**k:{'move':'pose','thing':'auctioneer','pose':p,**k}
beats=[pause(.5),pose('palm'),say('auctioneer','Lot twelve. A handbag. The only one ever made.'),pose('stand'),
 {'together':[
  {'inOrder':[{'together':[{'sound':'shared/sounds/heels-7-steps.mp3'},{'move':'walk','to':[-56.6,16.25],'look':[-64,1.75,16]}]},pause(3.6),
   {'together':[{'sound':'shared/sounds/heels-5-steps.mp3'},{'move':'walk','to':'by the stage','look':[-64,1.95,15.6]}]}]},
  {'inOrder':[pause(.2),say('carter','Oh my God, cute bag.'),pause(.8),say('director','It’s not what we’re here for.')]},
  {'inOrder':[pause(4.6),{'together':[act('drag'),{'inOrder':[pause(1),say('baroness','Dividend! Down!')]}]},
   {'together':[act('fight'),{'inOrder':[pause(.9),say('baroness','Dividend! Drop it!')]},{'inOrder':[pause(4.92),{'sound':'audio/body-thud.mp3'}]}]},
   {'together':[act('escape'),{'inOrder':[pause(.6),{'move':'look','at':[-62.3,1.2,8.6],'seconds':1.7}]},{'inOrder':[pause(2.75),{'move':'swing','thing':'side door curtain','degrees':9,'times':2,'seconds':1.6}]},
     {'inOrder':[pause(3.2),{'move':'look','at':[-64.2,2.05,16.25],'seconds':1.5}]}]}]}]},
 {'together':[act('chase'),{'inOrder':[say('baroness','Dividend!')]},{'inOrder':[pose('raise'),pause(.35),pose('grip',seconds=.12),pose('reach')]},{'inOrder':[pause(1.6),say('auctioneer','Sold. To the dog.')]}]},
 pose('stand'),
 {'together':[{'move':'slide','thing':'bag stand','to':[X,.2,Z],'seconds':1.8},{'move':'slide','thing':'buyer','via':[[-61.9,11]],'to':[-62.35,14.9]},{'inOrder':[pause(.4),say('carter','Aw. He has, like, really good taste.')]}]},
 hide('bag stand'),hide('bag spot'),pause(.9),say('carter','Director? You there?'),pause(.7),say('director','\u2026Fine. Carry on.')]
couple=json.load(open(os.environ.get('GALA','WORK/lot13h')+'/scenarios/gala/scenario.json'))['scenes']['the couple']     # as the gala has it with every base patch
hand=lambda p:{'move':'pose','thing':'baroness','pose':p}; b=[x for x in couple['beats'] if x.get('thing')!='baroness']; i=[x.get('line') for x in b].index('You, dear. Add that up.')
b[i:i+1]=[hand('reach'),b[i],hand('stand')]; couple['beats']=b     # she holds her free hand out while she says it
json.dump({'scenes':{'the couple':couple,'the handbag':{'beats':beats,'next':'auction'}}},open('part/scenario.json','w'),indent=1,ensure_ascii=False)
import shutil; shutil.copy('out/script.md','part/script.md')
