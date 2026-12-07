import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { visitorHash } from './likes';

const COOKIE = 'vid';

// 每个浏览器一个匿名 ID，存在 httpOnly cookie 里，用来给点赞去重。不需要登录
export async function getVisitor({ create }: { create: boolean }) {
  const jar = await cookies();
  let id = jar.get(COOKIE)?.value;
  if (!id && create) {
    id = randomUUID();
    jar.set(COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 365 * 2, path: '/' });
  }
  return id ? visitorHash(id) : undefined;
}
