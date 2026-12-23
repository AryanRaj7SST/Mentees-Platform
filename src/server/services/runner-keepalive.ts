import { getRunnerUrls } from '@/lib/env';
import { prisma } from '@/lib/prisma';

export const RUNNER_SETTINGS_CACHE_TTL_MS = 30_000;

interface RunnerRoutingCache {
  key: string;
  enabledUrls: string[];
  fetchedAt: number;
  inflightKey: string | null;
  inflight: Promise<string[]> | null;
}

const globalForRunnerSettings = globalThis as unknown as {
  runnerSettingsCache?: RunnerRoutingCache;
};

function getCache(): RunnerRoutingCache {
  if (!globalForRunnerSettings.runnerSettingsCache) {
    globalForRunnerSettings.runnerSettingsCache = {
      key: '',
      enabledUrls: [],
      fetchedAt: 0,
      inflightKey: null,
      inflight: null,
    };
  }
  return globalForRunnerSettings.runnerSettingsCache;
}

export function invalidateRunnerSettingsCache(): void {
  const cache = getCache();
  cache.key = '';
  cache.enabledUrls = [];
  cache.fetchedAt = 0;
  cache.inflightKey = null;
  cache.inflight = null;
}

export async function listRunnerSettings(urls = getRunnerUrls()) {
  if (!urls.length) return [];
  const settings = await prisma.runnerSetting.findMany({
    where: { url: { in: urls } },
    select: { url: true, enabled: true },
  });
  const enabledByUrl = new Map(settings.map(({ url, enabled }) => [url, enabled]));
  return urls.map((url) => ({ url, enabled: enabledByUrl.get(url) ?? true }));
}

async function loadEnabledRunnerUrls(configured: string[]): Promise<string[]> {
  const key = configured.join('\n');
  const cache = getCache();
  const now = Date.now();
  if (cache.key === key && cache.fetchedAt > 0 && now - cache.fetchedAt < RUNNER_SETTINGS_CACHE_TTL_MS) {
    return cache.enabledUrls;
  }

  if (cache.inflight && cache.inflightKey === key) {
    return cache.inflight;
  }

  const load = (async () => {
    try {
      const settings = await listRunnerSettings(configured);
      const enabled = settings.filter(({ enabled }) => enabled).map(({ url }) => url);
      cache.key = key;
      cache.enabledUrls = enabled;
      cache.fetchedAt = Date.now();
      return enabled;
    } catch {
      return configured;
    } finally {
      if (cache.inflightKey === key) {
        cache.inflightKey = null;
        cache.inflight = null;
      }
    }
  })();

  cache.inflightKey = key;
  cache.inflight = load;
  return load;
}

/**
 * Resolve runner URLs eligible for test-run routing (initial attempt, failover,
 * and retries), cached for at most 30 seconds.
 *
 * Fail-open rules:
 * - If every configured runner is disabled, return all configured runners.
 * - If runner settings cannot be read, return all configured runners.
 */
export async function getActiveRunnerUrls(): Promise<string[]> {
  const configured = getRunnerUrls();
  if (!configured.length) return [];

  const enabled = await loadEnabledRunnerUrls(configured);
  return enabled.length > 0 ? enabled : configured;
}

/**
 * Read current settings for each health check, including checks on other server instances.
 *
 * - Disabled runners are never included (even when every runner is disabled).
 * - If runner settings cannot be read, return all configured runners.
 */
export async function getHealthCheckRunnerUrls(): Promise<string[]> {
  const configured = getRunnerUrls();
  try {
    const settings = await listRunnerSettings(configured);
    return settings.filter(({ enabled }) => enabled).map(({ url }) => url);
  } catch {
    return configured;
  }
}

export async function checkRunnerHealth(url: string) {
  try {
    const response = await fetch(`${url}/health`, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5_000),
    });
    await response.body?.cancel();
    return { url, healthy: response.ok };
  } catch {
    return { url, healthy: false };
  }
}
