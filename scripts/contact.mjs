// 把一组抠好的图标拼成检查图：奇数格白底、偶数格深色底，方便看边缘
// 用法：node scripts/contact.mjs <前缀> <输出路径>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [prefix, out] = process.argv.slice(2);
const dir = path.join(ROOT, 'public', 'icons');
const files = fs.readdirSync(dir).filter((f) => f.startsWith(prefix + '-')).sort();
const cell = 240, cols = 4;
const tiles = await Promise.all(files.map(async (f, i) => ({
  input: await sharp(path.join(dir, f)).resize(cell, cell).flatten({ background: i % 2 ? '#2a2b32' : '#ffffff' }).png().toBuffer(),
  left: (i % cols) * cell,
  top: Math.floor(i / cols) * cell,
})));
await sharp({ create: { width: cols * cell, height: Math.ceil(files.length / cols) * cell, channels: 3, background: '#fff' } })
  .composite(tiles).jpeg({ quality: 88 }).toFile(out);
console.log(`${files.length} 个 → ${out}`);
