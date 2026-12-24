// What looks the same as in the picture before. While people talk the view
// mostly stands still, and then so do the walls, the floors and nearly every
// object. All that is kept as it was before the light fell on it, and only what
// moves is drawn again, on top. A view that moves has nothing to keep.

const RESTED = 4; // pictures something has to stand still before it is worth keeping too

export class Still {
  constructor() {
    this.scene = []; // all that decides how the bare room looks: the view, the room and its pictures
    this.things = new Map(); // by name: all that decides how a thing looks, and for how many pictures it has
    this.steady = false; // is the view the same as in the picture before?
    this.kept = null; // by name: whether each thing in the kept picture is in sight. The rest of them are left out of it
    this.copies = []; // the kept picture, a list of numbers for each of the renderer's own
    this.extras = null; // what it has besides numbers for each pixel. Its tints are the light on the inside of doorways, which is part of their paint: { at, tint }
  }

  /**
   * A new picture. scene, and what looks() tells of each thing (null for what
   * is alive), are compared with the picture before. tintAt(place) is the light
   * there now. Answers whether what was kept is still right.
   */
  begin(scene, looks, tintAt) {
    this.steady = alike(this.scene, scene);
    this.scene = scene;
    const before = this.things;
    this.things = new Map();
    if (!this.steady) {
      this.kept = null;
      return false; // so there is no need to look at the things
    }
    for (const [{ name }, look] of looks()) {
      if (!look) continue;
      const last = before.get(name);
      const rested = !last ? RESTED : alike(last.look, look) ? last.rested + 1 : 0;
      this.things.set(name, { look, rested });
    }
    if (!this.kept) return false;
    for (const [name, inSight] of this.kept) {
      if (this.things.get(name)?.rested) continue;
      if (inSight) {
        this.kept = null;
        return false;
      }
      this.kept.delete(name);
    }
    if (!this.extras.tints.every(({ at, tint }) => alike(tintAt(at), tint))) this.kept = null;
    return this.kept !== null;
  }

  /** Is a thing in sight, if that is known from before? */
  inSight = ({ name }) => this.kept?.get(name);

  /** Is a thing in the kept picture? */
  keeps = ({ name }) => Boolean(this.kept?.has(name));

  /** Should a thing be drawn now, to be kept from here on? */
  joins({ name }) {
    const thing = this.things.get(name);
    if (!this.steady || !thing || this.kept?.has(name)) return false;
    return thing.rested >= (this.kept ? RESTED : 1);
  }

  /** Keep the picture as it is now, with only things in it that stand still. */
  keep(layers, things, extras) {
    this.kept ??= new Map();
    for (const [{ name }, inSight] of things) this.kept.set(name, inSight);
    layers.forEach((layer, i) => {
      if (this.copies[i]) this.copies[i].set(layer);
      else this.copies[i] = layer.slice();
    });
    this.extras = extras;
  }

  /** Put the kept picture back. */
  restore(layers) {
    layers.forEach((layer, i) => layer.set(this.copies[i]));
    return this.extras;
  }
}

/** Are two lists the same, one by one? */
function alike(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
