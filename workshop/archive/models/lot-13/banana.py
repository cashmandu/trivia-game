# The tape that is left on the wall once the banana has been pulled out from under it, and the banana with a bite out of it.
import sys,json;sys.path.insert(0,'WORK/chase/gen');from lib import *
old=json.load(open('WORK/trivia-game/scenarios/gala/models/banana-peeled.json'))
tape=[(.1,-.001),(.055,-.001),(.032,-.007),(.002,-.02),(-.028,-.031),(-.052,-.045),(-.066,-.062),(-.062,-.078)][::-1]  # up along it, and out from the wall
t=Model('banana-tape-loose','A strip of silver duct tape that is still stuck to a wall at the top and curls away from it below, where something was pulled out from under it.')
t.add('tape',{"color":"#aeb2b8","shine":.5,"speckle":["#aeb2b8","#b9bdc3","#a2a6ad"],"grain":[.004,.03,.004]},skin=[[[-.025,y,z],[.025,y,z]] for y,z in tape])
t.add('sticky side',{"color":"#8d9197","shine":.1},skin=[[[.025,y,z+.0008],[-.025,y,z+.0008]] for y,z in tape])
t.save()
def fruit(name,about,rows):
    b=Model(name,about)
    b.parts=[{**p,"tube":rows(p['tube']),"color":"#fff3cd"} if p['name']=='fruit' else p for p in old['parts']]  # lighter than the gala's, which looks grey in this light
    b.save()
fruit('banana-open',old['about'],lambda t:t)
# teeth leave it higher on one side
fruit('banana-bitten','A banana held upright, peeled halfway down, with a bite out of it.',lambda t:[r for r in t if r[1]<.135]+[[.028,.142,.001,.028],[.034,.149,.003,.02],[.039,.153,.004,.009]])
