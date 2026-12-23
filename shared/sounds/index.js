// Stand-in sounds made by code, usable by name in any scenario. Swap one for a
// recording by putting the file in a scenario's audio folder and naming that.

export const sounds = {
  ring: {
    repeatEvery: 3,
    make(context, output) {
      for (const start of [0, 0.5]) {
        for (let i = 0; i < 8; i++) tone(context, output, { pitch: i % 2 ? 1180 : 960, start: start + i * 0.045, length: 0.05, volume: 0.08 });
      }
    },
  },
  'pick-up': { make: (context, output) => tone(context, output, { pitch: 220, length: 0.05, volume: 0.15 }) },
  'hang-up': {
    make(context, output) {
      for (const start of [0, 0.4, 0.8]) tone(context, output, { pitch: 425, start, length: 0.2, volume: 0.06 });
    },
  },
  paper: { make: (context, output) => noise(context, output, { length: 0.18, volume: 0.12, pitch: 3500 }) },
  creak: { make: (context, output) => tone(context, output, { pitch: 90, slideTo: 170, length: 0.6, volume: 0.08, shape: 'sawtooth' }) },
  whoosh: { make: (context, output) => noise(context, output, { length: 0.5, volume: 0.25, pitch: 700 }) },
  thud: {
    make(context, output) {
      tone(context, output, { pitch: 110, slideTo: 30, length: 0.35, volume: 0.6 });
      noise(context, output, { length: 0.2, volume: 0.4, pitch: 400 });
    },
  },
  crack: { make: (context, output) => noise(context, output, { length: 0.12, volume: 0.5, pitch: 1800 }) },
  splash: { make: (context, output) => noise(context, output, { length: 0.9, volume: 0.35, pitch: 1000 }) },
};

function tone(context, output, { pitch, slideTo, start = 0, length, volume, shape = 'square' }) {
  const from = context.currentTime + start;
  const wave = context.createOscillator();
  wave.type = shape;
  wave.frequency.setValueAtTime(pitch, from);
  if (slideTo) wave.frequency.exponentialRampToValueAtTime(slideTo, from + length);
  wave.connect(fade(context, output, from, length, volume));
  wave.start(from);
  wave.stop(from + length);
}

function noise(context, output, { length, volume, pitch }) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = pitch;
  source.connect(filter).connect(fade(context, output, context.currentTime, length, volume));
  source.start();
}

function fade(context, output, from, length, volume) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, from);
  gain.gain.exponentialRampToValueAtTime(0.001, from + length);
  gain.connect(output);
  return gain;
}
