// 首次准备原图：
// node scripts/import-folder6-and-extra.mjs --prepare <文件夹6> <美食截图> <胶卷截图>
// 只抠图检查：
// node scripts/import-folder6-and-extra.mjs --cut-only
// 提取并登记：
// node scripts/import-folder6-and-extra.mjs
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const groups = [
  {
    slug: 'pink-dolls',
    name: '粉色玩偶',
    description: '六个粉色文件夹和六只小玩偶，把桌面变得软乎乎。',
    count: 6,
    source: 'source/pink-dolls.jpg',
    tol: 28,
    shadow: 0,
    tags: ['粉色', '玩偶', '可爱'],
  },
  {
    slug: 'food-folders',
    name: '美食时刻',
    description: '汉堡、薯条、炸鸡和包子，把喜欢的食物摆进文件夹。',
    count: 9,
    source: 'source/food-folders.png',
    tol: 26,
    shadow: 0,
    tags: ['美食', '彩色'],
  },
  {
    slug: 'film-rolls',
    name: '胶卷记忆',
    description: 'Kodak 与 Fujifilm 的经典胶卷，把照片和回忆收好。',
    count: 4,
    source: 'source/film-rolls.png',
    tol: 30,
    shadow: 0,
    tags: ['胶卷', '摄影', '复古'],
  },
];

if (process.argv[2] === '--prepare') {
  for (const [i, group] of groups.entries()) {
    const input = process.argv[i + 3];
    if (!input) throw new Error('请提供三张组图路径');
    await writeFile(group.source, await readFile(input));
    const meta = await sharp(group.source).metadata();
    await sharp(group.source)
      .resize({ width: 1000, withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toFile(`/tmp/kitty_ref/${group.slug}-source.jpg`);
    console.log(`${group.slug}: ${meta.width}×${meta.height}`);
  }
  process.exit(0);
}

for (const group of groups) {
  const output = execFileSync(
    process.execPath,
    [
      'scripts/cutout.mjs',
      group.source,
      group.slug,
      '--tol',
      String(group.tol),
      '--shadow',
      String(group.shadow),
    ],
    { encoding: 'utf8' },
  );
  console.log(output);
  const count = Number(output.match(/共 (\d+) 个图标/)?.[1]);
  if (count !== group.count) {
    throw new Error(`${group.name}提取数量为 ${count}，预期 ${group.count}，先检查输出，尚未登记数据。`);
  }
  execFileSync(
    process.execPath,
    ['scripts/contact.mjs', group.slug, `/tmp/kitty_ref/${group.slug}-contact.jpg`],
    { stdio: 'inherit' },
  );
}

if (process.argv.includes('--cut-only')) process.exit(0);

const icons = JSON.parse(await readFile('data/icons.json', 'utf8'));
const collections = JSON.parse(await readFile('data/collections.json', 'utf8'));

for (const group of groups) {
  if (!collections.some((collection) => collection.slug === group.slug)) {
    collections.push({
      slug: group.slug,
      name: group.name,
      description: group.description,
      createdAt: '2026-11-26',
    });
  }
  for (let n = 1; n <= group.count; n++) {
    const slug = `${group.slug}-${String(n).padStart(2, '0')}`;
    const meta = await sharp(`public/icons/${slug}.png`).metadata();
    if (meta.width !== 1024 || meta.height !== 1024 || !meta.hasAlpha) {
      throw new Error(`PNG格式错误：${slug}`);
    }
    if (!icons.some((icon) => icon.slug === slug)) {
      icons.push({
        slug,
        name: `${group.name} ${String(n).padStart(2, '0')}`,
        tags: group.tags,
        author: '',
        collection: group.slug,
        createdAt: '2026-11-26',
      });
    }
  }
}

await writeFile('data/icons.json', `[
${icons.map((icon) => `  ${JSON.stringify(icon)}`).join(',\n')}
]\n`);
await writeFile('data/collections.json', `${JSON.stringify(collections, null, 2)}\n`);
console.log(`全站 ${icons.length} 个图标、${collections.length} 个合集。`);
