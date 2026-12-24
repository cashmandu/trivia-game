"""Objects, effects and hands: which cut-out, how big, and what to tidy. Sizes are pixels high in the game."""
import numpy as np

A = dict(gaps=False)


def roof(line, fin):
    """The silver roof rail is thinner than a pixel and breaks up into dots. Carry the dark roof line up over it."""
    at = lambda x: float(np.interp(x, *zip(*line)))
    first, last = line[0][0], line[-1][0]
    steps = np.arange(first, last, 3.0)
    dark = [((x, at(x + 1.5) - 3, x + 3, at(x + 1.5) + 0.8), lambda L, a, b: L < 38, 2) for x in steps]
    edge = lambda x: (x, at(x) - 1.1)
    above = [(first - 4, 326), (first - 4, line[0][1] - 1.5)] + [edge(x) for x in np.arange(first, last + 1, 2.0)] + [(last + 4, line[-1][1] - 1.5), (last + 4, 326)]
    left, right = fin
    cut = [above[0:2] + [p for p in above[2:-2] if p[0] <= left] + [(left, 326)], [(right, 326)] + [p for p in above[2:-2] if p[0] >= right] + above[-2:]]
    return dict(gaps=False, erase=cut, thicken=dark)


LEFT = [(122,350),(127,346.5),(133,343.4),(138,341),(145,338.8),(150,337.5),(157,336.3),(165,335),(180,334.3),(195,334),(210,334.2),(225,335),(240,336),(252,337),(260,337.7)]
RIGHT = [(356,337.7),(365,336.8),(375,336.2),(385,335.6),(395,335),(405,334.5),(415,334.3),(425,334.3),(435,334.5),(445,335),(452,335.8),(458,336.6),(465,338.3),(472,341),(478,343.9),(484,347),(490,350.3)]
# folder -> file -> (sheet, view, pixels high, metres high, load options)
OBJECTS = {
 'suv': {
   'front': ('26','front',142,1.7,dict(gaps=False, erase=[[(217.5,234.6),(368.3,234.6),(369,244),(371.5,254),(368,262),(214,262),(213.5,253),(216.5,246)]])),
   'back': ('26','back',142,1.7,dict(gaps=False, erase=[[(527.7,235.6),(556,235),(571,232),(640,232),(651,235),(678.6,235.8),(680,246),(683,254),(680,262),(523,262),(523.5,254),(527,246)]])), 'left': ('26','left',142,1.7,roof(LEFT, (245, 251.5))), 'right': ('26','right',142,1.7,roof(RIGHT, (364.5, 371))), 'door-open': ('26','door-open',142,1.7,A)},
 'bronze-loop': {'bronze-loop': ('27','bronze-loop',167,2.0,A)},
 'marble-head': {
   'front': ('28','front',180,1.4,dict(gaps=False)), 'side': ('28','side',180,1.4,A), 'tilt': ('28','tilt',180,1.4,A)},
 'marble-rubble': {'rubble': ('28','rubble',62,0.7,A)},
 'sunflower': {'front': ('29','front',240,1.5,A), 'half': ('29','half',180,1.5,A), 'edge': ('29','edge',180,1.5,A)},
 'lily-pads': {'pad': ('30','pad',110,0.9,A), 'pad-under': ('30','pad-under',240,0.9,A), 'lily': ('30','lily',60,0.3,A)},
 'bridge': {'bridge': ('30','bridge',90,1.0,A), 'bridge-broken': ('30','bridge-broken',110,1.2,A)},
 'easel': {'easel': ('31','easel',200,1.9,A)},
 'lamp': {'lamp': ('31','lamp',84,0.55,A)},
 'rollers': {'rollers': ('32','rollers',180,1.9,dict(gaps=False, erase=[[(250,409.5),(362,390.3),(369,391.8),(373.3,397),(372.3,399.4),(373,404),(390,408),(390,425),(250,425)]])), 'rollers-loose': ('32','rollers-loose',184,1.95,A)},
 'press': {'open': ('33','open',180,1.7,dict(gaps=False, open_at=[(175,81),(309,81)])), 'shut': ('33','shut',154,1.45,A)},
 'bell': {'bell': ('34','bell',180,1.9,A), 'bell-inside': ('34','bell-inside',320,1.9,A), 'clapper': ('34','clapper',240,1.2,A)},
 'piano': {'piano': ('35','piano',180,2.1,A), 'piano-below': ('35','piano-below',280,2.1,A), 'piano-smashed': ('35','piano-smashed',110,1.2,A)},
 'chandelier': {'chandelier': ('36','chandelier',170,1.8,A), 'chandelier-below': ('36','chandelier-below',280,1.8,A), 'chandelier-crashed': ('36','chandelier-crashed',110,1.1,A), 'crystal': ('36','crystal',240,0.25,A)},
 'crocodile': {'crate': ('37','crate',110,1.25,A), 'crate-open': ('37','crate-open',140,1.6,A), 'crocodile': ('37','crocodile',200,1.2,A), 'crocodile-leaping': ('37','crocodile-leaping',76,0.6,{**A,'flip':True})},
 'auction': {'lectern': ('38','lectern',108,1.2,A), 'handbell': ('38','handbell',60,0.3,A), 'paddle': ('38','paddle',90,0.4,A), 'chair': ('38','chair',90,1.0,A), 'chair-back': ('38','chair-back',90,1.0,A)},
 'case': {'case': ('39','case',72,0.5,A), 'case-end': ('39','case-end',72,0.5,A), 'case-open': ('39','case-open',84,0.55,A)},
 'crescent': {'ring': ('39','ring',90,0.03,A), 'keys': ('39','keys',90,0.12,A), 'keys-puddle': ('39','keys-puddle',90,0.4,A)},
 'cloakroom': {'ticket': ('40','ticket',80,0.1,A), 'rope': ('40','rope',92,1.0,A), 'rope-low': ('40','rope-low',92,1.0,A)},
 'shipping-crate': {'shipping-crate': ('41','shipping-crate',184,2.2,A)},
 'curator-glove': {'fist': ('42','fist',150,0.13,A), 'palm': ('42','palm',224,0.23,A)},
}
