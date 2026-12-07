// 毛茸茸：毛茸茸2、毛茸茸1 两张单图在前，再接毛茸茸.png 里的 8 个；未命名文件夹里的 5 张单图另成一个合集
// 只抠图检查：node scripts/import-fluffy-jelly.mjs --cut-only
// 抠图并登记：node scripts/import-fluffy-jelly.mjs
import sharp from 'sharp';
import { copyFile, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const D = '/Users/hemu/Desktop';
const jelly = (await readdir(`${D}/未命名文件夹`)).filter((f) => /\.jpe?g$/i.test(f)).sort();
const groups = [
  {
    slug: 'fluffy', name: '毛茸茸', description: '小鹿、豹纹、斑马和奶牛纹，摸起来软乎乎的毛绒文件夹。', tags: ['毛绒', '动物纹'],
    sources: [
      { file: `${D}/毛茸茸2.png`, count: 1 },
      { file: `${D}/毛茸茸1.png`, count: 1 },
      // 组图里有白色绒毛贴着白底（斑点狗那枚），主体按圆角矩形补全，边缘才不会被啃掉
      { file: `${D}/毛茸茸.png`, count: 8, opts: ['--tol', '14', '--rect'] },
    ],
  },
  {
    slug: 'puffy-jelly', name: '果冻气垫', description: '紫、黄、蓝、绿、粉五种亮色，鼓鼓的像充了气的果冻。', tags: ['彩色', '立体'],
    sources: jelly.map((f) => ({ file: `${D}/未命名文件夹/${f}`, count: 1 })),
  },
];

for (const group of groups) {
  let n = 0;
  for (const [i, src] of group.sources.entries()) {
    const ext = src.file.split('.').pop().toLowerCase();
    const source = `source/${group.slug}-src-${String(i + 1).padStart(2, '0')}.${ext}`;
    await copyFile(src.file, source);
    // 单张图里白边、绒毛会被切成几块，合成一个；组图按数量校验
    // 单独设置的参数放前面：cutout.mjs 只读第一个 --tol
    const output = execFileSync(process.execPath, ['scripts/cutout.mjs', source, `${group.slug}-tmp`, ...(src.opts ?? []),
      '--tol', '24', '--shadow', '0', ...(src.count === 1 ? ['--single'] : [])], { encoding: 'utf8' });
    const found = Number(output.match(/共 (\d+) 个图标/)?.[1]);
    if (found !== src.count) throw new Error(`${src.file} 识别到 ${found} 个，预期 ${src.count} 个，尚未登记数据`);
    for (let k = 1; k <= src.count; k++) {
      n++;
      await rename(`public/icons/${group.slug}-tmp-${String(k).padStart(2, '0')}.png`, `public/icons/${group.slug}-${String(n).padStart(2, '0')}.png`);
    }
    for (const f of await readdir('public/icons')) {
      if (f.startsWith(`${group.slug}-tmp-`)) await unlink(`public/icons/${f}`);
    }
  }
  group.count = n;
  console.log(`${group.name}：${n} 个`);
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
  for (let i = 1; i <= group.count; i++) {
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
