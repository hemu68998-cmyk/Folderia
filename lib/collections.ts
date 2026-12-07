import raw from '@/data/collections.json';
import { ICONS, type Icon } from './icons';

export type Collection = {
  slug: string;
  name: string;
  description: string;
  createdAt: string;
  // 合集卡片上预览哪几个图标（按顺序）；不写就取前 6 个
  preview?: string[];
  icons: Icon[];
};

// 图标通过 icons.json 里的 collection 字段归到合集
export const COLLECTIONS: Collection[] = (raw as Omit<Collection, 'icons'>[]).map((c) => ({
  ...c,
  icons: ICONS.filter((i) => i.collection === c.slug),
}));

export function getCollection(slug: string) {
  return COLLECTIONS.find((c) => c.slug === slug);
}
