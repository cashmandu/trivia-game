// Something to read: an invitation, a file, a catalogue page. Lies there until
// the story delivers it, then opens and closes on click, as often as wanted.
// Events: <name>.opened and <name>.closed.

import { wrapText, LINE_HEIGHT } from '../../engine/font.js';

export default {
  firstState: 'sealed',
  looks: ['sealed', 'ready', 'read', 'open'], // open is the page held up to read
  size: { width: 52, height: 36 },
  events: ['opened', 'closed'],
  commands: {
    deliver(letter, desk) {
      desk.forget(letter, 'opened', 'closed');
      letter.state = 'ready';
      desk.sound.play('paper');
    },
  },
  canUse: (letter) => letter.state !== 'sealed',
  use(letter, desk) {
    desk.sound.play('paper');
    if (desk.reading === letter) {
      desk.reading = null;
      letter.state = 'read';
      desk.note(letter, 'closed');
    } else {
      desk.reading = letter;
      desk.note(letter, 'opened');
    }
  },

  draw(surface, letter, { x, y }, { colors, time }) {
    const fresh = letter.state === 'ready';
    const lift = fresh && Math.floor(time * 2) % 2 ? 1 : 0;
    surface.rect(x + 5, y + 8, 44, 26, colors.ink);
    surface.rect(x + 4, y + 6 - lift, 44, 26, fresh ? colors.paper : '#cfc3a4');
    surface.line(x + 4, y + 6 - lift, x + 26, y + 20 - lift, '#aa9885');
    surface.line(x + 47, y + 6 - lift, x + 26, y + 20 - lift, '#aa9885');
    surface.ellipse(x + 26, y + 20 - lift, 4, 4, '#8a081c');
  },

  /** A frame round it when it has just arrived. */
  drawCue(surface, letter, { x, y, width, height }, { colors, time }) {
    if (letter.state !== 'ready' || Math.floor(time * 2) % 2) return;
    surface.frame(x - 1, y - 1, width + 2, height + 2, colors.amber);
  },

  /** Held up to read. page is what it is written on, art the picture on it. */
  drawOpen(surface, letter, { page, art: picture }, { colors }) {
    const { width, height } = page ?? { width: 172, height: 172 };
    const x = Math.round((surface.width - width) / 2);
    const y = 26;
    if (page) surface.copy(page, x, y);
    else {
      surface.rect(x - 2, y - 2, width + 4, height + 4, colors.ink);
      surface.rect(x, y, width, height, '#eae1c6');
      surface.frame(x + 4, y + 4, width - 8, height - 8, '#bb7b44');
    }
    const top = y + 10;
    if (picture) surface.copy(picture, Math.round(x + (width - picture.width) / 2), top);
    else if (letter.def.pictureOf) {
      surface.rect((surface.width - 128) / 2, top, 128, 96, '#aa9885');
      wrapText(letter.def.pictureOf.toUpperCase(), 116).forEach((line, i) =>
        surface.textCentered(line, surface.width / 2, top + 34 + i * LINE_HEIGHT, colors.ink),
      );
    }
    const textTop = top + (picture?.height ?? (letter.def.pictureOf ? 96 : 0)) + 8;
    wrapText(letter.def.text ?? '', width - 24).forEach((line, i) =>
      surface.textCentered(line, surface.width / 2, textTop + i * LINE_HEIGHT, colors.ink),
    );
  },
};
