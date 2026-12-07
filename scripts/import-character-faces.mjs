// node scripts/import-character-faces.mjs [组图路径]
// 按原图从左到右、从上到下拆分，重复运行不改变历史图鉴编号。
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const source = 'source/character-faces.jpg';
if (process.argv[2]) await writeFile(source, await readFile(process.argv[2]));
execFileSync(process.execPath, ['scripts/cutout.mjs', source, 'character-faces', '--tol', '30', '--shadow', '0'], { stdio: 'inherit' });

const names = [
  '蓝色小伙伴', '困困小熊', '黄色小鸡', '吐舌小熊',
  '小白海豹', '蓝发害羞脸', '奶黄害羞脸', '白色害羞脸',
  '粉发小星星', '蓝发小星星', '花朵美乐蒂', '粉色小兔',
  '蓝鼻小熊', '粉鼻小熊', '蝴蝶结 Kitty', '奶黄小兔',
  '酷洛米', '蛋黄哥', '大眼青蛙', '布丁狗',
];
const icons = JSON.parse(await readFile('data/icons.json', 'utf8'));
const collections = JSON.parse(await readFile('data/collections.json', 'utf8'));
for (const [i, name] of names.entries()) {
  const slug = `character-faces-${String(i + 1).padStart(2, '0')}`;
  const meta = await sharp(`public/icons/${slug}.png`).metadata();
  if (meta.width !== 1024 || meta.height !== 1024 || !meta.hasAlpha) {
    throw new Error(`图标格式不正确：${slug}`);
  }
  if (!icons.some(icon => icon.slug === slug)) {
    icons.push({ slug, name, tags: ['可爱', '表情'], author: '', collection: 'character-faces', createdAt: '2026-11-26' });
  }
}
if (!collections.some(c => c.slug === 'character-faces')) {
  collections.push({
    slug: 'character-faces',
    name: '可爱伙伴',
    description: '小熊、小兔和熟悉的小伙伴，把喜欢的表情放上桌面。',
    createdAt: '2026-11-26',
  });
}
await writeFile('data/icons.json', '[\n' + icons.map(icon => '  ' + JSON.stringify(icon)).join(',\n') + '\n]\n');
await writeFile('data/collections.json', JSON.stringify(collections, null, 2) + '\n');
console.log(`可爱伙伴：${names.length} 个；全站 ${icons.length} 个图标、${collections.length} 个合集。`);
