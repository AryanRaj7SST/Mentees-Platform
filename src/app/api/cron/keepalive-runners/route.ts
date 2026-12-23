import { timingSafeEqual } from 'node:crypto';
import { handler, notFound, ok, unauthorized } from '@/lib/http';
import { listRunnerSettings } from '@/server/services/runner-keepalive';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = handler(async (request: Request) => {
  const secret = process.env.KEEPALIVE_SECRET;
  if (!secret?.trim()) throw notFound();

  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get('authorization') ?? '');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    throw unauthorized('Invalid keepalive credentials.');
  }

  const runners = await listRunnerSettings();
  return ok(
    { urls: runners.filter(({ enabled }) => enabled).map(({ url }) => url) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
});
