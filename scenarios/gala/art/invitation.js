// The clue: a watch melting over a branch. 128 x 96, shown at its real size.

export const size = [128, 96];

export function draw(surface) {
  surface.fill('#e8b86a');
  surface.rect(0, 0, 128, 40, '#7fa6b8');
  surface.rect(0, 28, 128, 12, '#c9c08e');
  surface.polygon([[78, 40], [92, 27], [104, 32], [128, 24], [128, 44], [78, 44]], '#a8663a');
  surface.rect(0, 40, 128, 2, '#4f7f94');
  surface.rect(0, 62, 128, 34, '#a8663a');
  surface.rect(0, 62, 128, 2, '#815f46');

  // Dead tree with one long branch.
  surface.polygon([[16, 86], [19, 30], [25, 30], [30, 86]], '#4a3428');
  surface.polygon([[20, 34], [104, 27], [112, 29], [104, 32], [22, 42]], '#4a3428');
  surface.line(20, 34, 104, 27, '#815f46');
  surface.line(19, 30, 12, 16, '#4a3428');
  surface.line(24, 30, 30, 14, '#4a3428');

  // The watch folds over the branch and drips off its lower edge.
  const melt = (grow, paint) => {
    surface.polygon(
      [
        [50 - grow, 28 - grow], [62, 22 - grow], [80, 23 - grow], [90 + grow, 29 - grow], [92 + grow, 50],
        [88 + grow, 62 + grow], [82, 64 + grow], [77, 76 + grow], [71, 78 + grow], [68, 66 + grow],
        [58, 63 + grow], [50 - grow, 52 + grow],
      ],
      paint,
    );
  };
  melt(3, '#0b0b12');
  melt(2, '#ffc532');
  melt(-1, '#eaf0ee');
  surface.line(52, 32, 88, 31, '#aebcc0');

  // Numerals slide downhill with the face.
  for (const [x, y] of [[70, 26], [81, 28], [86, 38], [85, 50], [79, 60], [73, 71], [61, 58], [54, 48], [54, 37], [61, 28]]) {
    surface.rect(x, y, 2, 3, '#0b2848');
  }
  surface.line(70, 43, 60, 36, '#0b0b12');
  surface.line(70, 43, 74, 60, '#0b0b12');
  surface.line(71, 43, 75, 60, '#0b0b12');
  surface.rect(69, 42, 3, 3, '#8a081c');
  surface.ellipse(73, 85, 4, 2, '#eaf0ee'); // the drip
}
