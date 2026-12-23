import { z } from 'zod';
import { requireAdmin } from '@/lib/authz';
import { getRunnerUrls } from '@/lib/env';
import { badRequest, handler, ok, readJson } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { parseOrThrow } from '@/lib/validation';
import { clientIp } from '@/server/services/audit';
import {
  checkRunnerHealth,
  getHealthCheckRunnerUrls,
  invalidateRunnerSettingsCache,
} from '@/server/services/runner-keepalive';

export const dynamic = 'force-dynamic';

const runnerInput = z.object({ url: z.string().min(1), enabled: z.boolean() }).strict();

export const GET = handler(async (_request: Request) => {
  await requireAdmin();
  const enabledUrls = await getHealthCheckRunnerUrls();
  const health = await Promise.all(enabledUrls.map((url) => checkRunnerHealth(url)));
  return ok({ health }, { headers: { 'Cache-Control': 'no-store' } });
});

export const PATCH = handler(async (request: Request) => {
  const admin = await requireAdmin();
  const { url, enabled } = parseOrThrow(runnerInput, await readJson(request, 8192));
  if (!getRunnerUrls().includes(url)) throw badRequest('Runner URL is not configured.');

  const [setting] = await prisma.$transaction([
    prisma.runnerSetting.upsert({
      where: { url },
      create: { url, enabled, updatedBy: admin.id },
      update: { enabled, updatedBy: admin.id },
      select: { url: true, enabled: true },
    }),
    prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'runner.keepalive_updated',
        entity: 'RunnerSetting',
        metadata: { url, enabled },
        ip: clientIp(request),
      },
    }),
  ]);
  invalidateRunnerSettingsCache();
  return ok(setting);
});
