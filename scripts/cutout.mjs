// 从一张「多个图标排在纯色底上」的截图里，把每个图标抠出来，各自存成 1024×1024 透明 PNG。
// 用法：node scripts/cutout.mjs source/sheet-01.png sheet-01 [--skip 5,12]
// 输出：public/icons/sheet-01-01.png ...（按从左到右、从上到下编号；--skip 的编号不输出，其余编号不变）
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const skipAt = args.indexOf('--skip');
const skip = new Set(skipAt >= 0 ? args.splice(skipAt, 2)[1].split(',').map(Number) : []);
// --tol：和背景色差多少以内算背景，默认 36。图标颜色很接近背景时调小（比如米白文件夹放在浅灰底上）
const tolAt = args.indexOf('--tol');
const TOL = tolAt >= 0 ? Number(args.splice(tolAt, 2)[1]) : 36;
// --shadow：阴影的色彩容差，默认 14。背景有网格线、纸纹时调大（比如 30），让纹理也算背景
const shAt = args.indexOf("--shadow");
const SHADOW = shAt >= 0 ? Number(args.splice(shAt, 2)[1]) : 14;
// --rect：文件夹主体按圆角矩形补全。图案（比如白色花瓣）一直画到文件夹边缘、和背景同色时用，
// 否则边缘那部分会被当成背景挖掉。顶部的标签页仍按原样保留
const RECT = args.includes('--rect');
if (RECT) args.splice(args.indexOf('--rect'), 1);
const SINGLE = args.includes('--single');
if (SINGLE) args.splice(args.indexOf('--single'), 1);

function rectBody(mask, w, h) {
  const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const lefts = [], bottoms = [];
  let x1 = 0;
  for (let y = Math.floor(h * 0.35); y < Math.floor(h * 0.75); y++) {
    let a = -1, z = -1;
    for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (a < 0) a = x; z = x; }
    if (a >= 0) { lefts.push(a); x1 = Math.max(x1, z); }
  }
  for (let x = Math.floor(w * 0.3); x < Math.floor(w * 0.7); x++) {
    let z = -1;
    for (let y = 0; y < h; y++) if (mask[y * w + x]) z = y;
    if (z >= 0) bottoms.push(z);
  }
  // 左边、底边取中位数：花瓣挖掉的只是少数行列，大多数行列仍能摸到真实边缘
  const x0 = med(lefts), y1 = med(bottoms);
  // 主体顶边：第一行横向跨度接近整个宽度
  let top = 0;
  for (let y = 0; y < h; y++) {
    let a = -1, z = -1;
    for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (a < 0) a = x; z = x; }
    if (a >= 0 && z - a >= (x1 - x0) * 0.85) { top = y; break; }
  }
  const rad = Math.round((x1 - x0) * 0.06);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (y < top) { out[i] = mask[i]; continue; }
      if (x < x0 || x > x1 || y > y1) continue;
      // 底部两个圆角
      const cx = x < x0 + rad ? x0 + rad : x > x1 - rad ? x1 - rad : x;
      const cy = y > y1 - rad ? y1 - rad : y;
      out[i] = (x - cx) ** 2 + (y - cy) ** 2 <= rad * rad ? 1 : 0;
    }
  }
  return out;
}
const [input, prefix = 'icon'] = args;
if (!input) {
  console.error('用法：node scripts/cutout.mjs <截图路径> [输出文件名前缀] [--skip 编号,编号]');
  process.exit(1);
}

const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const at = (x, y) => (y * W + x) * 3;

// 背景色取四角的中位数；阴影是同色相更暗的颜色，一起当背景
const corners = [[2, 2], [W - 3, 2], [2, H - 3], [W - 3, H - 3]].map(([x, y]) => [...data.subarray(at(x, y), at(x, y) + 3)]);
const bg = [0, 1, 2].map((c) => corners.map((p) => p[c]).sort((a, b) => a - b)[1]);
const bgSum = bg[0] + bg[1] + bg[2];
function isBg(i) {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  const sum = r + g + b;
  if (Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]) < TOL) return true;
  // 阴影：比背景稍暗，色彩比例和背景接近。只认暗得不多的，
  // 否则白底、灰底时所有黑灰色（黑色文件夹、铬银纹理）都会被当成阴影
  if (sum < bgSum && sum > bgSum * 0.78) {
    const k = bgSum / sum;
    return Math.abs(r * k - bg[0]) + Math.abs(g * k - bg[1]) + Math.abs(b * k - bg[2]) < SHADOW; // 默认要求色彩比例很接近，避免米色、奶油色被误当成阴影
  }
  return false;
}

