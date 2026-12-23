import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as adminHealth, PATCH } from '@/app/api/admin/runners/route';
import { GET as enabledRunners } from '@/app/api/cron/keepalive-runners/route';
import { GET as apiHealth, HEAD as apiHealthHead } from '@/app/api/health/route';
import { runOnRunner, runnerHealth, runnerPoolHealth, type RunnerRequest } from '@/lib/runner-client';
import {
  getActiveRunnerUrls,
  invalidateRunnerSettingsCache,
  listRunnerSettings,
  RUNNER_SETTINGS_CACHE_TTL_MS,
} from '@/server/services/runner-keepalive';

const db = vi.hoisted(() => ({
  runnerSetting: { findMany: vi.fn(), upsert: vi.fn() },
  auditLog: { create: vi.fn() },
  $queryRaw: vi.fn(async () => [{ '?column?': 1 }]),
  $transaction: vi.fn(async (writes: Promise<unknown>[]) => Promise.all(writes)),
}));
vi.mock('@/lib/prisma', () => ({ prisma: db }));
vi.mock('@/lib/authz', () => ({ requireAdmin: async () => ({ id: 'admin-id' }) }));

const first = 'https://runner-a.example.test';
const second = 'https://runner-b.example.test';
const stale = 'https://old-runner.example.test';
const secret = 'local-test-secret';
const listRequest = (token?: string) =>
  new Request('http://localhost/api/cron/keepalive-runners', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
const changeRequest = (url: string, enabled: boolean) =>
  new Request('http://localhost/api/admin/runners', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, enabled }),
  });

beforeEach(() => {
  vi.clearAllMocks();
  invalidateRunnerSettingsCache();
  vi.stubEnv('RUNNER_URLS', `${first}/, ${second}, ${first}`);
  vi.stubEnv('KEEPALIVE_SECRET', secret);
  vi.stubEnv('RUNNER_SECRET', 'test-secret-at-least-32-chars-long-123456');
  db.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
  db.runnerSetting.findMany.mockResolvedValue([
    { url: first, enabled: false },
    { url: stale, enabled: true },
  ]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('runner keepalive settings', () => {
  it('lists only configured URLs and defaults an unsaved URL to on', async () => {
    expect(await listRunnerSettings()).toEqual([
      { url: first, enabled: false },
      { url: second, enabled: true },
    ]);
    expect(db.runnerSetting.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { url: { in: [first, second] } } }),
    );
  });

  it('rejects a URL outside the configured list before writing anything', async () => {
    expect((await PATCH(changeRequest(stale, false))).status).toBe(400);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('updates the setting and records the admin and audit entry in one transaction', async () => {
    db.runnerSetting.upsert.mockResolvedValue({ url: second, enabled: false });
    const response = await PATCH(changeRequest(second, false));
    expect(await response.json()).toEqual({ url: second, enabled: false });
    expect(db.runnerSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { url: second },
        update: { enabled: false, updatedBy: 'admin-id' },
      }),
    );
    expect(db.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'admin-id',
        action: 'runner.keepalive_updated',
        metadata: { url: second, enabled: false },
      }),
    });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });

  it('never checks disabled runner health, even with includeDisabled=true', async () => {
    const probe = vi.fn(async (_url: string) => new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', probe);
    const healthUrl = 'http://localhost/api/admin/runners';

    expect(await (await adminHealth(new Request(healthUrl))).json()).toEqual({
      health: [{ url: second, healthy: true }],
    });
    expect(await (await adminHealth(new Request(healthUrl + '?includeDisabled=true'))).json()).toEqual({
      health: [{ url: second, healthy: true }],
    });
    expect(probe).toHaveBeenCalledTimes(2);
    expect(probe).toHaveBeenCalledWith(second + '/health', expect.objectContaining({ redirect: 'error' }));
    expect(probe.mock.calls.some(([url]) => String(url).startsWith(first))).toBe(false);
  });
});

describe('keepalive cron list', () => {
  it('returns 404 when no secret is configured and does not read the database', async () => {
    vi.stubEnv('KEEPALIVE_SECRET', '');
    expect((await enabledRunners(listRequest(secret))).status).toBe(404);
    expect(db.runnerSetting.findMany).not.toHaveBeenCalled();
  });

  it('rejects missing tokens and incorrect tokens of the same length', async () => {
    expect((await enabledRunners(listRequest())).status).toBe(401);
    expect((await enabledRunners(listRequest(secret.replace('local', 'wrong')))).status).toBe(401);
    expect(db.runnerSetting.findMany).not.toHaveBeenCalled();
  });

  it('returns only enabled configured URLs and disables caching', async () => {
    const response = await enabledRunners(listRequest(secret));
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ urls: [second] });
    db.runnerSetting.findMany.mockResolvedValue([
      { url: first, enabled: false },
      { url: second, enabled: false },
    ]);
    expect(await (await enabledRunners(listRequest(secret))).json()).toEqual({ urls: [] });
  });
});

