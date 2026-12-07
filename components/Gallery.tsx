'use client';

import { useMemo, useState } from 'react';
import type { Icon } from '@/lib/icons';
import { IconCard } from './IconCard';
import { useLikes } from './LikesProvider';

type Sort = 'new' | 'hot';

// 颜色标签单独一行，圆点用对应的颜色；其余标签都算「类型」
const COLOR_DOTS: Record<string, string> = {
  粉色: '#f08fb0', 红色: '#e5484d', 黄色: '#f5c518', 绿色: '#46a758', 棕色: '#a0673a', 黑色: '#1f2026',
  白色: '#e9ebf1', 银色: '#a9afbd', 奶油色: '#f3e3b8',
  彩色: '#69717d',
};
// 一行先露出这么多，其余收进「+N 更多」
const VISIBLE = { type: 10, color: 8 };

function FacetRow({ label, kind, items, value, onChange }: {
  label: string;
  kind: 'type' | 'color';
  items: [string, number][];
  value: string | null;
  onChange: (t: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  const limit = VISIBLE[kind];
  // 收起时选中的标签也要露出来，不然看不到自己选了什么
  const shown = open ? items : items.filter(([t], i) => i < limit || t === value);
  const rest = items.length - shown.length;
  return (
    <div className="facet-row" role="group" aria-label={label}>
      <span className="facet-label">{label}</span>
      <div className="facet-chips">
        {shown.map(([t, n]) => (
          <button type="button" key={t} className="facet" aria-pressed={value === t} onClick={() => onChange(value === t ? null : t)}>
            <i style={{ background: kind === 'color' ? COLOR_DOTS[t] : undefined }} aria-hidden />
            {t}
            <small>{n}</small>
          </button>
        ))}
        {rest > 0 && <button type="button" className="facet-more" onClick={() => setOpen(true)}>+{rest} 更多</button>}
        {open && items.length > limit && <button type="button" className="facet-more" onClick={() => setOpen(false)}>收起</button>}
      </div>
    </div>
  );
}

export function Gallery({ icons, tags }: { icons: Icon[]; tags: string[] }) {
  const { likes } = useLikes();
  const [q, setQ] = useState('');
  const [type, setType] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('new');

  // 每个标签下有几个图标，按数量从多到少排
  const [typeItems, colorItems] = useMemo(() => {
    const count = (t: string) => icons.filter((i) => i.tags.includes(t)).length;
    const items = tags.map((t) => [t, count(t)] as [string, number]).sort((a, b) => b[1] - a[1]);
    return [items.filter(([t]) => !(t in COLOR_DOTS)), items.filter(([t]) => t in COLOR_DOTS)];
  }, [icons, tags]);

  // 最新的 3 个标 NEW
  const newest = useMemo(
    () => new Set([...icons].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3).map((i) => i.slug)),
    [icons]
  );

  const shown = useMemo(() => {
    const kw = q.trim().toLowerCase();
    const list = icons.filter(
      (i) => (!type || i.tags.includes(type)) && (!color || i.tags.includes(color)) && (!kw || i.name.toLowerCase().includes(kw) || i.tags.some((t) => t.toLowerCase().includes(kw)) || i.slug.includes(kw))
    );
    return list.sort((a, b) =>
      sort === 'hot'
        ? (likes[b.slug]?.count ?? 0) - (likes[a.slug]?.count ?? 0) || b.createdAt.localeCompare(a.createdAt)
        : b.createdAt.localeCompare(a.createdAt) || b.no - a.no
    );
  }, [icons, q, type, color, sort, likes]);

  return (
    <>
      <div className="toolbar">
        <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索颜色、风格或用途" aria-label="搜索图标" />
        <div className="seg" role="group" aria-label="排序">
          <button type="button" aria-pressed={sort === 'new'} onClick={() => setSort('new')}>最新</button>
          <button type="button" aria-pressed={sort === 'hot'} onClick={() => setSort('hot')}>最多赞</button>
        </div>
      </div>
      <div className="facets">
        <FacetRow label="类型" kind="type" items={typeItems} value={type} onChange={setType} />
        <FacetRow label="颜色" kind="color" items={colorItems} value={color} onChange={setColor} />
      </div>
      {shown.length ? (
        <div className="grid">
          {shown.map((icon) => <IconCard key={icon.slug} icon={icon} isNew={newest.has(icon.slug)} />)}
        </div>
      ) : (
        <p className="empty">没有找到相关图标，请换一个搜索词。</p>
      )}
    </>
  );
}
