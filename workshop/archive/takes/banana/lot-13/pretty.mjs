import fs from 'node:fs';
export function pretty(value, indent = '', width = 160) {
  const short = JSON.stringify(value);
  if (!value || typeof value !== 'object' || short.length + indent.length < width) return short;
  const inner = `${indent}  `;
  if (Array.isArray(value)) return `[\n${value.map((one) => inner + pretty(one, inner, width)).join(',\n')}\n${indent}]`;
  return `{\n${Object.entries(value).map(([key, one]) => `${inner}${JSON.stringify(key)}: ${pretty(one, inner, width)}`).join(',\n')}\n${indent}}`;
}
/** Write a value into a file, keeping every line that says the same as before the way it was laid out. */