const dummyRequest: RunnerRequest = {
  runId: 'routing-test-run',
  html: '<p>test</p>',
  css: '',
  js: '',
  spec: { version: 1, viewport: { width: 1280, height: 720 }, tests: [] },
};

const okRunResponse = () =>
  new Response(
    JSON.stringify({
      runId: dummyRequest.runId,
      status: 'COMPLETED',
      results: [{ id: 't1', testName: 'Test 1', passed: true, durationMs: 5 }],
      durationMs: 10,
      consoleLogs: [],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );

describe('test-run routing with runner_settings', () => {
  it('excludes a disabled runner across initial attempts, failover, and retries', async () => {
    const third = 'https://runner-c.example.test';
    vi.stubEnv('RUNNER_URLS', `${first}, ${second}, ${third}`);
    db.runnerSetting.findMany.mockResolvedValue([{ url: first, enabled: false }]);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    // Failover: second fails with 503 -> routes to third, never first.
    const failoverCalls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        failoverCalls.push(url);
        if (url.startsWith(second)) {
          return new Response('busy', { status: 503 });
        }
        return okRunResponse();
      }),
    );

    const failoverResult = await runOnRunner(dummyRequest, 5000, 0);
    expect(failoverResult.status).toBe('COMPLETED');
    expect(failoverCalls).toEqual([`${second}/run`, `${third}/run`]);

    // Retry: both enabled runners fail with network error on attempt 1, succeed on attempt 2, never hit first.
    const retryCalls: string[] = [];
    let attempt1Failed = false;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        retryCalls.push(url);
        if (!attempt1Failed) {
          if (retryCalls.length === 2) attempt1Failed = true;
          throw new TypeError('fetch failed: ECONNREFUSED');
        }
        return okRunResponse();
      }),
    );

    const retryResult = await runOnRunner(dummyRequest, 5000, 0);
    expect(retryResult.status).toBe('COMPLETED');
    expect(retryCalls).toEqual([`${second}/run`, `${third}/run`, `${second}/run`]);
  });

  it('caches routing settings for at most 30 seconds and invalidates on PATCH', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-23T10:00:00Z'));
    db.runnerSetting.findMany.mockResolvedValue([{ url: first, enabled: false }]);

    expect(await getActiveRunnerUrls()).toEqual([second]);
    vi.advanceTimersByTime(RUNNER_SETTINGS_CACHE_TTL_MS - 1);
    expect(await getActiveRunnerUrls()).toEqual([second]);
    expect(db.runnerSetting.findMany).toHaveBeenCalledTimes(1);

    // After 30 seconds, cache expires and re-reads DB.
    db.runnerSetting.findMany.mockResolvedValue([{ url: second, enabled: false }]);
    vi.advanceTimersByTime(1);
    expect(await getActiveRunnerUrls()).toEqual([first]);
    expect(db.runnerSetting.findMany).toHaveBeenCalledTimes(2);

    // Admin PATCH invalidates the cache immediately.
    db.runnerSetting.upsert.mockResolvedValue({ url: second, enabled: true });
    db.runnerSetting.findMany.mockResolvedValue([]);
    await PATCH(changeRequest(second, true));
    expect(await getActiveRunnerUrls()).toEqual([first, second]);
    expect(db.runnerSetting.findMany).toHaveBeenCalledTimes(3);
  });

  it('falls back to all configured runners for test runs when every runner is disabled, while keepalive pings nothing', async () => {
    db.runnerSetting.findMany.mockResolvedValue([
      { url: first, enabled: false },
      { url: second, enabled: false },
    ]);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    // Keepalive returns empty list.
    const cronResponse = await enabledRunners(listRequest(secret));
    expect(await cronResponse.json()).toEqual({ urls: [] });

    // Test run falls back to all configured runners.
    const calledUrls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        calledUrls.push(url);
        if (url.startsWith(first)) throw new TypeError('fetch failed: ECONNREFUSED');
        return okRunResponse();
      }),
    );

    const result = await runOnRunner(dummyRequest, 5000, 0);
    expect(result.status).toBe('COMPLETED');
    expect(calledUrls).toEqual([`${first}/run`, `${second}/run`]);
  });

  it('falls back to all configured runners when settings cannot be read (including after cache expiry)', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-23T10:00:00Z'));
    db.runnerSetting.findMany.mockResolvedValue([{ url: first, enabled: false }]);
    expect(await getActiveRunnerUrls()).toEqual([second]);

    // Expire cache and simulate DB read failure.
    vi.advanceTimersByTime(RUNNER_SETTINGS_CACHE_TTL_MS);
    db.runnerSetting.findMany.mockRejectedValue(new Error('DB connection lost'));
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const calledUrls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        calledUrls.push(url);
        if (url.startsWith(first)) throw new TypeError('fetch failed: ECONNREFUSED');
        return okRunResponse();
      }),
    );

    const result = await runOnRunner(dummyRequest, 5000, 0);
    expect(result.status).toBe('COMPLETED');
    expect(calledUrls).toEqual([`${first}/run`, `${second}/run`]);
  });
});

