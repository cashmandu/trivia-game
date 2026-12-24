// The 5 x 7 pixel lettering, based on the classic public LCD character set.
// Each letter is five columns, two hex digits each, lowest bit at the top.
// Accents are added on top of the plain letter, so é is e plus a mark.

export const LINE_HEIGHT = 10;

const FIRST = 0x20;
const COLUMNS =
  '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 ' +
  '001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 ' +
  '3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 ' +
  '3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 ' +
  '3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 ' +
  '7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E ' +
  '7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F ' +
  '6314081463 0304780403 6159494D43 007F414141 0204081020 004141417F 0402010204 4040404040 ' +
  '0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 ' +
  '7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 ' +
  'FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C ' +
  '4428102844 4C9090907C 4464544C44 0008364100 0000770000 0041360800 0201020402';

const EXTRA = {
  '¡': '00007D0000',
  '¿': '30484D4020',
  '’': '0000070000',
  '‘': '0000070000',
  '“': '0007000700',
  '”': '0007000700',
  '…': '4000400040',
  '–': '0808080808',
  '—': '0808080808',
  '×': '0014081400',
  '°': '0006090600',
  'ı': '00447C4000',
  'ð': '30494B4E3A',
  'þ': 'FF18242418',
  'Ð': '087F4941413E',
  'Þ': '7F1212120C',
  'ø': '7864544C3C',
  'Ø': '7E6159453F',
  'æ': '20545438545418',
  'Æ': '7C12117F494941',
  'ß': '7E014936',
  'ł': '517F44',
  'Ł': '107F44404040',
  'đ': '3844442A7F02',
  'Đ': '087F4941413E',
  'ħ': '027F0A040478',
  'Ħ': '027F0A0A0A7F02',
};

// Marks as [column, row] dots. Row 0 is just above a lowercase letter.
const MARKS = {
  '\u0301': [[2, 0], [3, -1]],
  '\u0300': [[2, 0], [1, -1]],
  '\u0302': [[1, 0], [2, -1], [3, 0]],
  '\u0303': [[0, 0], [1, -1], [2, 0], [3, -1]],
  '\u0308': [[1, 0], [3, 0]],
  '\u030a': [[2, 0], [2, -1]],
  '\u0304': [[1, 0], [2, 0], [3, 0]],
  '\u030c': [[1, -1], [2, 0], [3, -1]],
};
const CEDILLA = '\u0327';

const glyphs = new Map();
COLUMNS.split(' ').forEach((hex, i) => addGlyph(String.fromCharCode(FIRST + i), hex));
for (const [letter, hex] of Object.entries(EXTRA)) addGlyph(letter, hex);

function addGlyph(letter, hex) {
  let columns = hex.match(/../g).map((pair) => parseInt(pair, 16));
  if (letter === ' ') columns = [0, 0, 0];
  else {
    while (columns.length > 1 && columns[0] === 0) columns.shift();
    while (columns.length > 1 && columns.at(-1) === 0) columns.pop();
  }
  glyphs.set(letter, columns);
}

function letters(message) {
  const result = [];
  for (const char of String(message).normalize('NFD')) {
    if (MARKS[char] || char === CEDILLA) {
      const last = result.at(-1);
      if (!last) continue;
      if (last.char === 'i') last.columns = glyphs.get('ı');
      last.marks.push(char);
      continue;
    }
    result.push({ char, columns: glyphs.get(char) ?? glyphs.get('?'), marks: [] });
  }
  return result;
}

export function textWidth(message) {
  const all = letters(message);
  return all.reduce((sum, letter) => sum + letter.columns.length + 1, 0) - (all.length ? 1 : 0);
}

/** Characters in a message that the lettering cannot draw. */
export function missingLetters(message) {
  return [...String(message).normalize('NFD')].filter(
    (char) => !glyphs.has(char) && !MARKS[char] && char !== CEDILLA && char !== '\n',
  );
}

export function drawText(surface, message, x, y, paint) {
  for (const { char, columns, marks } of letters(message)) {
    columns.forEach((bits, column) => {
      for (let row = 0; row < 8; row++) if (bits & (1 << row)) surface.set(x + column, y + row, paint);
    });
    const middle = Math.floor(columns.length / 2);
    const top = char === char.toUpperCase() ? -2 : 0;
    for (const mark of marks) {
      if (mark === CEDILLA) surface.set(x + middle, y + 7, paint);
      for (const [column, row] of MARKS[mark] ?? []) surface.set(x + middle + column - 2, y + top + row, paint);
    }
    x += columns.length + 1;
  }
}

/** Break a message into lines no wider than maxWidth pixels. */
export function wrapText(message, maxWidth) {
  const lines = [];
  for (const paragraph of String(message).split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (line && textWidth(longer) > maxWidth) {
        lines.push(line);
        line = word;
      } else line = longer;
    }
    lines.push(line);
  }
  return lines;
}
