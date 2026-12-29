export default {
  name: 'burst',
  about: 'Pieces explode out from a point: rubble, splinters, sparks, gore.',
  settings: {
    at: { type: 'place', required: true },
    color: { type: 'color', default: '#aa9885' },
    art: { type: 'art', about: 'a strip of different pieces, side by side; each piece thrown is one of them' },
    frames: { type: 'number', default: 1, about: 'how many pieces are in the strip' },
    count: { type: 'number', default: 40 },
    speed: { type: 'number', default: 4, about: 'metres per second' },
    size: { type: 'number', default: 0.08, about: 'size of a typical piece, in metres' },
    lasts: { type: 'number', about: 'seconds until a typical piece is gone, such as a spark that goes out; leave out for pieces that stay' },
    form: { type: 'choice', choices: ['chip', 'leaf', 'ball', 'drop', 'strip', 'shard'], about: 'what each piece looks like without art: a square chip, a shard of glass that spins and flashes, a leaf that turns over as it flies, something round, a drop that leaves a stain where it lands, or a strip as from a paper shredder, whose size is its length. A chip if left out' },
    flutters: { type: 'number', about: 'for paper, leaves and feathers: how fast they sink once the air has stopped them, in metres a second, such as 1. They fly less far, so give them more speed. Leave out for what falls with its weight' },
    wet: { type: 'flag', about: 'true for drops, which are gone where they land' },
    bounces: { type: 'number', about: 'how much of its speed a piece keeps when it hits the ground, 0 to 1; sparks and gravel do' },
    streaks: { type: 'number', about: 'seconds of its way that each piece draws behind it, such as 0.05 for sparks and splashes' },
    seconds: { type: 'seconds', default: 0.6, about: 'time to wait before the next beat' },
  },
  start(stage, { at, seconds, ...pieces }) {
    stage.burst({ at: stage.place(at), ...pieces });
    stage.startle(stage.place(at), 0.7, { jolts: 0 }); // what flies about is light. Whatever burst it gives the jolt
    return () => {};
  },
};
