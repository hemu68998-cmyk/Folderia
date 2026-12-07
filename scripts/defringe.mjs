// 抠图后再清一遍边缘，处理已生成的 public/icons/*.png，可重复运行（原文件会被覆盖，先备份）
// 用法：node scripts/defringe.mjs [--edge 前缀,前缀] [--shrink 前缀:像素] [--flood 前缀,前缀] [--holes 文件名:比例] [--clear 文件名:x0,y0,x1,y1] [--skip 文件名] [--dry]
//   --edge：沿每一行、每一列从外往里看，边缘一圈白边（截图里的白底、浅色描边）后面紧接着就是图标本身的颜色，
//           就把这圈白边去掉。白边超过 EDGE_MAX 像素还没碰到别的颜色，说明是图标本身就是白的（Kitty 的脸），不动
//   --flood：从外面往里泛洪，把连着外面的纯白区域都去掉。抠图时为了补全文件夹把玩偶之间的空隙也填满了，
//           这些空隙就是白底。只用在没有大片纯白主体的合集上，否则白色角色会被整块挖掉
//   --dry：只统计每个图标会去掉多少，不写文件
import fs from 'node:fs';
import sharp from 'sharp';

const args = process.argv.slice(2);
const list = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1].split(',') : []; };
const FLOOD = list('--flood'), EDGE = list('--edge'), DRY = args.includes('--dry');
const EDGE_MAX = 24;

// 截图白底放大锐化后的颜色：很亮、几乎没有颜色
const whiteEdge = (r, g, b) => Math.min(r, g, b) >= 238 && Math.max(r, g, b) - Math.min(r, g, b) <= 10;
const pureWhite = (r, g, b) => Math.min(r, g, b) >= 243 && Math.max(r, g, b) - Math.min(r, g, b) <= 8;

const files = fs.readdirSync('public/icons').filter((f) => f.endsWith('.png'));

// 二值蒙版的方形腐蚀（op=min）/膨胀（op=max），横竖分开做。sharp 的 erode 对单通道图不起作用，这里自己算
function morph(mask, W, H, r, op) {
  const pass = (src, horiz) => {
    const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let v = op === 'min' ? 1 : 0;
        for (let d = -r; d <= r; d++) {
          const nx = horiz ? x + d : x, ny = horiz ? y : y + d;
          const m = nx < 0 || ny < 0 || nx >= W || ny >= H ? 0 : src[ny * W + nx];
          if (op === 'min' ? !m : m) { v = op === 'min' ? 0 : 1; break; }
        }
        out[y * W + x] = v;
      }
    }
    return out;
  };
  return pass(pass(mask, true), false);
}
const pick = (prefixes) => files.filter((f) => prefixes.some((p) => f.replace(/-\d+\.png$/, '') === p));
const jobs = new Map();
for (const f of pick(EDGE)) jobs.set(f, { edge: true });
// --shrink 前缀:像素，整圈均匀往里收。半透明的夏日甜品外圈是一道浅灰玻璃边，
// 颜色和主体渐变相连，按颜色判断会切出横纹，只能整体收边
for (const spec of list('--shrink')) {
  const [prefix, px] = spec.split(':');
  for (const f of pick([prefix])) jobs.set(f, { ...jobs.get(f), shrink: Number(px) });
}
for (const f of pick(FLOOD)) jobs.set(f, { ...jobs.get(f), flood: true });
// --holes 文件名:比例，比如 sylvanian-05:0.4，只清图片上方 40% 以内被围住的白底
for (const spec of list('--holes')) {
  const [name, ratio] = spec.split(':');
  jobs.set(`${name}.png`, { ...jobs.get(`${name}.png`), holes: Number(ratio) });
}
// --skip 文件名：白色绒毛一直长到边上的（斑点狗、斑马），白边就是毛本身，不处理
for (const name of list('--skip')) jobs.delete(`${name}.png`);
// --clear 文件名:x0,y0,x1,y1  个别抠不掉的白块，直接把这个矩形清成透明（坐标是 1024 图里的，多个用分号隔开）
if (args.includes('--clear')) {
  for (const spec of args[args.indexOf('--clear') + 1].split(';').filter(Boolean)) {
    const [name, box] = spec.split(':');
    jobs.set(`${name}.png`, { ...jobs.get(`${name}.png`), clear: box.split(',').map(Number) });
  }
}

