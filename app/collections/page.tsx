import type { Metadata } from 'next';
import Link from 'next/link';
import { COLLECTIONS } from '@/lib/collections';
import { SITE } from '@/lib/site';
import { CollectionCard } from '@/components/CollectionCard';
import { ArrowLeft } from '@/components/Icons';

export const metadata: Metadata = {
  title: `全部合集 · ${SITE.name}`,
  description: '按风格挑选 Mac 文件夹图标，一整套搭配着用。',
};

export default function CollectionsPage() {
  return (
    <main className="wrap">
      <div className="collection-hero">
        <Link href="/" className="btn back"><ArrowLeft />返回首页</Link>
        <h1>全部合集</h1>
        <p>共 {COLLECTIONS.length} 个合集，挑一套喜欢的，给桌面换个心情。</p>
      </div>
      <section className="section" style={{ paddingTop: 0 }} aria-label="全部图标合集">
        <div className="collections">
          {COLLECTIONS.map((c) => <CollectionCard key={c.slug} collection={c} />)}
        </div>
      </section>
    </main>
  );
}