// 1. 非背景像素做连通区域，面积够大的才是图标（波点之类的小圆会被过滤掉）
const fg = new Uint8Array(W * H);
for (let p = 0; p < W * H; p++) fg[p] = isBg(p * 3) ? 0 : 1;
const label = new Int32Array(W * H);
const boxes = [];
for (let p = 0; p < W * H; p++) {
  if (!fg[p] || label[p]) continue;
  const id = boxes.length + 1;
  const stack = [p];
  label[p] = id;
  let x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0;
  while (stack.length) {
    const q = stack.pop();
    const x = q % W, y = (q / W) | 0;
    area++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    for (const n of [q - 1, q + 1, q - W, q + W]) {
      if (n < 0 || n >= W * H || label[n] || !fg[n]) continue;
      if ((n === q - 1 && x === 0) || (n === q + 1 && x === W - 1)) continue;
      label[n] = id;
      stack.push(n);
    }
  }
  boxes.push({ id, x0, y0, x1, y1, area });
}
const minArea = (W * H) / 400;
// --single：整张图只有一个图标。白脸贴着白底时图标会被切成几块（比如酷洛米的脸和耳朵），
// 这里把所有够大的区域合成一个
if (SINGLE) {
  const parts = boxes.filter((b) => b.area > minArea * 0.2);
  const ids = new Set(parts.map((b) => b.id));
  const id = parts[0].id;
  for (let p = 0; p < W * H; p++) if (ids.has(label[p])) label[p] = id;
  boxes.length = 0;
  boxes.push({
    id,
    x0: Math.min(...parts.map((b) => b.x0)), y0: Math.min(...parts.map((b) => b.y0)),
    x1: Math.max(...parts.map((b) => b.x1)), y1: Math.max(...parts.map((b) => b.y1)),
    area: parts.reduce((s, b) => s + b.area, 0),
  });
}
// 宣传图里常有标题、按钮之类的大块文字：只留尺寸和大多数图标接近、横向偏宽的区域
const big = boxes.filter((b) => b.area > minArea);
const areaOf = (b) => (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1);
const median = big.map(areaOf).sort((a, b) => a - b)[Math.floor(big.length / 2)] ?? 0;
const icons = big.filter((b) => {
  const ratio = (b.x1 - b.x0 + 1) / (b.y1 - b.y0 + 1);
  return areaOf(b) > median * 0.45 && areaOf(b) < median * 2.2 && ratio > 0.75 && ratio < 1.9;
});

// 2. 按行列排序：先按中心 y 分行，行内按 x
icons.sort((a, b) => a.y0 - b.y0);
const rows = [];
for (const b of icons) {
  const cy = (b.y0 + b.y1) / 2;
  const row = rows.find((r) => Math.abs(r.cy - cy) < (b.y1 - b.y0) / 2);
  if (row) row.items.push(b);
  else rows.push({ cy, items: [b] });
}
const ordered = rows.sort((a, b) => a.cy - b.cy).flatMap((r) => r.items.sort((a, b) => a.x0 - b.x0));

// 形态学：r 像素内取最小（腐蚀）或最大（膨胀）
function morph(mask, w, h, r, op) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = op === 'min' ? 1 : 0;
      for (let dy = -r; dy <= r && v === (op === 'min' ? 1 : 0); dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx, ny = y + dy;
          const m = nx < 0 || ny < 0 || nx >= w || ny >= h ? 0 : mask[ny * w + nx];
          if (op === 'min' && !m) { v = 0; break; }
          if (op === 'max' && m) { v = 1; break; }
        }
      }
      out[y * w + x] = v;
    }
  }
  return out;
}

// 变清晰：先去掉截图压缩带来的噪点，再每次放大 2 倍、锐化一次，分几步放到目标尺寸。
// 这类图标是大色块加粗线条，分步放大比一次放大 4 倍边缘更硬，锐化只作用在边缘（m1 为 0，平涂区域不出噪点）
async function upscale(rgb, w, h, tw, th) {
  // 原图太小时中值滤波会抹掉细节（花瓣纹理、毛绒质感），只在图够大时去噪
  let buf = w >= 180 ? await sharp(rgb, { raw: { width: w, height: h, channels: 3 } }).median(3).raw().toBuffer() : rgb;
  let cw = w, ch = h;
  while (cw * 2 < tw) {
    buf = await sharp(buf, { raw: { width: cw, height: ch, channels: 3 } })
      .resize(cw * 2, ch * 2, { kernel: 'lanczos3' })
      .sharpen({ sigma: 1, m1: 0, m2: 2.2, x1: 2 })
      .raw()
      .toBuffer();
    cw *= 2;
    ch *= 2;
  }
  return sharp(buf, { raw: { width: cw, height: ch, channels: 3 } })
    .resize(tw, th, { kernel: 'lanczos3' })
    .sharpen({ sigma: 1.2, m1: 0, m2: 2.5, x1: 2 })
    .raw()
    .toBuffer();
}

