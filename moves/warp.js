import { openWarp } from '../engine/warp.js';
import { enterTunnel } from '../engine/tunnel.js';
import { between, smooth } from './ease.js';

export default {
  name: 'warp',
  about: 'The whole picture twists into one place, like water down a drain, and the tunnel of another room opens up there: a magic mirror, a portal, a hole in time. At 1 only the tunnel is left, and a scene in its room goes on from there without a break. Back at 0 the room has come out of it.',
  settings: {
    at: { type: 'place', default: 'camera', about: 'where it all goes to; "camera" is the middle of the picture' },
    through: { type: 'room', required: true, about: 'the room whose tunnel it opens' },
    amount: { type: 'number', default: 1, about: '0 is the room as it is, 1 is all tunnel' },
    near: { type: 'number', default: 0, about: 'things closer than this many metres hold on longest, such as what is in their hands' },
    seconds: { type: 'seconds', default: 3 },
  },
  start(stage, { at, through, amount, near, seconds }) {
    // Put there at once, someone comes out of a tunnel: the one they were in.
    const arriving = seconds === 0 && stage.flight?.room === through;
    if (!stage.warp && !arriving) stage.flight = enterTunnel(through, stage.rooms[through]);
    const from = stage.warp?.amount ?? 0;
    stage.warp = { ...openWarp(at, through, near), amount: from };
    return (t) => {
      if (stage.warp) stage.warp.amount = between(from, amount, smooth(t));
      if (t >= 1 && amount === 0) stage.warp = stage.flight = null;
    };
  },
};
