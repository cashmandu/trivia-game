// npm start: serves the game at http://localhost:8080 for this computer only.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { ROOT, scenarioNames } from './scenario-files.js';

const PORT = Number(process.env.PORT ?? 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

createServer(async (request, response) => {
  const reply = (status, type, body) => {
    response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
    response.end(body);
  };
  try {
    let path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    // The list of scenarios is read from the folders, so nobody maintains one.
    if (path === '/scenarios/index.json') return reply(200, TYPES['.json'], JSON.stringify(scenarioNames()));
    if (path === '/') path = '/index.html';
    const file = normalize(join(ROOT, path));
    const type = TYPES[extname(file)];
    if (!file.startsWith(ROOT) || !type || file.slice(ROOT.length).split(sep).some((part) => part.startsWith('.'))) {
      return reply(404, 'text/plain', 'Not found');
    }
    reply(200, type, await readFile(file));
  } catch (error) {
    if (error.code === 'ENOENT') return reply(404, 'text/plain', 'Not found');
    console.error(error.message);
    reply(500, 'text/plain', 'Could not read it'); // the page tries again
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Play:    http://localhost:${PORT}`);
  console.log(`Preview: http://localhost:${PORT}/tools/preview.html`);
});
