// How the scripts in this folder write into Lot 13. They start from the files as they were in BASE, so they can run again and again.
// In stage.json they only touch the lines of the things they make, so that the rest stays as people wrote it.
import { execFileSync } from 'node:child_process'; import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const BASE = '861fd9f'; const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url)); export const LOT = `${ROOT}scenarios/lot-13/`;
/** A file of Lot 13 as it was before any of this. */
export const before = (path) => JSON.parse(execFileSync('git', ['show', `${BASE}:scenarios/lot-13/${path}`], { cwd: ROOT, maxBuffer: 1 << 28 }));
const tidy = (v, places) => (typeof v === 'number' ? Number(v.toFixed(places)) || 0 : Array.isArray(v) ? v.map((w) => tidy(w, places)) : v);
/** Writes a model, one part on each line. places: how many decimals its points have. */
export function saveModel(name, about, size, parts, places = 3) {
  const text = `{\n  "about": ${JSON.stringify(about)},\n  "size": ${JSON.stringify(tidy(size, 3))},\n  "parts": [\n${parts.map((p) => `    ${JSON.stringify(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, tidy(v, places)])))}`).join(',\n')}\n  ]\n}\n`;
  writeFileSync(`${LOT}models/${name}.json`, text); console.log(name, parts.length, 'parts', (text.length / 1024).toFixed(0), 'KB');
}
export const dropModel = (name) => { const file = `${LOT}models/${name}.json`; if (existsSync(file)) rmSync(file); };
const written = (id, def) => { const line = `        ${JSON.stringify(id)}: ${JSON.stringify(def)}`; return line.length < 190 ? line : `        ${JSON.stringify(id)}: {\n${Object.entries(def).map(([k, v]) => `          ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n        }`; };
/** Puts things into a room, or takes them out where the value is null. The ones that were there keep their place in the file. */
export function putThings(room, things) {
  const file = `${LOT}stage.json`; const lines = readFileSync(file, 'utf8').split('\n'); const start = lines.indexOf('      "things": {', lines.indexOf(`    "${room}": {`)); const end = lines.findIndex((l, i) => i > start && /^      \}/.test(l));
  const entries = new Map(); let id = null; for (const line of lines.slice(start + 1, end)) { const m = /^        ("(?:[^"\\]|\\.)*"): \{/.exec(line); if (m) entries.set((id = JSON.parse(m[1])), []); entries.get(id).push(line); }
  const texts = new Map([...entries].map(([k, v]) => [k, v.join('\n').replace(/,$/, '')])); for (const [k, def] of Object.entries(things)) if (def) texts.set(k, written(k, JSON.parse(JSON.stringify(def)))); else texts.delete(k);
  writeFileSync(file, [...lines.slice(0, start + 1), [...texts.values()].join(',\n'), ...lines.slice(end)].join('\n')); console.log(room, Object.keys(things).length, 'things written');
}
