'use client';

import { useState } from 'react';
import type { Icon } from '@/lib/icons';

// 用系统默认的蓝色文件夹做陪衬，让用户看到换上之后的对比效果
function PlainFolder({ size }: { size: number }) {
  return (
    <svg className="ph" style={{ ['--s' as string]: `${size}px` }} viewBox="0 0 1024 1024" aria-hidden>
      <path d="M120 250 Q120 200 170 200 H400 Q430 200 450 225 L480 262 H854 Q904 262 904 312 V780 Q904 830 854 830 H170 Q120 830 120 780 Z" fill="#5aa8ec" />
      <path d="M120 360 Q120 320 160 320 H864 Q904 320 904 360 V790 Q904 840 854 840 H170 Q120 840 120 790 Z" fill="#7cc0f7" />
    </svg>
  );
}

const SIZES = [
  { px: 16, label: '列表' },
  { px: 32, label: '小图标' },
  { px: 64, label: '图标视图' },
  { px: 128, label: '大图标' },
];

export function FinderPreview({ icon }: { icon: Icon }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [size, setSize] = useState(64);
  const neighbors = ['文稿', '下载', '照片'];

  return (
    <div className="card panel">
      <div className="panel-head">
        <h2>换上后的样子</h2>
        <div className="seg" role="group" aria-label="外观">
          <button type="button" aria-pressed={theme === 'light'} onClick={() => setTheme('light')}>浅色</button>
          <button type="button" aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}>深色</button>
        </div>
      </div>

      <div className={`finder ${theme}`}>
        <div className="finder-bar">
          <i style={{ background: '#ff5f57' }} /><i style={{ background: '#febc2e' }} /><i style={{ background: '#28c840' }} />
          <span>我的 Mac</span>
        </div>
        <div className="finder-body">
          <div className="finder-item on">
            <img src={icon.src} alt={icon.name} style={{ ['--s' as string]: `${size}px` }} />
            <span>{icon.name}</span>
          </div>
          {neighbors.map((n) => (
            <div className="finder-item" key={n}>
              <PlainFolder size={size} />
              <span>{n}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="sizes" role="group" aria-label="显示尺寸">
        {SIZES.map((s) => (
          <button type="button" key={s.px} className="size" aria-pressed={size === s.px} onClick={() => setSize(s.px)}>
            <span className="box"><img src={icon.src} alt="" width={s.px} height={s.px} style={{ width: s.px, height: s.px }} /></span>
            <span className="mono">{s.px}px · {s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
