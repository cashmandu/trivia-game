// Rings until clicked. Events: phone.answered (using the item's own name).

export default {
  firstState: 'resting',
  looks: ['resting', 'ringing', 'answered'],
  size: { width: 52, height: 36 },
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
    const wobble = phone.state === 'ringing' ? Math.round(Math.sin(time * 40)) : 0;
    surface.rect(x + 4, y + 14, 44, 20, colors.ink);
    surface.rect(x + 6, y + 15, 40, 17, colors.phone ?? '#8a081c');
    surface.rect(x + 17, y + 17, 18, 13, colors.ink);
    for (let i = 0; i < 9; i++) surface.rect(x + 20 + (i % 3) * 5, y + 19 + Math.floor(i / 3) * 4, 3, 2, colors.paper);
    if (phone.state !== 'answered') {
      surface.rect(x + 1 + wobble, y + 6, 50, 8, colors.ink);
      surface.rect(x + 2 + wobble, y + 5, 48, 6, '#b3122a');
      surface.rect(x + 2 + wobble, y + 11, 10, 4, '#b3122a');
      surface.rect(x + 40 + wobble, y + 11, 10, 4, '#b3122a');
    }
  },

  /** Lines of sound while it rings, over its picture as well. */
  drawCue(surface, phone, { x, y }, { colors, time }) {
    if (phone.state === 'ringing' && Math.floor(time * 4) % 2 === 0) {
      surface.line(x + 8, y + 1, x + 5, y - 3, colors.amber);
      surface.line(x + 26, y, x + 26, y - 5, colors.amber);
      surface.line(x + 44, y + 1, x + 47, y - 3, colors.amber);
    }
  },
};
