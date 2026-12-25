// Lot 13 stops once the buyer is out of view. Everything after it goes, and all that only it needed.
export const CUT = ['cloakroom', 'claim ticket', 'slingshot', 'over Barcelona', 'by sea', 'the pier', 'norway', 'the valet key', 'the way out', 'the warning', 'back seat', 'no brakes', 'the port gate', 'crane magnet', 'the crusher', 'neat cube', 'reversing', 'keys dropped', 'five minutes', 'warming up', 'the time warp'];
import fs from 'node:fs';
export function cut(scenario, stage, L) {
  const S = scenario.scenes;
  const gone = JSON.stringify(CUT.map((n) => S[n]));
  for (const n of CUT) { if (!S[n]) throw new Error(n); delete S[n]; }
  const text = JSON.stringify(S);
  const says = (n) => text.includes(JSON.stringify(n));
  for (const room of Object.keys(stage.rooms)) if (!Object.values(S).some((scene) => scene.room === room) && room !== 'museum') { delete stage.rooms[room]; console.log('room', room); }
  const report = {};
  for (const [name, room] of Object.entries(stage.rooms)) {
    const acting = JSON.stringify(Object.values(room.takes ?? {}).map((p) => Object.keys(JSON.parse(fs.readFileSync(L + p)).things)));
    const T = room.things, used = (n) => says(n) || acting.includes(JSON.stringify(n)) || (room.signs ?? []).some(({ on }) => on === n);
    const under = (n) => { let t = T[n]; while (t?.on) { n = t.on; t = T[n]; } return n; };
    const out = Object.keys(T).filter((n) => {
      if (name === 'cloakroom') return !KEEP.includes(n) && T[n].shape !== 'arm';
      if (used(n) || T[n].shape === 'arm') return false;
      const base = under(n);
      if (base !== n && T[base]?.shape !== 'arm' && used(base) && !(T[n].hidden && gone.includes(JSON.stringify(n)))) return false;
      return (T[n].hidden || T[base]?.hidden) && (gone.includes(JSON.stringify(n)) || gone.includes(JSON.stringify(base)));
    });
    for (const n of out) delete T[n];
    report[name] = out;
    if (name !== 'cloakroom') for (const n of Object.keys(room.spots)) if (!says(n) && gone.includes(JSON.stringify(n))) { delete room.spots[n]; console.log('spot', name, n); }
    if (name === 'cloakroom') { for (const n of Object.keys(room.spots)) if (n !== S['gone with the bed'].spot) delete room.spots[n]; T['hallway rug'].at[0] = stage.rooms.museum.things['hallway rug'].at[0]; }
    for (const [n, t] of Object.entries(T)) if (t.shape === 'arm') {
      if (name === 'cloakroom') { delete T[n]; continue; }
      const poses = new Set([...text.matchAll(/"pose":"(\w+)"/g)].map((m) => m[1]).concat(['take', 'pinch', 'open']));
      const old = Object.keys(t.looks ?? {}).filter((p) => !poses.has(p));
      if (old.length) console.log('looks of', name, n, 'not asked for:', old.join(', '));
    }
  }
  for (const [n, list] of Object.entries(report)) console.log(n, 'without', list.join(' | '));
  for (const n of Object.keys(scenario.people)) if (!text.includes(`"speaker":"${n}"`) && n !== scenario.player && n !== scenario.onFeed) { console.log('nobody', n); if (!['director', 'carter'].includes(n)) delete scenario.people[n]; }
  for (const n of Object.keys(scenario.desk.items)) if (!says(n)) { console.log('desk', n); delete scenario.desk.items[n]; }
}
const KEEP = ['side passage light', 'side passage light 2', 'side door curtain', 'guard', 'corridor light 1', 'corridor light 2', 'corridor light 3', 'corridor door frame', 'buyer', 'tanning bed',
  // through the open door at the end of it
  'west light', 'east light', 'counter light 1', 'counter light 2', 'coats spot 1', 'coats spot 2', 'delegations spot 1', 'delegations spot 2', 'hallway door frame',
  'hallway vaults', 'hallway lantern 1', 'hallway lantern 2', 'hallway lantern 3', 'hallway lantern 4', 'hallway window 1', 'hallway spot 1', 'hallway spot 2', 'hallway spot 3', 'hallway rug'];
