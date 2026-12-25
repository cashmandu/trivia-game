// Saves an svg as a png one and a half times its size:
//   NODE_PATH=$(npm root -g) node picture.cjs <file.svg> <file.png> [folder with jost.css and its woff2 files]
// Without that folder the letters are in whichever font of the svg's list this computer has.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const [from, to, font] = process.argv.slice(2);
  const css = font ? fs.readFileSync(path.join(font, 'jost.css'), 'utf8').replace(/url\(([^)]+)\)/g, (_, u) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(font, path.basename(u))).toString('base64')})`) : '';
  const svg = fs.readFileSync(from, 'utf8'); const [, , width, height] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: Math.round(width), height: Math.round(height) }, deviceScaleFactor: 1.5 });
  await page.setContent(`<style>${css}*{margin:0}svg{display:block}</style>${svg}`); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  await page.screenshot({ path: to }); await browser.close();
})();
