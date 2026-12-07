import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { COLLECTIONS, getCollection } from '@/lib/collections';
import { SITE } from '@/lib/site';
import { Gallery } from '@/components/Gallery';
import { ArrowLeft } from '@/components/Icons';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCollection((await params).slug);
  return { title: c ? `${c.name} · ${SITE.name}` : SITE.name, description: c?.description };
}

export default async function CollectionPage({ params }: Props) {
  const c = getCollection((await params).slug);
  if (!c) notFound();
  const tags = [...new Set(c.icons.flatMap((i) => i.tags))];

  return (
    <main className="wrap">
      <div className="collection-hero">
        <Link href="/collections" className="btn back"><ArrowLeft />全部合集</Link>
        <h1>{c.name}</h1>
        <p>{c.description} 共 {c.icons.length} 个图标。</p>
      </div>
      <section className="section" style={{ paddingTop: 0 }}>
        <Gallery icons={c.icons} tags={tags} />
      </section>
    </main>
  );
}
