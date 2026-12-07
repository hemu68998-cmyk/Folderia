import Link from 'next/link';
import { ALL_TAGS, ICONS, formatNo } from '@/lib/icons';
import { SITE } from '@/lib/site';
import { Gallery } from '@/components/Gallery';
import { HowTo } from '@/components/HowTo';
import { ArrowRight } from '@/components/Icons';
import { COLLECTIONS } from '@/lib/collections';
import { CollectionCard } from '@/components/CollectionCard';

export default function Home() {
  const featured = ['buldak-01', 'sheet-01-02', 'sheet-01-04', 'sheet-01-16']
    .map((slug) => ICONS.find((icon) => icon.slug === slug))
    .filter((icon): icon is (typeof ICONS)[number] => Boolean(icon));

  return (
    <main>
      <section className="hero wrap">
        <h1>{SITE.name}</h1>
        <h2>{SITE.tagline}</h2>
        <p>{SITE.intro}</p>
        <div className="hero-actions">
          <Link href="#gallery" className="btn btn-accent">开始挑图标 <ArrowRight /></Link>
          <Link href="#how" className="btn btn-lg">怎么换？</Link>
        </div>
      </section>

      <section className="section wrap" aria-labelledby="collections-title">
        <div className="section-head">
          <h3 id="collections-title">值得收藏的合集</h3>
          <Link href="/collections" className="btn">显示全部 <ArrowRight /></Link>
        </div>
        <div className="collections">
          {COLLECTIONS.slice(0, 3).map((c) => <CollectionCard key={c.slug} collection={c} />)}
        </div>
      </section>

      <section className="section wrap" aria-labelledby="featured-title">
        <div className="section-head">
          <h3 id="featured-title">这周最想推荐的</h3>
        </div>
        <div className="featured">
          {featured.map((icon) => (
            <Link key={icon.slug} href={`/icons/${icon.slug}`} className="card tile">
              <span className="mono">No. {formatNo(icon.no)}</span>
              <img src={icon.src} alt={icon.name} width={1024} height={1024} />
              <strong>{icon.name}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className="section wrap" id="how" aria-labelledby="how-title">
        <div className="section-head">
          <h3 id="how-title">三步换上，不用装任何软件</h3>
        </div>
        <HowTo />
      </section>

      <section className="section wrap" id="gallery" aria-labelledby="gallery-title">
        <div className="section-head">
          <h3 id="gallery-title">挑一个喜欢的</h3>
          <span className="count">共 {ICONS.length} 个</span>
        </div>
        <Gallery icons={ICONS} tags={ALL_TAGS} />
      </section>
    </main>
  );
}
