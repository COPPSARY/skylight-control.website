// Puts pictures from .shots side by side:  node scripts/sheet.mjs out.png a b c d
import sharp from 'sharp';
const [out, ...names] = process.argv.slice(2);
const wide = Number(process.env.W ?? 960);
const all = await Promise.all(names.map((n) => sharp(`.shots/${n}.png`).resize({ width: wide }).toBuffer({ resolveWithObject: true })));
const cols = Number(process.env.COLS ?? 2);
const high = Math.max(...all.map((a) => a.info.height));
await sharp({ create: { width: wide * cols, height: high * Math.ceil(all.length / cols), channels: 3, background: '#000' } })
  .composite(all.map((a, i) => ({ input: a.data, left: (i % cols) * wide, top: Math.floor(i / cols) * high }))).png().toFile(`.shots/${out}`);
