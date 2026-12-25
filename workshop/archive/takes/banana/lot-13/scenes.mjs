// What happens in the hallway, and where Lot 13 stops now.
import fs from 'node:fs';
import { X } from './hallway.mjs';
const GUARD = [+(X - 1.55).toFixed(3), 4.35], TO_HIM = [GUARD[0], 1.5, GUARD[1]];
const say = (speaker, line) => ({ speaker, line });
export function scenes(scenario, stage, L) {
  const S = scenario.scenes;
  const take = JSON.parse(fs.readFileSync(`${L}takes/eating-the-art.json`));
  const first = (thing) => take.things[thing].at[0];
  const way = { move: 'walk', to: 'at the art hallway', look: [-28, 1.85, 5.2] };
  const heels = { inOrder: [{ pause: 0.4 }, { sound: 'shared/sounds/heels-10-steps.mp3' }] };
  const charmed = S.charmed.beats;
  const walked = charmed.findIndex(({ together }) => together);
  const calls = charmed[walked].together.flatMap(({ inOrder = [] }) => inOrder).find(({ speaker }) => speaker);
  charmed[walked] = { together: [heels, way, { inOrder: [{ pause: 0.8 }, calls, say('director', 'That was weird.')] }] };
  S.charmed.next = 'some art';
  S['on to the doors'] = { beats: [{ together: [heels, way, { inOrder: [{ pause: 1.2 }, say('director', 'That was weird.')] }] }], next: 'some art' };
  const banana = S['the banana'];
  const looks = { move: 'look', at: TO_HIM };
  const facing = (scene) => scene.beats.forEach((beat) => { if (beat.move === 'look') beat.at = TO_HIM; });
  const hall = {
    'some art': {
      beats: [
        { move: 'face', face: 'calm' },
        say('director', 'Go look at some art, Carter, before somebody asks what you’re doing here.'),
        { together: [{ sound: 'shared/sounds/heels-5-steps.mp3' }, { move: 'walk', to: 'by the first picture', look: 'art 1' }] },
        { pause: 0.3 },
        say('carter', 'Mm. Very… framed.'),
        { together: [{ sound: 'shared/sounds/heels-2-steps.mp3' }, { move: 'walk', to: 'by the second picture', look: 'art 2' }] },
        { pause: 0.3 },
        say('carter', 'Ooh. This one’s bigger.'),
        { together: [{ sound: 'shared/sounds/heels-5-steps.mp3' }, { move: 'walk', to: 'seeing the banana', look: 'banana' }] },
        { pause: 0.5 },
        say('carter', 'Ooh, snacks.'),
      ],
      next: 'the banana',
    },
    'the banana': {
      beats: [
        { together: [{ sound: 'shared/sounds/heels-2-steps.mp3' }, { move: 'walk', to: 'at the banana', look: [X, 1.43, 3.2] }] },
        { together: [
          { move: 'reach', thing: 'left arm', to: first('left arm'), pose: 'take', turn: take.things['left arm'].roll[0] },
          { inOrder: [{ pause: 0.25 }, { move: 'reach', thing: 'right arm', to: first('right arm'), pose: 'pinch', turn: take.things['right arm'].roll[0] }] },
        ] },
        { move: 'act', take: 'eating the art' },
        { pause: 0.4 },
        { move: 'face', face: 'worried' },
        { together: [
          { move: 'reach', thing: 'hand with the banana', away: true },
          { move: 'slide', thing: 'guard', to: GUARD, hurry: true },
          { inOrder: [{ pause: 0.4 }, { move: 'walk', to: 'back from the banana', look: TO_HIM }] },
        ] },
        { move: 'pose', thing: 'guard', pose: 'palm' },
        say('guard', 'Madam! That is a work of art! Do you have any idea what it’s worth?'),
        { move: 'pose', thing: 'guard', pose: 'stand' },
        { move: 'look', at: 'banana tape' },
        say('carter', '(whispers) Director, how much was that banana?'),
      ],
      question: banana.question,
      explanation: banana.explanation,
    },
  };
  const answers = Object.fromEntries(['a smoothie', 'six million', 'a handbag', 'tape included', 'a woman of taste', 'philistine'].map((n) => [n, structuredClone(S[n])]));
  Object.values(answers).forEach(facing);
  const on = 'through the arch';
  answers['a woman of taste'].next = on;
  const acts = stage.rooms.museum.takes['taping up another'];
  answers.philistine = {
    beats: [
      say('guard', 'Six point two MILLION, you philistine.'),
      { pause: 0.4 },
      { together: [
        { move: 'walk', to: 'beside the banana', look: [+(X - 0.3).toFixed(3), 1.38, 3.55] },
        { inOrder: [{ pause: 0.3 }, { move: 'slide', thing: 'guard', to: [-17.552, 3.652] }] },
      ] },
      ...(acts ? [{ move: 'act', take: 'taping up another' }] : [{ move: 'pose', thing: 'guard', pose: 'reach' }, { move: 'appear', thing: 'banana' }, { pause: 1.1 }, { move: 'pose', thing: 'guard', pose: 'stand' }]),
      { pause: 0.3 },
      { move: 'face', face: 'calm' },
      say('carter', 'Oh my God, there’s more?'),
    ],
    next: on,
  };
  const more = {
    ...hall,
    ...answers,
    [on]: {
      beats: [
        { move: 'face', face: 'calm' },
        { together: [
          { inOrder: [{ pause: 0.3 }, { sound: 'shared/sounds/heels-7-steps.mp3' }, { pause: 3.4 }, { sound: 'shared/sounds/heels-2-steps.mp3' }] },
          { move: 'walk', via: ['at the arch'], to: 'in the four-door room', look: [-20, 2, 20] },
        ] },
      ],
      next: 'blend in',
    },
  };
  // From the arch to the couple, round the guests.
  const across = S['blend in'].beats.at(-1).together;
  across[0].sound = 'shared/sounds/heels-12-steps.mp3';
  across[1] = { move: 'walk', via: [[-16, 9.4], [-13.5, 10.6]], to: 'by the couple', look: [-14, 1.5, 17] };
  across[2].inOrder[0].pause = 4;
  // The run down the back hallway, and the end of Lot 13 for now.
  const [open, run] = banana.beats;
  const away = {
    room: 'cloakroom', spot: 'behind the side curtain',
    beats: [
      open,
      { together: [
        { inOrder: [{ sound: 'audio/heels-running-12-steps.mp3' }, { pause: 0.4 }] },
        { move: 'walk', via: [[-62, 5.8]], to: [-52.5, 5.6], look: [-40, 1.4, 5.8], hurry: true },
        ...run.together.slice(2).map((beat) => structuredClone(beat)),
      ] },
      { pause: 0.8 },
      { move: 'cover', with: 'dark', seconds: 1.2 },
    ],
    result: 'unfinished',
  };
  const pushes = away.beats[1].together.find((beat) => beat.inOrder?.[0].move === 'push');
  pushes.inOrder = pushes.inOrder.slice(0, 3); // out of view, he and the bed are gone
  // In their new places in the story.
  const names = Object.keys(more);
  const list = Object.entries(S).filter(([n]) => !names.includes(n));
  const at = list.findIndex(([n]) => n === 'on to the doors') + 1;
  scenario.scenes = Object.fromEntries([...list.slice(0, at), ...Object.entries(more), ...list.slice(at)]);
  scenario.scenes['the chase'].next = 'gone with the bed';
  const chase = Object.keys(scenario.scenes).indexOf('the chase') + 1;
  const all = Object.entries(scenario.scenes);
  scenario.scenes = Object.fromEntries([...all.slice(0, chase), ['gone with the bed', away], ...all.slice(chase)]);
}
