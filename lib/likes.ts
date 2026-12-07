import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

// 点赞存储：每个图标一个集合，成员是访客 ID 的哈希，点赞数 = 集合大小。
// 同一个访客重复点赞不会重复计数。
// 线上：Upstash Redis（在 Vercel 的 Storage 里一键接入，会自动注入下面的环境变量）
// 本地：没有配置 Redis 时，存到 .data/likes.json，方便开发

const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const SALT = process.env.LIKE_SALT ?? 'folder-icons';

const key = (slug: string) => `likes:${slug}`;

export function visitorHash(visitorId: string) {
  return createHash('sha256').update(SALT + visitorId).digest('hex').slice(0, 24);
}

async function redis(commands: (string | number)[][]) {
  const res = await fetch(`${REDIS_URL}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
}

// 本地文件存储：{ slug: [visitorHash, ...] }
const FILE = path.join(process.cwd(), '.data', 'likes.json');
async function readFile(): Promise<Record<string, string[]>> {
  try {
    return JSON.parse(await fs.readFile(FILE, 'utf8'));
  } catch {
    return {};
  }
}
async function writeFile(data: Record<string, string[]>) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(data));
}

export async function getCounts(slugs: string[], visitor?: string) {
  if (REDIS_URL && REDIS_TOKEN) {
    const cmds = slugs.flatMap((s) => [['SCARD', key(s)], ...(visitor ? [['SISMEMBER', key(s), visitor]] : [])]);
    const res = await redis(cmds);
    const step = visitor ? 2 : 1;
    return Object.fromEntries(
      slugs.map((s, i) => [s, { count: Number(res[i * step]), liked: visitor ? res[i * step + 1] === 1 : false }])
    );
  }
  const data = await readFile();
  return Object.fromEntries(
    slugs.map((s) => [s, { count: data[s]?.length ?? 0, liked: visitor ? Boolean(data[s]?.includes(visitor)) : false }])
  );
}

export async function setLike(slug: string, visitor: string, liked: boolean) {
  if (REDIS_URL && REDIS_TOKEN) {
    const [, count] = await redis([[liked ? 'SADD' : 'SREM', key(slug), visitor], ['SCARD', key(slug)]]);
    return { count: Number(count), liked };
  }
  const data = await readFile();
  const set = new Set(data[slug] ?? []);
  if (liked) set.add(visitor);
  else set.delete(visitor);
  data[slug] = [...set];
  await writeFile(data);
  return { count: set.size, liked };
}
