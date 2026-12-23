'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card } from '@/components/ui';
import { api, apiPatch, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

type Runner = { url: string; enabled: boolean };
type Health = { url: string; healthy: boolean };
const endpoint = '/api/admin/runners';

export function RunnerKeepalivePanel({ initialRunners }: { initialRunners: Runner[] }) {
  const [runners, setRunners] = useState(initialRunners);
  const [health, setHealth] = useState<Record<string, boolean>>({});
  const [checking, setChecking] = useState(false);
  const [healthError, setHealthError] = useState('');
  const [saving, setSaving] = useState<string[]>([]);
  const [saveErrors, setSaveErrors] = useState<Record<string, string>>({});

  const refreshHealth = useCallback(async () => {
    setChecking(true);
    setHealthError('');
    try {
      const { health: checks } = await api<{ health: Health[] }>(endpoint, { cache: 'no-store' });
      setHealth(Object.fromEntries(checks.map(({ url, healthy }) => [url, healthy])));
    } catch (error) {
      setHealth({});
      setHealthError(error instanceof ApiError ? error.message : 'Unable to check runner health.');
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (initialRunners.some(({ enabled }) => enabled)) void refreshHealth();
  }, [initialRunners, refreshHealth]);

  async function toggleRunner(runner: Runner) {
    const { url } = runner;
    setSaving((current) => [...current, url]);
    setSaveErrors((current) => ({ ...current, [url]: '' }));
    try {
      const updated = await apiPatch<Runner>(endpoint, { url, enabled: !runner.enabled });
      setRunners((current) => current.map((row) => (row.url === url ? updated : row)));
    } catch (error) {
      setSaveErrors((current) => ({
        ...current,
        [url]: error instanceof ApiError ? error.message : 'Unable to save this setting.',
      }));
    } finally {
      setSaving((current) => current.filter((entry) => entry !== url));
    }
  }

  const enabledCount = runners.filter(({ enabled }) => enabled).length;
  const monthlyHours = enabledCount * 730;

  return (
    <div className="space-y-4">
      <dl aria-live="polite" className="grid gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <dt className="text-sm text-slate-600">Enabled runners</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">
            {enabledCount} <span className="text-sm font-normal text-slate-500">/ {runners.length}</span>
          </dd>
        </Card>
        <Card className="p-4">
          <dt className="text-sm text-slate-600">Estimated monthly hours</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{monthlyHours.toLocaleString('en-US')}</dd>
        </Card>
      </dl>
      {monthlyHours > 750 && (
        <p
          role="status"
          className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
        >
          Estimated usage exceeds 750 hours per month.
        </p>
      )}
      {runners.length !== 6 && (
        <p className="text-sm text-slate-600">
          {runners.length === 1 ? '1 runner is' : `${runners.length} runners are`} configured. Expected 6.
          Check <code>RUNNER_URLS</code>.
        </p>
      )}
      {runners.length > 0 && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
            <div>
              <h2 className="font-semibold text-slate-900">Configured runners</h2>
              <p className="text-sm text-slate-600">Health checks skip runners marked Off.</p>
            </div>
            <Button
              variant="secondary"
              className="min-h-11"
              disabled={checking || enabledCount === 0}
              onClick={() => void refreshHealth()}
            >
              {checking ? 'Checking health…' : 'Check health statuses'}
            </Button>
          </div>
          {healthError && (
            <p className="px-4 pt-3 text-sm text-rose-700" role="alert">
              {healthError}
            </p>
          )}
          <ul className="divide-y divide-slate-200">
            {runners.map((runner) => {
              const { url, enabled } = runner;
              const status = health[url];
              const pending = saving.includes(url);
              return (
                <li key={url} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
                  <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                    <p className="break-all font-mono text-sm text-slate-900">{url}</p>
                    {saveErrors[url] && (
                      <p className="mt-1 text-sm text-rose-700" role="alert">
                        {saveErrors[url]}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 sm:w-28">
                    <Badge tone={!enabled || status === undefined ? 'neutral' : status ? 'ok' : 'bad'}>
                      {!enabled
                        ? 'Off'
                        : checking
                          ? 'Checking…'
                          : status === undefined
                            ? 'Not checked'
                            : status
                              ? 'Healthy'
                              : 'Unreachable'}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={`Enable runner ${url}`}
                    aria-checked={enabled}
                    aria-busy={pending}
                    disabled={pending}
                    onClick={() => void toggleRunner(runner)}
                    className="ml-auto flex min-h-11 min-w-24 shrink-0 items-center justify-end gap-2 rounded-md text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
                  >
                    <span>{pending ? 'Saving…' : enabled ? 'On' : 'Off'}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'relative h-6 w-11 rounded-full',
                        enabled ? 'bg-blue-600' : 'bg-slate-500',
                      )}
                    >
                      <span
                        className={cn(
                          'absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white motion-safe:transition-transform',
                          enabled && 'translate-x-5',
                        )}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
