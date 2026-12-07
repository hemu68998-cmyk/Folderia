// 首次：node scripts/import-extra-collections.mjs --prepare <三张组图路径>
// 导入：node scripts/import-extra-collections.mjs
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const groups = [
  { slug: 'buldak', name: '火鸡面', description: '奶油粉、经典黑、双倍辣、芝士黄和青柠紫，五种口味装进文件夹。', count: 5, tol: 36, shadow: 24, tags: ['美食', '彩色'] },
  { slug: 'pixel-girls', name: '像素女孩', description: '四个像素小女孩，搭配柔和底色和小波点。', count: 4, tol: 30, shadow: 14, tags: ['像素', '可爱'] },
  { slug: 'pastel-friends', name: '奶油小日常', description: '小熊表情、糖果条纹、小波点和四叶草，柔和配色的一整套。', count: 20, tol: 12, shadow: 0, tags: ['可爱', '奶油色'] },
];
if (process.argv[2] === '--prepare') {
  for (const [i, group] of groups.entries()) {
    const input = process.argv[i + 3];
    if (!input) throw new Error('请提供三张组图路径');
    await writeFile(`source/${group.slug}.png`, await readFile(input));
    const meta = await sharp(`source/${group.slug}.png`).metadata();
    await sharp(`source/${group.slug}.png`).resize({ width: 1000, withoutEnlargement: true })
      .jpeg({ quality: 85 }).toFile(`/tmp/kitty_ref/${group.slug}-source.jpg`);
    console.log(group.slug, meta.width, meta.height);
  }
  process.exit(0);
}

for (const group of groups) {
  const output = execFileSync(process.execPath, ['scripts/cutout.mjs', `source/${group.slug}.png`, group.slug,
    '--tol', String(group.tol), '--shadow', String(group.shadow)], { encoding: 'utf8' });
  console.log(output);
  if (Number(output.match(/共 (\d+) 个图标/)?.[1]) !== group.count) {
    throw new Error(`${group.name}提取数量不符，先检查输出，尚未登记数据。`);
  }
  execFileSync(process.execPath, ['scripts/contact.mjs', group.slug, `/tmp/kitty_ref/${group.slug}-contact.jpg`], { stdio: 'inherit' });
}
if (process.argv.includes('--cut-only')) process.exit(0);
const icons = JSON.parse(await readFile('data/icons.json', 'utf8'));
const collections = JSON.parse(await readFile('data/collections.json', 'utf8'));
for (const group of groups) {
  if (!collections.some(c => c.slug === group.slug)) {
    const { slug, name, description } = group;
    collections.push({ slug, name, description, createdAt: '2026-11-26' });
  }
  for (let n = 1; n <= group.count; n++) {
    const slug = `${group.slug}-${String(n).padStart(2, '0')}`;
    const meta = await sharp(`public/icons/${slug}.png`).metadata();
    if (meta.width !== 1024 || meta.height !== 1024 || !meta.hasAlpha) throw new Error(`PNG格式错误：${slug}`);
    if (!icons.some(i => i.slug === slug)) {
      icons.push({ slug, name: `${group.name} ${String(n).padStart(2, '0')}`, tags: group.tags,
        author: '', collection: group.slug, createdAt: '2026-11-26' });
    }
  }
}
await writeFile('data/icons.json', '[\n' + icons.map(i => '  ' + JSON.stringify(i)).join(',\n') + '\n]\n');
await writeFile('data/collections.json', JSON.stringify(collections, null, 2) + '\n');
console.log(`全站 ${icons.length} 个图标、${collections.length} 个合集。`);
