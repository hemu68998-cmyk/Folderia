// 生成几张原创示例图标（文件夹造型 + 简单图案），用来在没有正式素材时跑通网站。
// 正式素材：把 1024×1024 透明 PNG 放进 public/icons/，再在 data/icons.json 里加一条记录。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'icons');

const MOTIFS = {
  star: '<path d="M512 470 L540 540 L615 545 L557 592 L577 665 L512 625 L447 665 L467 592 L409 545 L484 540 Z" fill="#fff"/>',
  heart: '<path d="M512 670 C420 610 395 560 410 520 C428 478 486 476 512 520 C538 476 596 478 614 520 C629 560 604 610 512 670 Z" fill="#fff"/>',
  leaf: '<path d="M420 660 C420 540 500 470 620 470 C620 590 540 660 420 660 Z" fill="#fff"/><path d="M430 650 L560 530" stroke="#00000022" stroke-width="12" stroke-linecap="round"/>',
  moon: '<path d="M560 460 A110 110 0 1 0 610 640 A90 90 0 1 1 560 460 Z" fill="#fff"/>',
  code: '<path d="M460 500 L400 565 L460 630 M564 500 L624 565 L564 630 M535 480 L489 650" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>',
  note: '<path d="M480 640 V490 L610 465 V610" fill="none" stroke="#fff" stroke-width="26" stroke-linejoin="round"/><circle cx="455" cy="640" r="34" fill="#fff"/><circle cx="585" cy="612" r="34" fill="#fff"/>',
  cloud: '<path d="M430 640 A60 60 0 0 1 440 520 A80 80 0 0 1 590 505 A65 65 0 0 1 600 640 Z" fill="#fff"/>',
  camera: '<rect x="400" y="500" width="224" height="150" rx="30" fill="#fff"/><rect x="455" y="475" width="70" height="40" rx="12" fill="#fff"/><circle cx="512" cy="575" r="46" fill="none" stroke="#00000026" stroke-width="18"/>',
};

export const SAMPLES = [
  { slug: 'sunny-star', motif: 'star', back: '#f5b83d', front: '#ffcf5c' },
  { slug: 'pink-heart', motif: 'heart', back: '#ef7aa5', front: '#ff9fc2' },
  { slug: 'mint-leaf', motif: 'leaf', back: '#4cbf8f', front: '#6fd8aa' },
  { slug: 'night-moon', motif: 'moon', back: '#4b55b8', front: '#6872d9' },
  { slug: 'dev-code', motif: 'code', back: '#2f3440', front: '#454c5c' },
  { slug: 'lilac-music', motif: 'note', back: '#9a76e0', front: '#b796f3' },
  { slug: 'sky-cloud', motif: 'cloud', back: '#4aa3e8', front: '#72bdf5' },
  { slug: 'coral-photo', motif: 'camera', back: '#ee7a5c', front: '#ff9a7e' },
];

// macOS 风格的文件夹：后片带标签页，前片略亮，图案压在前片中间
function folderSvg({ motif, back, front }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <defs>
      <linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${front}"/><stop offset="1" stop-color="${back}"/></linearGradient>
      <filter id="s" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000" flood-opacity="0.18"/></filter>
    </defs>
    <g filter="url(#s)">
      <path d="M120 250 Q120 200 170 200 H400 Q430 200 450 225 L480 262 H854 Q904 262 904 312 V780 Q904 830 854 830 H170 Q120 830 120 780 Z" fill="${back}"/>
      <path d="M120 360 Q120 320 160 320 H864 Q904 320 904 360 V790 Q904 840 854 840 H170 Q120 840 120 790 Z" fill="url(#f)"/>
      <path d="M150 350 H874" stroke="#ffffff55" stroke-width="8" stroke-linecap="round"/>
    </g>
    <g transform="translate(0 20)">${MOTIFS[motif]}</g>
  </svg>`;
}

fs.mkdirSync(OUT, { recursive: true });
for (const s of SAMPLES) {
  await sharp(Buffer.from(folderSvg(s))).png().toFile(path.join(OUT, `${s.slug}.png`));
  console.log(`public/icons/${s.slug}.png`);
}
