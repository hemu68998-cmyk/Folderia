// 本次新增组图的裁切、边缘修整和清单登记。重复运行不改变已有编号。
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';

const source = 'source/pastel-check.jpg';
if (process.argv[2]) await writeFile(source, await readFile(process.argv[2]));

// 使用同组首枚图标的真实轮廓，去掉浅色图标顶部连到白底的区域。
const template = await sharp('public/icons/polka-01.png').extractChannel('alpha').raw().toBuffer();
for (let i = 1; i <= 45; i++) {
  const file = `public/icons/polka-${String(i).padStart(2, '0')}.png`;
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // 只清理顶部轮廓，保留每枚原来的主体、底部圆角和图案。
  for (let y = 0; y < 400; y++) {
    for (let x = 0; x < info.width; x++) {
      const p = y * info.width + x;
      data[p * 4 + 3] = Math.min(data[p * 4 + 3], template[p]);
    }
  }
  const output = await sharp(data, { raw: info }).png().toBuffer();
  await writeFile(file, output);
}

// 海报中每个文件夹的位置；不包含窗口、标题和底部说明。
const xs = [61, 261, 462], ys = [451, 652, 853, 1055];
const included = [];
for (let row = 0; row < 4; row++) {
  for (let col = 0; col < 3; col++) {
    const n = row * 3 + col + 1;
    const w = col === 2 ? 173 : 176, h = 151;
    const rgb = await sharp(source)
      .extract({ left: xs[col], top: ys[row], width: w, height: h })
      .removeAlpha().raw().toBuffer();
    // 路径沿原图文件夹外边缘：后片标签页和圆角主体。
    const matte = Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <path fill="white" d="M1 28 Q1 1 27 1 H60 Q71 1 83 11 L94 17 H${w - 24} Q${w - 1} 17 ${w - 1} 40 V${h - 23} Q${w - 1} ${h - 1} ${w - 24} ${h - 1} H24 Q1 ${h - 1} 1 ${h - 24} Z"/>
    </svg>`);
    const alpha = await sharp(matte).resize(w * 4, h * 4).extractChannel('alpha').raw().toBuffer();
    const color = await sharp(rgb, { raw: { width: w, height: h, channels: 3 } })
      .resize(w * 4, h * 4, { kernel: 'lanczos3' }).sharpen({ sigma: 1, m1: 0, m2: 1.5 }).raw().toBuffer();
    const icon = await sharp(color, { raw: { width: w * 4, height: h * 4, channels: 3 } })
      .joinChannel(alpha, { raw: { width: w * 4, height: h * 4, channels: 1 } })
      .resize(880, Math.round(880 * h / w)).png().toBuffer();
    await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#00000000' } })
      .composite([{ input: icon, gravity: 'center' }]).png()
      .toFile(`public/icons/pastel-check-${String(n).padStart(2, '0')}.png`);
    included.push(n);
  }
}

const collections = JSON.parse(await readFile('data/collections.json', 'utf8'));
const icons = JSON.parse(await readFile('data/icons.json', 'utf8'));
const groups = [
  { slug: 'polka', name: '彩色波点', description: '大小波点和跳色搭配，给文件夹添一点俏皮。', count: 45, tags: ['波点', '彩色'] },
  { slug: 'solid', name: '柔和纯色', description: '十四种柔和纯色，简单搭配，也方便按颜色整理。', count: 14, tags: ['纯色', '简约'] },
  { slug: 'pastel-check', name: '糖果格纹', description: '柔和的格纹、条纹与波点，像一盒糖果。', numbers: included, tags: ['格纹', '彩色'], author: '' },
];
for (const group of groups) {
  if (!collections.some(c => c.slug === group.slug)) {
    collections.push({ slug: group.slug, name: group.name, description: group.description, createdAt: '2026-11-26' });
  }
  for (const n of group.numbers ?? Array.from({ length: group.count }, (_, i) => i + 1)) {
    const slug = `${group.slug}-${String(n).padStart(2, '0')}`;
    if (!icons.some(i => i.slug === slug)) {
      icons.push({ slug, name: `${group.name} ${String(n).padStart(2, '0')}`, tags: group.tags,
        author: group.author ?? '待补充', collection: group.slug, createdAt: '2026-11-26' });
    }
  }
}
for (const icon of icons) {
  if (icon.collection === 'pastel-check') icon.author = '';
}
await writeFile('data/collections.json', JSON.stringify(collections, null, 2) + '\n');
await writeFile('data/icons.json', '[\n' + icons.map(i => '  ' + JSON.stringify(i)).join(',\n') + '\n]\n');
console.log(`已登记 ${icons.length} 个图标、${collections.length} 个合集；新格纹 ${included.length} 个。`);
