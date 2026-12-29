export default {
  name: 'shower',
  about: 'Many small pieces rain down over a place: shredded paper, piano keys, snow, confetti, sparks.',
  settings: {
    over: { type: 'place', default: 'camera', about: 'the middle of it; "camera" means just in front of the lens' },
    color: { type: 'color', default: '#eae1c6' },
    art: { type: 'art', about: 'a strip of different pieces, side by side; each piece thrown is one of them' },
    frames: { type: 'number', default: 1, about: 'how many pieces are in the strip' },
    count: { type: 'number', default: 150 },
    radius: { type: 'number', default: 1.5, about: 'how wide it spreads, in metres' },
    height: { type: 'number', default: 1.5, about: 'metres above the place that pieces start' },
    speed: { type: 'number', default: 1.5, about: 'metres per second: 1 flutters like paper, 6 drops like keys' },
    size: { type: 'number', default: 0.06, about: 'size of a typical piece, in metres' },
    form: { type: 'choice', choices: ['chip', 'leaf', 'ball', 'strip', 'shard'], about: 'what each piece looks like without art, as for burst' },
    flutters: { type: 'number', about: 'for paper, leaves and feathers: how fast they sink, in metres a second, such as 1, swinging from side to side. Leave out for what comes straight down at its speed' },
    seconds: { type: 'seconds', default: 2, about: 'how long pieces keep coming' },
  },
  start(stage, { over, count, radius, height, ...piece }) {
    const middle = stage.place(over);
    if (over === 'camera') {
      const yaw = (stage.camera.yaw * Math.PI) / 180;
      middle[0] += Math.sin(yaw) * radius;
      middle[2] += Math.cos(yaw) * radius;
    }
    middle[1] += height;
    let dropped = 0;
    return (t) => {
      const due = Math.round(count * t);
      stage.shower({ at: middle, radius, count: due - dropped, ...piece });
      dropped = due;
    };
  },
};