// 3. 每个图标：只保留它自己的连通区域做蒙版，颜色和蒙版分开放大，蒙版平滑后得到干净的抗锯齿边缘
const SIZE = 1024;
const INNER = Math.round(SIZE * 0.86); // 和系统文件夹图标的留白接近
for (const [n, b] of ordered.entries()) {
  if (skip.has(n + 1)) {
    console.log(`跳过第 ${n + 1} 个`);
    continue;
  }
  const pad = 2;
  const x0 = Math.max(0, b.x0 - pad), y0 = Math.max(0, b.y0 - pad);
  const w = Math.min(W, b.x1 + pad + 1) - x0, h = Math.min(H, b.y1 + pad + 1) - y0;
  const rgb = Buffer.alloc(w * h * 3);
  let mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y0 + y) * W + (x0 + x);
      data.copy(rgb, (y * w + x) * 3, p * 3, p * 3 + 3);
      mask[y * w + x] = label[p] === b.id ? 1 : 0;
    }
  }
  // 填洞：从边框泛洪能到达的才算背景。图标内部和背景颜色接近的部分（眼圈、耳朵）不会被挖空
  const outside = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const q = stack.pop();
    if (outside[q] || mask[q]) continue;
    outside[q] = 1;
    const x = q % w;
    if (x > 0) stack.push(q - 1);
    if (x < w - 1) stack.push(q + 1);
    if (q >= w) stack.push(q - w);
    if (q < w * (h - 1)) stack.push(q + w);
  }
  for (let q = 0; q < w * h; q++) mask[q] = outside[q] ? 0 : 1;
  // 文件夹外形横竖方向都是凸的：每行、每列把两端之间补满，取交集。
  // 这样白色文件夹贴着白底时，和背景同色的主体也能找回来
  const rowFill = new Uint8Array(w * h), colFill = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let a = -1, z = -1;
    for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (a < 0) a = x; z = x; }
    for (let x = a; a >= 0 && x <= z; x++) rowFill[y * w + x] = 1;
  }
  for (let x = 0; x < w; x++) {
    let a = -1, z = -1;
    for (let y = 0; y < h; y++) if (mask[y * w + x]) { if (a < 0) a = y; z = y; }
    for (let y = a; a >= 0 && y <= z; y++) colFill[y * w + x] = 1;
  }
  for (let q = 0; q < w * h; q++) mask[q] = rowFill[q] & colFill[q];
  if (RECT) mask = rectBody(mask, w, h);
  // 开运算去掉粘在边上的波点和细毛刺，再多腐蚀 1px 去掉混了背景色的边缘像素。半径按图标大小缩放
  const r = Math.max(1, Math.round(w / 75));
  mask = morph(morph(mask, w, h, r, 'min'), w, h, r, 'max');
  mask = morph(mask, w, h, 1, 'min');

  const scale = Math.min(INNER / w, INNER / h);
  const tw = Math.round(w * scale), th = Math.round(h * scale);
  const color = await upscale(rgb, w, h, tw, th);
  const alphaSrc = Buffer.from(mask.map((m) => m * 255));
  const alpha = await sharp(alphaSrc, { raw: { width: w, height: h, channels: 1 } })
    .resize(tw, th, { kernel: 'cubic' })
    .blur(Math.max(0.3, scale * 0.45)) // 原图比输出大（缩小）时 sigma 会低于 sharp 的下限 0.3
    .linear(2.4, -0.7 * 255) // 把模糊的边缘拉回一条约 2px 的柔和过渡
    .extractChannel(0) // sharp 可能把单通道转成 RGB，这里确保只拿一个通道
    .raw()
    .toBuffer();
  const icon = await sharp(color, { raw: { width: tw, height: th, channels: 3 } })
    .joinChannel(alpha, { raw: { width: tw, height: th, channels: 1 } })
    .png()
    .toBuffer();
  const file = path.join(ROOT, 'public', 'icons', `${prefix}-${String(n + 1).padStart(2, '0')}.png`);
  await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: icon, gravity: 'center' }])
    .png()
    .toFile(file);
  console.log(`${path.relative(ROOT, file)}  原图 ${w}×${h}px，放大 ${scale.toFixed(1)} 倍`);
}
console.log(`共 ${ordered.length} 个图标`);
