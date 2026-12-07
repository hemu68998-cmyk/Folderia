import { NextResponse } from 'next/server';
import { getIcon } from '@/lib/icons';
import { setLike } from '@/lib/likes';
import { getVisitor } from '@/lib/visitor';

// 点赞 / 取消点赞：body 为 { liked: boolean }
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getIcon(slug)) return NextResponse.json({ error: '图标不存在' }, { status: 404 });

  let liked: unknown;
  try {
    ({ liked } = await req.json());
  } catch {
    return NextResponse.json({ error: '请求格式不对' }, { status: 400 });
  }
  if (typeof liked !== 'boolean') return NextResponse.json({ error: 'liked 必须是 true 或 false' }, { status: 400 });

  const visitor = await getVisitor({ create: true });
  try {
    return NextResponse.json(await setLike(slug, visitor!, liked));
  } catch (err) {
    console.error('点赞失败', err);
    return NextResponse.json({ error: '点赞暂时不可用' }, { status: 503 });
  }
}
