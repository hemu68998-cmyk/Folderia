import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ICONS, formatNo, getIcon, neighbors } from '@/lib/icons';
import { SITE } from '@/lib/site';
import { getCollection } from '@/lib/collections';
import { FinderPreview } from '@/components/FinderPreview';
import { HowTo } from '@/components/HowTo';
import { LikeButton } from '@/components/LikeButton';
import { RandomButton } from '@/components/RandomButton';
import { ArrowLeft, ArrowRight, Download } from '@/components/Icons';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return ICONS.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const icon = getIcon((await params).slug);
  return { title: icon ? `${icon.name} · ${SITE.name}` : SITE.name };
}

export default async function IconPage({ params }: Props) {
  const { slug } = await params;
  const icon = getIcon(slug);
  if (!icon) notFound();
  const { prev, next } = neighbors(slug);
  const collection = icon.collection ? getCollection(icon.collection) : undefined;

  return (
    <main className="wrap">
      <nav className="pager" aria-label="图标翻页">
        <Link href={`/icons/${prev.slug}`} className="btn" aria-label={`上一个：${prev.name}`}><ArrowLeft /><span className="mono">{formatNo(prev.no)}</span><span className="label">{prev.name}</span></Link>
        <RandomButton slugs={ICONS.map((i) => i.slug)} current={slug} />
        <Link href={`/icons/${next.slug}`} className="btn" aria-label={`下一个：${next.name}`}><span className="label">{next.name}</span><span className="mono">{formatNo(next.no)}</span><ArrowRight /></Link>
      </nav>

      <div className="detail">
        <FinderPreview icon={icon} />

        <div>
          <div className="card panel info">
            <div className="detail-meta">
              <span>No. {formatNo(icon.no)}</span>
              <span>PNG · 1024px</span>
            </div>
            <h1>{icon.name}</h1>
            <span className="by">收录于 {icon.createdAt}</span>
            {collection && (
              <p className="by" style={{ margin: '8px 0 0' }}>
                来自合集 <Link href={`/collections/${collection.slug}`} className="collection-link">{collection.name} · {collection.icons.length} 个</Link>
              </p>
            )}

            <a href={icon.src} download={`${icon.name}.png`} className="download">
              <span className="ico"><Download /></span>
              <span style={{ flex: 1 }}>
                <small>免费 · 透明背景</small>
                <strong>下载 PNG 图标</strong>
              </span>
              <span className="go"><ArrowRight size={18} /></span>
            </a>

            <div className="tags" style={{ margin: 0 }}>
              {icon.tags.map((t) => <span key={t} className="tag">#{t}</span>)}
            </div>

            <div className="actions">
              <LikeButton slug={icon.slug} large />
              <span>喜欢就点个赞吧</span>
            </div>
          </div>

          <HowTo title="怎么换上" plain />
        </div>
      </div>
    </main>
  );
}
