import Link from 'next/link';
import { formatNo, type Icon } from '@/lib/icons';
import { LikeButton } from './LikeButton';

export function IconCard({ icon, isNew }: { icon: Icon; isNew?: boolean }) {
  return (
    <Link href={`/icons/${icon.slug}`} className="card icon-card">
      <div className="thumb">
        <img src={icon.src} alt={icon.name} width={1024} height={1024} loading="lazy" />
      </div>
      <div className="meta">
        <div className="row">
          <span className="mono">No. {formatNo(icon.no)}</span>
          <LikeButton slug={icon.slug} />
        </div>
        <span className="name">{icon.name}</span>
        <span className="hash">{icon.tags.map((t) => `#${t}`).join('  ')}</span>
      </div>
    </Link>
  );
}
