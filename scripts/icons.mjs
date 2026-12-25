// Copies the app's icons into src/components/icons.ts. Run it when icons.rs changes:
//   node scripts/icons.mjs "../Armourless/crates/glass/src/icons.rs"
import { readFileSync, writeFileSync } from 'node:fs';

const source = readFileSync(process.argv[2], 'utf8').replace(/\\\r?\n\s*/g, '');
const texts = Object.fromEntries([...source.matchAll(/const (\w+): &str = "([^"]*)"/g)].map((m) => [m[1], m[2]]));
const skip = new Set([]);
const icons = {};
for (const [, name, body] of source.matchAll(/pub const (\w+): Icon = Icon \{([\s\S]*?)\};/g)) {
  if (skip.has(name)) continue;
  const text = (key) => {
    const m = new RegExp(`${key}: (?:"([^"]*)"|(\\w+))`).exec(body);
    return m[1] ?? texts[m[2]];
  };
  const pen = /pen: \(([\d.]+), ([\d.]+)\)/.exec(body);
  icons[name.toLowerCase()] = [text('fill'), text('line'), +pen[1], +pen[2]];
}
const lines = Object.entries(icons).map(([n, i]) => `  ${n}: ${JSON.stringify(i)},`);
writeFileSync(
  new URL('../src/components/icons.ts', import.meta.url),
  `/** Made by scripts/icons.mjs from the app's icons.rs. Do not edit.\n *  Fill, line, pen around the fill, pen of the line, on a 24 x 24 grid. */\nexport const ICONS = {\n${lines.join('\n')}\n} as const satisfies Record<string, readonly [string, string, number, number]>;\n\nexport type IconName = keyof typeof ICONS;\n\nexport function svg(name: IconName, size = 24) {\n  const [fill, line, edge, pen] = ICONS[name];\n  return (\n    \`<svg viewBox="0 0 24 24" width="\${size}" height="\${size}" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">\` +\n    (fill && \`<path d="\${fill}" fill="currentColor" stroke-width="\${edge}"/>\`) +\n    (line && \`<path d="\${line}" fill="none" stroke-width="\${pen}"/>\`) +\n    '</svg>'\n  );\n}\n`,
);
console.log(Object.keys(icons).length, 'icons:', Object.keys(icons).join(' '));