describe('health checks with runner_settings', () => {
  it('one disabled: never contacts the disabled runner via runnerPoolHealth, runnerHealth, or /api/health', async () => {
    db.runnerSetting.findMany.mockResolvedValue([{ url: first, enabled: false }]);
    const probe = vi.fn(async (url: string) => {
      if (url.endsWith('/health')) {
        return new Response(JSON.stringify({ status: 'ok', active: 0, queued: 0, capacity: 2 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(null, { status: 200 });
    });
    vi.stubGlobal('fetch', probe);

    const pool = await runnerPoolHealth();
    expect(pool).toEqual({
      status: 'ok',
      runners: [
        { host: 'runner-a.example.test', ok: true, detail: 'Off', disabled: true },
        { host: 'runner-b.example.test', ok: true, active: 0, queued: 0, capacity: 2 },
      ],
    });

    const simple = await runnerHealth();
    expect(simple).toEqual({ ok: true, detail: '1/1 enabled runners up' });

    const res = await apiHealth();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: 'ok',
      checks: { database: 'ok', runner: 'ok' },
    });

    expect(probe.mock.calls.length).toBeGreaterThan(0);
    expect(probe.mock.calls.some(([url]) => String(url).startsWith(first))).toBe(false);
  });

  it('reads current settings even when the test-run routing cache is warm', async () => {
    db.runnerSetting.findMany.mockResolvedValue([]);
    expect(await getActiveRunnerUrls()).toEqual([first, second]);

    db.runnerSetting.findMany.mockResolvedValue([{ url: first, enabled: false }]);
    const probe = vi.fn(async (_url: string) => new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', probe);

    expect((await runnerPoolHealth()).runners[0]).toMatchObject({ disabled: true, detail: 'Off' });
    expect(probe.mock.calls.map(([url]) => url)).toEqual([second + '/health', second + '/auth-check']);
    expect(probe).toHaveBeenCalledWith(second + '/health', expect.objectContaining({ redirect: 'error' }));
    expect(probe).toHaveBeenCalledWith(
      second + '/auth-check',
      expect.objectContaining({ redirect: 'error' }),
    );
  });

  it('skips a loopback fallback if that URL is disabled', async () => {
    const enabled = 'http://localhost:4000';
    const disabled = 'http://127.0.0.1:4000';
    vi.stubEnv('RUNNER_URLS', `${enabled},${disabled}`);
    db.runnerSetting.findMany.mockResolvedValue([{ url: disabled, enabled: false }]);
    const probe = vi.fn(async (_url: string) => new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', probe);

    expect((await runnerPoolHealth()).status).toBe('down');
    expect(probe.mock.calls.map(([url]) => url)).toEqual([enabled + '/health']);
  });

  it('all disabled: contacts no runner and /api/health stays ok (not degraded)', async () => {
    db.runnerSetting.findMany.mockResolvedValue([
      { url: first, enabled: false },
      { url: second, enabled: false },
    ]);
    const probe = vi.fn(async () => new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', probe);

    const pool = await runnerPoolHealth();
    expect(pool).toEqual({
      status: 'ok',
      runners: [
        { host: 'runner-a.example.test', ok: true, detail: 'Off', disabled: true },
        { host: 'runner-b.example.test', ok: true, detail: 'Off', disabled: true },
      ],
    });

    expect(await runnerHealth()).toEqual({ ok: true, detail: 'all runners off' });

    const getRes = await apiHealth();
    expect(getRes.status).toBe(200);
    expect(await getRes.json()).toEqual({
      status: 'ok',
      checks: { database: 'ok', runner: 'ok' },
    });

    const headRes = await apiHealthHead();
    expect(headRes.status).toBe(200);

    const adminRes = await adminHealth(new Request('http://localhost/api/admin/runners'));
    expect(await adminRes.json()).toEqual({ health: [] });

    expect(probe).not.toHaveBeenCalled();
  });

  it('unreadable settings: checks all configured runners as before', async () => {
    db.runnerSetting.findMany.mockRejectedValue(new Error('DB unreachable'));
    const probe = vi.fn(
      async (_url: string) => new Response(JSON.stringify({ status: 'ok' }), { status: 200 }),
    );
    vi.stubGlobal('fetch', probe);

    const pool = await runnerPoolHealth();
    expect(pool.status).toBe('ok');
    expect(pool.runners.every((r) => !r.disabled)).toBe(true);
    expect(probe.mock.calls.some(([url]) => String(url).startsWith(first + '/health'))).toBe(true);
    expect(probe.mock.calls.some(([url]) => String(url).startsWith(second + '/health'))).toBe(true);

    const adminRes = await adminHealth(new Request('http://localhost/api/admin/runners'));
    expect(await adminRes.json()).toEqual({
      health: [
        { url: first, healthy: true },
        { url: second, healthy: true },
      ],
    });
  });
});
