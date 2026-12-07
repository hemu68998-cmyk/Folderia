// 桌面上每个文件夹是一组单张图标：每张图抠成一个 PNG，整个文件夹作为一个合集
// 只抠图检查：node scripts/import-desktop-folders.mjs --cut-only
// 抠图并登记：node scripts/import-desktop-folders.mjs
import sharp from 'sharp';
import { copyFile, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const groups = [
  { dir: '森贝儿', slug: 'sylvanian', name: '森贝儿', description: '穿着小裙子、戴着小帽子的森贝儿宝宝，趴在粉色波点文件夹上。', tol: 20, shadow: 0, tags: ['森贝儿', '粉色', '可爱'] },
  { dir: '立体三丽鸥', slug: 'sanrio-3d', name: '立体三丽鸥', description: 'Kitty、布丁狗、酷洛米和大耳狗，软软的立体小脸做成文件夹。', tol: 16, shadow: 0, single: true, tags: ['三丽鸥', '立体', '可爱'] },
  { dir: '夏日甜品', slug: 'summer-desserts', name: '夏日甜品', description: '刨冰、布丁、汽水和柠檬，半透明的夏天甜品文件夹。', tol: 10, shadow: 0, tags: ['甜品', '夏天', '清新'] },
];

for (const group of groups) {
  const dir = `/Users/hemu/Desktop/${group.dir}`;
  group.files = (await readdir(dir)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
  for (const [i, file] of group.files.entries()) {
    const n = String(i + 1).padStart(2, '0');
    const ext = file.split('.').pop().toLowerCase();
    const source = `source/${group.slug}-${n}.${ext}`;
    await copyFile(`${dir}/${file}`, source);
    // 浅色文件夹贴着白底时，默认容差会把主体也当成背景，依次调小容差直到只识别出 1 个
    let output = '';
    for (const tol of [group.tol, 12, 8, 5, 3]) {
      if (tol > group.tol) continue;
      output = execFileSync(process.execPath, ['scripts/cutout.mjs', source, `${group.slug}-tmp`,
        '--tol', String(tol), '--shadow', String(group.shadow), ...(group.single ? ['--single'] : [])], { encoding: 'utf8' });
      if (/共 1 个图标/.test(output)) {
        if (tol !== group.tol) console.log(`${file} 改用 --tol ${tol}`);
        break;
      }
    }
    if (!/共 1 个图标/.test(output)) {
      throw new Error(`${group.name} ${file} 识别结果不是 1 个图标，尚未登记数据：\n${output}`);
    }
    await rename(`public/icons/${group.slug}-tmp-01.png`, `public/icons/${group.slug}-${n}.png`);
    // 重试时识别出多个区域会留下 tmp-02 之类的文件，一并清掉
    for (const f of await readdir('public/icons')) {
      if (f.startsWith(`${group.slug}-tmp-`)) await unlink(`public/icons/${f}`);
    }
  }
  console.log(`${group.name}：${group.files.length} 个`);
  execFileSync(process.execPath, ['scripts/contact.mjs', group.slug, `/tmp/kitty_ref/${group.slug}-contact.jpg`], { stdio: 'inherit' });
}
if (process.argv.includes('--cut-only')) process.exit(0);

const icons = JSON.parse(await readFile('data/icons.json', 'utf8'));
const collections = JSON.parse(await readFile('data/collections.json', 'utf8'));
for (const group of groups) {
  if (!collections.some((c) => c.slug === group.slug)) {
    const { slug, name, description } = group;
    collections.push({ slug, name, description, createdAt: '2026-11-26' });
  }
  for (let i = 1; i <= group.files.length; i++) {
    const slug = `${group.slug}-${String(i).padStart(2, '0')}`;
    const meta = await sharp(`public/icons/${slug}.png`).metadata();
    if (meta.width !== 1024 || meta.height !== 1024 || !meta.hasAlpha) throw new Error(`PNG格式错误：${slug}`);
    if (!icons.some((icon) => icon.slug === slug)) {
      icons.push({ slug, name: `${group.name} ${String(i).padStart(2, '0')}`, tags: group.tags,
        author: '', collection: group.slug, createdAt: '2026-11-26' });
    }
  }
}
await writeFile('data/icons.json', '[\n' + icons.map((i) => '  ' + JSON.stringify(i)).join(',\n') + '\n]\n');
await writeFile('data/collections.json', JSON.stringify(collections, null, 2) + '\n');
console.log(`全站 ${icons.length} 个图标、${collections.length} 个合集。`);
