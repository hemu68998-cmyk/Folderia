import { NextResponse } from 'next/server';
import { ICONS } from '@/lib/icons';
import { getCounts } from '@/lib/likes';
import { getVisitor } from '@/lib/visitor';

export const dynamic = 'force-dynamic';

// 所有图标的点赞数，以及当前访客点过哪些
export async function GET() {
  const visitor = await getVisitor({ create: false });
  const counts = await getCounts(ICONS.map((i) => i.slug), visitor);
  return NextResponse.json(counts);
}
