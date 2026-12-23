// Rings until clicked. Events: phone.answered (using the item's own name).

// The recording holds two rings, each a burst of bell and then a gap. The
// picture follows these times, so it shakes with the bell and rests between.
const RING = {
  sound: 'shared/sounds/phone-ring.mp3',
  volume: 0.1, // from 0 to 1, where 1 is as loud as it was recorded
  every: 2.88, // seconds from the start of one ring to the next
  bell: 1.8, // seconds of each ring that the bell sounds for
  inRecording: 2,
};
const RECORDING = RING.every * RING.inRecording; // seconds

/** Is the bell sounding right now, rather than between rings? */
const shaking = (phone) => phone.state === 'ringing' && phone.rungFor % RING.every < RING.bell;

function startRinging(phone, desk) {
  phone.state = 'ringing';
  phone.rungFor = 0; // seconds
  desk.sound.play(RING.sound, RING.volume);
}

export default {
  firstState: 'resting',
  looks: ['resting', 'ringing', 'answered'],
  size: { width: 128, height: 96 },
  bottom: 266, // the row it stands on, nearer the player than a letter
  // Off the hook its cord leads to the player's ear, so that picture runs down
  // to the edge of the screen for the cord to go out of sight there.
  pictureBottoms: { answered: 270 },
  events: ['answered'],
  sounds: [RING.sound],
  commands: {
    ring(phone, desk) {
      desk.forget(phone, 'answered');
      startRinging(phone, desk);
    },
    hangUp(phone, desk) {
      phone.state = 'resting';
      desk.sound.play('hang-up');
    },
  },
  /** Back at a checkpoint, where all sound was stopped. */
  resume(phone, desk) {
    if (phone.state === 'ringing') startRinging(phone, desk);
  },
  /** Plays the recording again each time it runs out, so sound and picture never drift apart. */
  update(phone, desk, seconds) {
    if (phone.state !== 'ringing') return;
    phone.rungFor += seconds;
    if (phone.rungFor < RECORDING) return;
    phone.rungFor -= RECORDING;
    desk.sound.play(RING.sound, RING.volume);
  },
  canUse: (phone) => phone.state === 'ringing',
  use(phone, desk) {
    phone.state = 'answered';
    desk.sound.stop(RING.sound);
    desk.sound.play('pick-up');
    desk.note(phone, 'answered');
  },

  /** Between rings it lies still, like a resting one. */
  look: (phone) => (phone.state === 'ringing' && !shaking(phone) ? 'resting' : phone.state),

  draw(surface, phone, { x, y }, { colors, time }) {
    const wobble = shaking(phone) ? Math.round(Math.sin(time * 40) * 2) : 0;
    surface.rect(x + 11, y + 37, 106, 54, colors.ink);
    surface.rect(x + 15, y + 41, 98, 44, colors.phone ?? '#8a081c');
    surface.rect(x + 40, y + 45, 48, 36, colors.ink);
    for (let i = 0; i < 9; i++) surface.rect(x + 45 + (i % 3) * 15, y + 50 + Math.floor(i / 3) * 11, 8, 5, colors.paper);
    if (phone.state !== 'answered') {
      surface.rect(x + 3 + wobble, y + 16, 122, 21, colors.ink);
      surface.rect(x + 5 + wobble, y + 13, 118, 16, '#b3122a');
      surface.rect(x + 5 + wobble, y + 29, 27, 11, '#b3122a');
      surface.rect(x + 96 + wobble, y + 29, 27, 11, '#b3122a');
    }
  },

  /** Lines of sound while the bell sounds, over its picture as well. */
  drawCue(surface, phone, { x, y }, { colors, time }) {
    if (shaking(phone) && Math.floor(time * 4) % 2 === 0) {
      surface.line(x + 20, y + 1, x + 12, y - 9, colors.amber);
      surface.line(x + 64, y, x + 64, y - 12, colors.amber);
      surface.line(x + 108, y + 1, x + 116, y - 9, colors.amber);
    }
  },
};
