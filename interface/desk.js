// The desk: what is on it, what state each thing is in, and clicks on it.
// Drawing lives in draw-desk.js so this part can run without a screen.

import { itemKinds } from './desk-items/index.js';

export class Desk {
  constructor({ items = {} } = {}, sound) {
    this.defs = items;
    this.sound = sound;
    this.reset();
  }

  reset() {
    this.happened = new Set(); // such as "phone.answered"
    this.items = Object.entries(this.defs).map(([name, def]) => ({ name, def, state: itemKinds[def.kind].firstState }));
    this.reading = null; // the item held up in front of the player
    this.out = {}; // the item lying on each side; the others there are put away
    for (const { name, def } of this.items) this.out[def.side] ??= name;
  }

  /** A copy of the state of everything on the desk, to go back to with restore(). */
  snapshot() {
    const { happened, items, reading, out } = this;
    return structuredClone({ happened, items, reading, out });
  }

  restore(snapshot) {
    Object.assign(this, structuredClone(snapshot));
    for (const item of this.items) itemKinds[item.def.kind].resume?.(item, this);
  }

  /** Move things on the desk on by a slice of time. */
  update(seconds) {
    for (const item of this.items) itemKinds[item.def.kind].update?.(item, this, seconds);
  }

  item(name) {
    const item = this.items.find((one) => one.name === name);
    if (!item) throw new Error(`There is nothing called "${name}" on the desk`);
    return item;
  }

  /** Is it lying on the desk, not put away under something newer? */
  isOut(item) {
    return this.out[item.def.side] === item.name;
  }

  /**
   * The story tells an item to do something: ring, hang up, arrive. If it
   * shares its side of the desk, it takes the place of what was there.
   */
  command(command, name) {
    const item = this.item(name);
    const action = itemKinds[item.def.kind].commands[command];
    if (!action) throw new Error(`A ${item.def.kind} cannot "${command}"`);
    this.out[item.def.side] = name;
    action(item, this);
  }

  /** The player clicked an item. */
  use(item) {
    itemKinds[item.def.kind].use(item, this);
  }

  canUse(item) {
    return this.isOut(item) && itemKinds[item.def.kind].canUse(item);
  }

  note(item, event) {
    this.happened.add(`${item.name}.${event}`);
  }

  forget(item, ...events) {
    for (const event of events) this.happened.delete(`${item.name}.${event}`);
  }
}
