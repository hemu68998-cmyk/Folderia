// 重做「彩色波点」和「糖果格纹」的抠图，文件名和编号不变。
// 波点：原图图标只有约 120px 宽，按像素抠出来边缘是锯齿，还会带白边。
//   这里先从像素里量出每个文件夹的左右、上下、标签页位置，再用平滑的矢量轮廓做蒙版。
// 格纹：文件夹是半透明的，原图背景的方格线透了进来。按网格位置把这些细线用两侧像素补掉。
// 用法：node scripts/refine-polka-check.mjs
import sharp from 'sharp';

const SIZE = 1024, OUT_W = 880, UP = 8;

// 文件夹轮廓：左上标签页 + 圆角主体。坐标都是相对裁切区域的
function folderPath({ x0, x1, y1, tabTop, bodyTop, tabR, slant, r }) {
  const tr = Math.min(r, (bodyTop - tabTop) * 0.9);
  return `M${x0} ${tabTop + tr} Q${x0} ${tabTop} ${x0 + tr} ${tabTop} H${tabR}
    C${tabR + slant * 0.55} ${tabTop} ${tabR + slant * 0.45} ${bodyTop} ${tabR + slant} ${bodyTop}
    H${x1 - r} Q${x1} ${bodyTop} ${x1} ${bodyTop + r} V${y1 - r} Q${x1} ${y1} ${x1 - r} ${y1}
    H${x0 + r} Q${x0} ${y1} ${x0} ${y1 - r} Z`;
}

// 颜色分步放大并锐化，蒙版用矢量路径直接按输出尺寸画
async function render(rgb, w, h, path, file) {
  let buf = rgb, cw = w, ch = h;
  for (let k = 0; k < Math.log2(UP); k++) {
    buf = await sharp(buf, { raw: { width: cw, height: ch, channels: 3 } })
      .resize(cw * 2, ch * 2, { kernel: 'lanczos3' })
      .sharpen({ sigma: 1, m1: 0, m2: 2, x1: 2 }).raw().toBuffer();
    cw *= 2; ch *= 2;
  }
  const tw = OUT_W, th = Math.round(OUT_W * h / w);
  // 颜色和蒙版各自缩到输出尺寸再合并；先合并再缩放时 sharp 会把两者对错位置
  const color = await sharp(buf, { raw: { width: cw, height: ch, channels: 3 } })
    .resize(tw, th, { kernel: 'lanczos3' }).raw().toBuffer();
  const svg = `<svg width="${tw}" height="${th}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><path fill="#fff" d="${path}"/></svg>`;
  const alpha = await sharp(Buffer.from(svg)).extractChannel('alpha').raw().toBuffer();
  const icon = await sharp(color, { raw: { width: tw, height: th, channels: 3 } })
    .joinChannel(alpha, { raw: { width: tw, height: th, channels: 1 } }).png().toBuffer();
  await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: '#00000000' } })
    .composite([{ input: icon, gravity: 'center' }]).png().toFile(file);
}

