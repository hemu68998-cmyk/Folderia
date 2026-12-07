import Link from 'next/link';
import type { Collection } from '@/lib/collections';

// 合集卡片：上面一排图标错落叠放，下面是名字、介绍和数量
export function CollectionCard({ collection }: { collection: Collection }) {
  const preview = collection.preview
    ? collection.preview.map((slug) => collection.icons.find((i) => i.slug === slug)).filter((i) => i !== undefined)
    : collection.icons.slice(0, 6);
  return (
    <Link href={`/collections/${collection.slug}`} className="card collection">
      <div className="collection-strip" aria-hidden>
        {preview.map((icon, i) => (
          // 奇偶交错上下错开，像一叠随手摆的文件夹
          <img key={icon.slug} src={icon.src} alt="" width={1024} height={1024} style={{ left: `${4 + i * 15}%`, top: i % 2 ? 66 : 38, zIndex: preview.length - i }} />
        ))}
      </div>
      <div className="collection-meta">
        <div className="row">
          <strong>{collection.name}</strong>
          <span className="collection-count">{collection.icons.length} 个图标</span>
        </div>
        <p>{collection.description}</p>
      </div>
    </Link>
  );
}
