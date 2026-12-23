// Puts a Surface on a canvas at a whole-number size, so every game pixel is
// the same number of real pixels, with black bars around it when needed.

export class Screen {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
  }

  show(surface) {
    const { canvas, context } = this;
    if (canvas.width !== surface.width || canvas.height !== surface.height) {
      canvas.width = surface.width;
      canvas.height = surface.height;
    }
    this.fit();
    const bytes = new Uint8ClampedArray(surface.pixels.buffer);
    context.putImageData(new ImageData(bytes, surface.width, surface.height), 0, 0);
  }

  fit() {
    const { canvas } = this;
    const { clientWidth, clientHeight } = canvas.parentElement;
    const density = window.devicePixelRatio || 1;
    const scale = Math.max(
      1,
      Math.floor(Math.min((clientWidth * density) / canvas.width, (clientHeight * density) / canvas.height)),
    );
    canvas.style.width = `${(canvas.width * scale) / density}px`;
    canvas.style.height = `${(canvas.height * scale) / density}px`;
  }

  /** Mouse position in game pixels. */
  point(event) {
    const box = this.canvas.getBoundingClientRect();
    return {
      x: Math.floor(((event.clientX - box.left) / box.width) * this.canvas.width),
      y: Math.floor(((event.clientY - box.top) / box.height) * this.canvas.height),
    };
  }
}
