// Brass sunflower, seen face on so the "spin" and "throw" moves can turn it.

export const size = [60, 60];

export function draw(surface) {
  const petals = 14;
  for (const [reach, half, paint] of [[29, 0.2, '#815f46'], [27, 0.15, '#ffc532']]) {
    for (let i = 0; i < petals; i++) {
      const angle = (i / petals) * Math.PI * 2;
      const point = (turn, distance) => [30 + Math.cos(angle + turn) * distance, 30 + Math.sin(angle + turn) * distance];
      surface.polygon([point(0, 8), point(-half, 19), point(0, reach), point(half, 19)], paint);
    }
  }
  surface.ellipse(30, 30, 12, 12, '#4a3428');
  surface.ellipse(30, 30, 10, 10, '#815f46');
  for (let y = 22; y < 39; y += 3) {
    for (let x = 22 + (y % 2); x < 39; x += 3) {
      if (Math.hypot(x - 30, y - 30) < 9) surface.set(x, y, '#4a3428');
    }
  }
  surface.rect(24, 22, 4, 2, '#eae1c6');
}
