'use client';

import { useRouter } from 'next/navigation';
import { Shuffle } from './Icons';

export function RandomButton({ slugs, current }: { slugs: string[]; current: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn"
      onClick={() => {
        const pool = slugs.filter((s) => s !== current);
        router.push(`/icons/${pool[Math.floor(Math.random() * pool.length)]}`);
      }}
    >
      <Shuffle />
      随便看看
    </button>
  );
}
