// 把一组图标统一成同样的宽度：文件夹上面趴着玩偶、樱桃的那几枚，抠图时按高度限制缩放，
// 文件夹本身就比同组的小一圈。这里按透明边界裁出主体，等比缩放到同一宽度，再放回 1024 画布正中
// 用法：node scripts/normalize-width.mjs <前缀> <宽度>，比如 node scripts/normalize-width.mjs pink-dolls 856
import fs from 'node:fs';
import sharp from 'sharp';

const [prefix, width] = process.argv.slice(2);
const TARGET = Number(width), SIZE = 1024;
const files = fs.readdirSync('public/icons').filter((f) => f.replace(/-\d+\.png$/, '') === prefix).sort();
if (!files.length || !TARGET) throw new Error('用法：node scripts/normalize-width.mjs <前缀> <宽度>');

for (const f of files) {
  const path = `public/icons/${f}`;
  const { data, info } = await sharp(path).extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  let x0 = SIZE, y0 = SIZE, x1 = -1, y1 = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[y * info.width + x] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
  }
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const tw = TARGET, th = Math.round(h * TARGET / w);
  if (th > SIZE - 16) throw new Error(`${f} 缩放后高 ${th}px，超出画布`);
  const body = await sharp(path).extract({ left: x0, top: y0, width: w, height: h })
    .resize(tw, th, { kernel: 'lanczos3' }).png().toBuffer();
  const out = await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: '#00000000' } })
    .composite([{ input: body, gravity: 'center' }]).png().toBuffer();
  fs.writeFileSync(path, out);
  console.log(`${f}  ${w}×${h} → ${tw}×${th}`);
}
