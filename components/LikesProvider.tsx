'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

type Like = { count: number; liked: boolean };
type Ctx = { likes: Record<string, Like>; ready: boolean; toggle: (slug: string) => void };

const LikesContext = createContext<Ctx>({ likes: {}, ready: false, toggle: () => {} });

// 页面加载时拉一次全部点赞数；点赞时先乐观更新，接口失败再回滚
export function LikesProvider({ children }: { children: React.ReactNode }) {
  const [likes, setLikes] = useState<Record<string, Like>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetch('/api/likes')
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => setLikes(data))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const toggle = useCallback((slug: string) => {
    setLikes((prev) => {
      const cur = prev[slug] ?? { count: 0, liked: false };
      const next = { count: cur.count + (cur.liked ? -1 : 1), liked: !cur.liked };
      fetch(`/api/likes/${slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ liked: next.liked }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(r)))
        .then((saved: Like) => setLikes((p) => ({ ...p, [slug]: saved })))
        .catch(() => setLikes((p) => ({ ...p, [slug]: cur })));
      return { ...prev, [slug]: next };
    });
  }, []);

  return <LikesContext.Provider value={{ likes, ready, toggle }}>{children}</LikesContext.Provider>;
}

export const useLikes = () => useContext(LikesContext);