for (const [file, job] of [...jobs].sort()) {
  const path = `public/icons/${file}`;
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const a = (p) => data[p * 4 + 3];
  const white = (p, test) => test(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]);
  const kill = new Uint8Array(N);
  const before = [...Array(N).keys()].reduce((s, p) => s + (a(p) > 127 ? 1 : 0), 0);

  if (job.flood) {
    const stack = [];
    for (let p = 0; p < N; p++) if (a(p) <= 127) stack.push(p);
    const seen = new Uint8Array(N);
    while (stack.length) {
      const q = stack.pop(), x = q % W;
      for (const n of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) {
        if (n < 0 || n >= N || seen[n] || a(n) <= 127 || !white(n, pureWhite)) continue;
        seen[n] = kill[n] = 1;
        stack.push(n);
      }
    }
  }
  if (job.holes) {
    // 玩偶、花茎之间被围住的白底：连不到外面，泛洪去不掉。只处理上半部分（文件夹顶边以上），
    // 文件夹里面的白色描边、白色图案不动
    const seen = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      if (seen[p] || a(p) <= 127 || !white(p, pureWhite)) continue;
      const comp = [p], stack = [p];
      seen[p] = 1;
      let maxY = 0;
      while (stack.length) {
        const q = stack.pop(), x = q % W;
        maxY = Math.max(maxY, (q / W) | 0);
        for (const n of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) {
          if (n < 0 || n >= N || seen[n] || a(n) <= 127 || !white(n, pureWhite)) continue;
          seen[n] = 1;
          comp.push(n);
          stack.push(n);
        }
      }
      if (maxY < H * job.holes && comp.length > 200) for (const q of comp) kill[q] = 1;
    }
  }
  if (job.edge) {
    // 四个方向各扫一遍：line(i, k) 返回第 i 条线上第 k 个像素
    const dirs = [
      [H, W, (i, k) => i * W + k], [H, W, (i, k) => i * W + (W - 1 - k)],
      [W, H, (i, k) => k * W + i], [W, H, (i, k) => (H - 1 - k) * W + i],
    ];
    for (const [lines, len, line] of dirs) {
      for (let i = 0; i < lines; i++) {
        let k = 0;
        while (k < len && (a(line(i, k)) <= 127 || kill[line(i, k)])) k++;
        let run = 0;
        while (k + run < len && run <= EDGE_MAX && white(line(i, k + run), whiteEdge)) run++;
        if (run === 0 || run > EDGE_MAX || k + run >= len) continue;
        for (let t = 0; t < run; t++) kill[line(i, k + t)] = 1;
      }
    }
  }

  if (job.clear) {
    const [x0, y0, x1, y1] = job.clear;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) kill[y * W + x] = 1;
  }

  // 去完白边后可能剩下孤立的小碎块（比如一角的白点），面积不到 1500 像素的都去掉
  {
    const seen = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      if (seen[p] || kill[p] || a(p) <= 127) continue;
      const comp = [p], stack = [p];
      seen[p] = 1;
      while (stack.length) {
        const q = stack.pop(), x = q % W;
        for (const n of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) {
          if (n < 0 || n >= N || seen[n] || kill[n] || a(n) <= 127) continue;
          seen[n] = 1;
          comp.push(n);
          stack.push(n);
        }
      }
      if (comp.length < 1500) for (const q of comp) kill[q] = 1;
    }
  }

  if (job.shrink) {
    const mask = new Uint8Array(N);
    for (let p = 0; p < N; p++) mask[p] = !kill[p] && a(p) > 127 ? 1 : 0;
    const eroded = morph(mask, W, H, job.shrink, 'min');
    for (let p = 0; p < N; p++) if (!eroded[p]) kill[p] = 1;
  }

  let removed = 0;
  for (let p = 0; p < N; p++) if (kill[p] && a(p) > 127) removed++;
  const pct = (removed / before) * 100;
  console.log(`${file.padEnd(26)} 去掉 ${pct.toFixed(2)}%`);
  if (DRY || removed === 0) continue;

  // 去掉的地方透明。新边缘是顺着放大后的像素块走的，会有台阶：
  // 模糊一下再拉回陡峭的过渡，只在被去掉的边缘起作用（取最小值，原来的边缘不变）
  const alpha = Buffer.alloc(N);
  for (let p = 0; p < N; p++) alpha[p] = kill[p] ? 0 : a(p);
  const soft = await sharp(alpha, { raw: { width: W, height: H, channels: 1 } })
    .blur(2.5).linear(2.2, -0.6 * 255).extractChannel(0).raw().toBuffer();
  for (let p = 0; p < N; p++) data[p * 4 + 3] = Math.min(alpha[p], soft[p]);
  await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toFile(path + '.tmp');
  fs.renameSync(path + '.tmp', path);
}
