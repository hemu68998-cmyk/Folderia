import sharp from 'sharp';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';

const group = {
  slug: 'color-textures',
  name: '色彩材质',
  description: '柔和配色、动物纹理和复古材质，一套适合整理不同文件的质感文件夹。',
  tags: ['材质', '彩色', '简约'],
};

const sheets = [
  {
    file: '/Users/hemu/Desktop/55.jpg',
    crops: [
      [135, 255, 300, 225], [455, 255, 300, 225], [775, 255, 300, 225],
      [135, 610, 300, 225], [455, 610, 300, 225], [775, 610, 300, 225],
      [135, 965, 300, 225], [455, 965, 300, 225], [775, 965, 300, 225],
    ],
  },
  {
    file: '/Users/hemu/Desktop/44.png',
    crops: [
      [70, 370, 500, 390], [580, 370, 500, 390],
      [70, 865, 500, 390], [580, 865, 500, 390],
      [50, 1360, 520, 390], [570, 1360, 530, 390],
    ],
  },
  {
    file: '/Users/hemu/Desktop/33.png',
    crops: [
      [60, 260, 500, 380], [570, 500, 500, 380],
      [60, 875, 500, 410], [550, 1360, 500, 410],
    ],
  },
  {
    file: '/Users/hemu/Desktop/22.jpg',
    crops: [
      [55, 145, 305, 245], [375, 145, 305, 245],
      [55, 445, 305, 245], [375, 445, 305, 245],
      [210, 720, 315, 245],
    ],
  },
  {
    file: '/Users/hemu/Desktop/11.jpg',
    crops: [
      [55, 115, 285, 205], [380, 115, 300, 205],
      [55, 355, 300, 205], [375, 355, 305, 205],
    ],
  },
];

const cutOnly = process.argv.includes('--cut-only');
const rawDir = 'source/color-textures-raw';
await mkdir(rawDir, { recursive: true });

let index = 1;
for (const sheet of sheets) {
  for (const crop of sheet.crops) {
    const n = String(index).padStart(2, '0');
    const raw = `${rawDir}/${n}.png`;
    await sharp(sheet.file).extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] }).png().toFile(raw);
    const w = crop[2], h = crop[3];
    const matte = Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <path fill="white" d="M2 30 Q2 2 30 2 H${Math.round(w * 0.25)} Q${Math.round(w * 0.31)} 2 ${Math.round(w * 0.37)} 12 L${Math.round(w * 0.44)} 24 H${w - 28} Q${w - 2} 24 ${w - 2} 48 V${h - 26} Q${w - 2} ${h - 2} ${w - 28} ${h - 2} H28 Q2 ${h - 2} 2 ${h - 28} Z"/>
    </svg>`);
    const alpha = await sharp(matte).resize(w * 4, h * 4).extractChannel('alpha').raw().toBuffer();
    const color = await sharp(raw).removeAlpha().resize(w * 4, h * 4, { kernel: 'lanczos3' }).sharpen({ sigma: 1, m1: 0, m2: 1.5 }).raw().toBuffer();
    const icon = await sharp(color, { raw: { width: w * 4, height: h * 4, channels: 3 } })
      .joinChannel(alpha, { raw: { width: w * 4, height: h * 4, channels: 1 } })
      .resize(880, Math.round(880 * h / w), { kernel: 'lanczos3' })
      .png()
      .toBuffer();
    await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#00000000' } })
      .composite([{ input: icon, gravity: 'center' }])
      .png()
      .toFile(`public/icons/${group.slug}-${n}.png`);
    index++;
  }
}

if (cutOnly) process.exit(0);

const icons = JSON.parse(await readFile('data/icons.json', 'utf8'));
const collections = JSON.parse(await readFile('data/collections.json', 'utf8'));
if (!collections.some((item) => item.slug === group.slug)) {
  collections.push({ ...group, createdAt: '2026-11-26' });
}
for (let i = 1; i < index; i++) {
  const n = String(i).padStart(2, '0');
  icons.push({
    slug: `${group.slug}-${n}`,
    name: `${group.name} ${n}`,
    tags: group.tags,
    collection: group.slug,
    createdAt: '2026-11-26',
  });
}
await writeFile('data/icons.json', '[\n' + icons.map((item) => `  ${JSON.stringify(item)}`).join(',\n') + '\n]\n');
await writeFile('data/collections.json', JSON.stringify(collections, null, 2) + '\n');
console.log(`已加入 ${index - 1} 个图标：${group.name}`);
