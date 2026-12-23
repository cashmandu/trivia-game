// Rings until clicked. Events: phone.answered (using the item's own name).

export default {
  firstState: 'resting',
  looks: ['resting', 'ringing', 'answered'],
  size: { width: 72, height: 54 },
  events: ['answered'],
  commands: {
    ring(phone, desk) {
      desk.forget(phone, 'answered');
      phone.state = 'ringing';
      desk.sound.loop('ring');
    },
    hangUp(phone, desk) {
      phone.state = 'resting';
      desk.sound.play('hang-up');
    },
  },
  /** Back at a checkpoint, where all sound was stopped. */
  resume(phone, desk) {
    if (phone.state === 'ringing') desk.sound.loop('ring');
  },
  canUse: (phone) => phone.state === 'ringing',
  use(phone, desk) {
    phone.state = 'answered';
    desk.sound.stop('ring');
    desk.sound.play('pick-up');
    desk.note(phone, 'answered');
  },

  draw(surface, phone, { x, y }, { colors, time }) {
    const wobble = phone.state === 'ringing' ? Math.round(Math.sin(time * 40) * 2) : 0;
    surface.rect(x + 6, y + 21, 60, 30, colors.ink);
    surface.rect(x + 8, y + 23, 56, 25, colors.phone ?? '#8a081c');
    surface.rect(x + 23, y + 26, 27, 21, colors.ink);
    for (let i = 0; i < 9; i++) surface.rect(x + 26 + (i % 3) * 8, y + 29 + Math.floor(i / 3) * 6, 5, 3, colors.paper);
    if (phone.state !== 'answered') {
      surface.rect(x + 2 + wobble, y + 9, 68, 12, colors.ink);
      surface.rect(x + 3 + wobble, y + 7, 66, 9, '#b3122a');
      surface.rect(x + 3 + wobble, y + 16, 15, 6, '#b3122a');
      surface.rect(x + 54 + wobble, y + 16, 15, 6, '#b3122a');
    }
  },

  /** Lines of sound while it rings, over its picture as well. */
  drawCue(surface, phone, { x, y }, { colors, time }) {
    if (phone.state === 'ringing' && Math.floor(time * 4) % 2 === 0) {
      surface.line(x + 11, y + 1, x + 7, y - 5, colors.amber);
      surface.line(x + 36, y, x + 36, y - 7, colors.amber);
      surface.line(x + 61, y + 1, x + 65, y - 5, colors.amber);
    }
  },
};
