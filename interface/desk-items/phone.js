// Rings until clicked. Events: phone.answered (using the item's own name).

export default {
  firstState: 'resting',
  looks: ['resting', 'ringing', 'answered'],
  size: { width: 96, height: 72 },
  bottom: 266, // the row it stands on, nearer the player than a letter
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
    surface.rect(x + 8, y + 28, 80, 40, colors.ink);
    surface.rect(x + 11, y + 31, 74, 33, colors.phone ?? '#8a081c');
    surface.rect(x + 30, y + 34, 36, 27, colors.ink);
    for (let i = 0; i < 9; i++) surface.rect(x + 34 + (i % 3) * 11, y + 38 + Math.floor(i / 3) * 8, 6, 4, colors.paper);
    if (phone.state !== 'answered') {
      surface.rect(x + 2 + wobble, y + 12, 92, 16, colors.ink);
      surface.rect(x + 4 + wobble, y + 10, 88, 12, '#b3122a');
      surface.rect(x + 4 + wobble, y + 22, 20, 8, '#b3122a');
      surface.rect(x + 72 + wobble, y + 22, 20, 8, '#b3122a');
    }
  },

  /** Lines of sound while it rings, over its picture as well. */
  drawCue(surface, phone, { x, y }, { colors, time }) {
    if (phone.state === 'ringing' && Math.floor(time * 4) % 2 === 0) {
      surface.line(x + 15, y + 1, x + 9, y - 7, colors.amber);
      surface.line(x + 48, y, x + 48, y - 9, colors.amber);
      surface.line(x + 81, y + 1, x + 87, y - 7, colors.amber);
    }
  },
};
