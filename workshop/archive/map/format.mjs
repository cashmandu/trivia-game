// Writes stage.json the way Garret lays it out: one line per wall, thing, spot.
const one = (v) => Array.isArray(v) ? `[${v.map(one).join(', ')}]`
  : v && typeof v === 'object' ? `{${Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => `${JSON.stringify(k)}: ${one(x)}`).join(', ')}}` : JSON.stringify(v);
export function formatStage(stage) {
  const rooms = Object.entries(stage.rooms).map(([name, room]) => {
    const parts = Object.entries(room).map(([key, v]) => {
      const k = `      ${JSON.stringify(key)}: `;
      if (Array.isArray(v)) return `${k}[\n${v.map((x) => `        ${one(x)}`).join(',\n')}\n      ]`;
      if (v && typeof v === 'object') return `${k}{\n${Object.entries(v).map(([n, x]) => `        ${JSON.stringify(n)}: ${one(x)}`).join(',\n')}\n      }`;
      return k + JSON.stringify(v);
    });
    return `    ${JSON.stringify(name)}: {\n${parts.join(',\n')}\n    }`;
  });
  return `{\n  "rooms": {\n${rooms.join(',\n')}\n  }\n}\n`;
}