const med = (a) => a.sort((p, q) => p - q)[Math.floor(a.length / 2)];
// ---------- 彩色波点 ----------
{
  const { data, info } = await sharp('source/polka.jpg').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  // 阈值要低：最浅的几枚（白底小波点、淡紫）在 30 时会断成两块
  const fg = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) {
    fg[p] = 765 - data[p * 3] - data[p * 3 + 1] - data[p * 3 + 2] > 12 ? 1 : 0;
  }
  // 连通区域，面积够大的就是文件夹
  const label = new Int32Array(W * H), boxes = [];
  for (let p = 0; p < W * H; p++) {
    if (!fg[p] || label[p]) continue;
    const id = boxes.length + 1, stack = [p];
    label[p] = id;
    let x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0;
    while (stack.length) {
      const q = stack.pop(), x = q % W, y = (q / W) | 0;
      area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const n of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) {
        if (n < 0 || n >= W * H || label[n] || !fg[n]) continue;
        label[n] = id;
        stack.push(n);
      }
    }
    boxes.push({ id, x0, y0, x1, y1, area });
  }
  const icons = boxes.filter((b) => b.area > 4000);
  // 先按行再按列，和第一次抠图的编号顺序一致
  icons.sort((a, b) => a.y0 - b.y0);
  const rows = [];
  for (const b of icons) {
    const row = rows.find((r) => Math.abs(r.y - b.y0) < 30);
    if (row) row.items.push(b); else rows.push({ y: b.y0, items: [b] });
  }
  const ordered = rows.flatMap((r) => r.items.sort((a, b) => a.x0 - b.x0));
  if (ordered.length !== 45) throw new Error(`波点识别到 ${ordered.length} 个，预期 45 个`);

  const measured = [];
  for (const b of ordered) {
    const pad = 3;
    const ox = b.x0 - pad, oy = b.y0 - pad;
    const w = b.x1 - b.x0 + 1 + pad * 2, h = b.y1 - b.y0 + 1 + pad * 2;
    const m = (x, y) => label[(oy + y) * W + (ox + x)] === b.id;
    const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
    const cols = (f0, f1) => Array.from({ length: Math.round(bw * (f1 - f0)) }, (_, k) => pad + Math.round(bw * f0) + k);
    const rowsAt = (f0, f1) => Array.from({ length: Math.round(bh * (f1 - f0)) }, (_, k) => pad + Math.round(bh * f0) + k);
    const top = (x) => { for (let y = 0; y < h; y++) if (m(x, y)) return y; return h; };
    const bottom = (x) => { for (let y = h - 1; y >= 0; y--) if (m(x, y)) return y; return 0; };
    const left = (y) => { for (let x = 0; x < w; x++) if (m(x, y)) return x; return w; };
    const right = (y) => { for (let x = w - 1; x >= 0; x--) if (m(x, y)) return x; return 0; };
    const lastIn = (y, xMax) => { let z = 0; for (let x = 0; x < xMax; x++) if (m(x, y)) z = x; return z; };
    // 各边取中位数，个别和背景同色的波点不会把边缘带偏；向内收约 1.5px 去掉混了白底的边缘像素
    const g = {
      tabTop: med(cols(0.08, 0.3).map(top)) + 1.5,
      bodyTop: med(cols(0.7, 0.92).map(top)) + 1.5,
      y1: med(cols(0.2, 0.8).map(bottom)) - 0.5,
      x0: med(rowsAt(0.3, 0.9).map(left)) + 1.5,
      x1: med(rowsAt(0.3, 0.9).map(right)) - 0.5,
    };
    const tabA = lastIn(Math.round(g.tabTop + 0.5), Math.round(w * 0.8));
    const tabB = lastIn(Math.round(g.bodyTop - 3), Math.round(w * 0.8));
    measured.push({ b, ox, oy, w, h, g, tab: (tabA - g.x0) / (g.x1 - g.x0), slant: (tabB - tabA) / (g.x1 - g.x0) });
  }
  // 标签页颜色很浅的几枚量不准，所有文件夹是同一个模板：标签页宽度和斜边统一取全组中位数
  const tab = med(measured.map((v) => v.tab)), slant = med(measured.map((v) => v.slant));
  for (const [i, { ox, oy, w, h, g }] of measured.entries()) {
    const bw = g.x1 - g.x0;
    g.tabR = g.x0 + bw * tab;
    g.slant = Math.max(2, bw * slant);
    g.r = bw * 0.045;
    const rgb = await sharp(data, { raw: { width: W, height: H, channels: 3 } })
      .extract({ left: ox, top: oy, width: w, height: h }).raw().toBuffer();
    await render(rgb, w, h, folderPath(g), `public/icons/polka-${String(i + 1).padStart(2, '0')}.png`);
  }
  console.log(`彩色波点：45 个（标签页宽 ${(tab * 100).toFixed(1)}%，斜边 ${(slant * 100).toFixed(1)}%）`);
}
// ---------- 糖果格纹 ----------
{
  const { data, info } = await sharp('source/pastel-check.jpg').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  // 背景方格线间距 22.95px，从原图空白处量出：竖线经过 x=96，横线经过 y=607。
  // 空白处是 1px 暗线；透到半透明文件夹上变成约 2px 的亮线，位置往左（上）偏 1px，所以覆盖 k-2 到 k+1
  const STEP = 22.95;
  const fix = (pos, len, at, between) => {
    for (let c = pos % STEP; c < len; c += STEP) {
      const k = Math.round(c);
      if (k < 3 || k > len - 3) continue;
      for (let t = 0; t < (between === 'x' ? H : W); t++) {
        const a = at(k - 3, t), z = at(k + 2, t);
        for (let d = -2; d <= 1; d++) {
          const p = at(k + d, t), f = (d + 3) / 5;
          // 用两侧像素线性插值补上，网格线变暗还是变亮都能去掉。
          // 网格线在深色底上最多差约 200；差得更多说明这里是波点、星星的边缘，保留原样，免得把图案抹花
          const v = [0, 1, 2].map((ch) => Math.round(data[a + ch] * (1 - f) + data[z + ch] * f));
          if (Math.abs(v[0] - data[p]) + Math.abs(v[1] - data[p + 1]) + Math.abs(v[2] - data[p + 2]) > 220) continue;
          for (let ch = 0; ch < 3; ch++) data[p + ch] = v[ch];
        }
      }
    }
  };
  fix(96, W, (x, y) => (y * W + x) * 3, 'x');
  fix(607, H, (y, x) => (y * W + x) * 3, 'y');

  // 每个文件夹的位置和轮廓沿用第一次的设置
  const xs = [61, 261, 462], ys = [451, 652, 853, 1055];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const n = row * 3 + col + 1;
      const w = col === 2 ? 173 : 176, h = 151;
      const rgb = await sharp(data, { raw: { width: W, height: H, channels: 3 } })
        .extract({ left: xs[col], top: ys[row], width: w, height: h }).raw().toBuffer();
      const path = `M1 28 Q1 1 27 1 H60 Q71 1 83 11 L94 17 H${w - 24} Q${w - 1} 17 ${w - 1} 40 V${h - 23} Q${w - 1} ${h - 1} ${w - 24} ${h - 1} H24 Q1 ${h - 1} 1 ${h - 24} Z`;
      await render(rgb, w, h, path, `public/icons/pastel-check-${String(n).padStart(2, '0')}.png`);
    }
  }
  console.log('糖果格纹：12 个');
}
