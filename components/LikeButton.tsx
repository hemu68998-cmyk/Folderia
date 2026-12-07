'use client';

import { useLikes } from './LikesProvider';
import { Heart } from './Icons';

export function LikeButton({ slug, large = false }: { slug: string; large?: boolean }) {
  const { likes, ready, toggle } = useLikes();
  const like = likes[slug] ?? { count: 0, liked: false };
  return (
    <button
      type="button"
      className={`like${large ? ' like-lg' : ''}`}
      aria-pressed={like.liked}
      aria-label={`${like.liked ? '取消点赞' : '点赞'}，当前 ${like.count} 个赞`}
      onClick={(e) => {
        // 卡片整体是链接，点赞时不要跳转
        e.preventDefault();
        e.stopPropagation();
        toggle(slug);
      }}
    >
      <Heart size={large ? 18 : 15} filled={like.liked} />
      {ready ? like.count : '–'}
    </button>
  );
}
