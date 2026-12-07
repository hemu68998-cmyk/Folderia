import raw from '@/data/icons.json';

export type Icon = {
  slug: string;
  no: number; // 图鉴编号，按 icons.json 里的顺序从 1 开始
  name: string;
  tags: string[];
  featured?: boolean;
  collection?: string; // 所属合集的 slug，见 data/collections.json
  createdAt: string;
  src: string;
};

type RawIcon = Omit<Icon, 'no' | 'src'>;

export const ICONS: Icon[] = (raw as RawIcon[]).map((icon, i) => ({
  ...icon,
  no: i + 1,
  src: `/icons/${icon.slug}.png`,
}));

export const ALL_TAGS = [...new Set(ICONS.flatMap((i) => i.tags))];

export const formatNo = (no: number) => String(no).padStart(3, '0');

export function getIcon(slug: string) {
  return ICONS.find((i) => i.slug === slug);
}

// 详情页的「上一个 / 下一个」，首尾循环
export function neighbors(slug: string) {
  const i = ICONS.findIndex((x) => x.slug === slug);
  const n = ICONS.length;
  return { prev: ICONS[(i - 1 + n) % n], next: ICONS[(i + 1) % n] };
}
