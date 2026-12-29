// Plays sounds and voices in the browser. Names such as "thud" come from
// shared/sounds; anything with a file ending is a file in the scenario folder.

import { sounds } from '../shared/sounds/index.js';

const FADING = 1.5; // seconds until a loop that is over can't be heard any more

export class Sound {
  constructor(files = new Map()) {
    this.files = files; // path to ArrayBuffer, loaded by assets.js
    this.decoded = new Map();
    this.playing = new Map();
  }

  /** Browsers only allow sound after a click, so call this from one, or give it a context that was made in one. */
  async unlock(context = new AudioContext()) {
    if (this.context) return;
    this.context = context;
    await Promise.all(
      [...this.files].map(async ([path, data]) => {
        try {
          this.decoded.set(path, await this.context.decodeAudioData(data));
        } catch {
          console.warn(`Could not read the sound file ${path}`);
        }
      }),
    );
  }

  lengthOf(name) {
    return this.decoded.get(name)?.duration ?? 0;
  }

  /** volume goes from 0 to 1, where 1 is as loud as the recording. */
  play(name, volume = 1) {
    this.begin(name, false, volume);
  }

  loop(name) {
    this.stop(name);
    this.begin(name, true);
  }

  begin(name, looping, volume = 1) {
    if (!this.context) return;
    const output = this.context.createGain();
    output.gain.value = volume;
    output.connect(this.context.destination);
    const nodes = [];
    let repeat;
    if (this.decoded.has(name)) {
      const source = this.context.createBufferSource();
      source.buffer = this.decoded.get(name);
      source.loop = looping;
      source.connect(output);
      source.start();
      nodes.push(source);
    } else if (sounds[name]) {
      const once = () => sounds[name].make(this.context, output);
      once();
      if (looping) repeat = setInterval(once, sounds[name].repeatEvery * 1000);
    } else return;
    this.playing.set(name, { output, nodes, repeat });
  }

  stop(name) {
    const found = this.playing.get(name);
    if (!found) return;
    clearInterval(found.repeat);
    found.output.disconnect();
    for (const node of found.nodes) node.stop();
    this.playing.delete(name);
  }

  /** A loop dies away, as an engine does. */
  fade(name) {
    const found = this.playing.get(name);
    if (!found) return;
    const { currentTime } = this.context;
    found.output.gain.setValueAtTime(found.output.gain.value, currentTime);
    found.output.gain.linearRampToValueAtTime(0, currentTime + FADING);
    clearInterval(found.repeat);
    for (const node of found.nodes) node.stop(currentTime + FADING);
    this.playing.delete(name);
  }

  stopAll() {
    for (const name of [...this.playing.keys()]) this.stop(name);
  }

  pause() {
    this.context?.suspend();
  }

  resume() {
    this.context?.resume();
  }
}

/** For the checker and fast-forwarding, where nothing should be heard. */
export const silence = { lengthOf: () => 0, play() {}, loop() {}, stop() {}, fade() {}, stopAll() {} };
