import { RunnerKeepalivePanel } from '@/components/admin/RunnerKeepalivePanel';
import { requireAdmin } from '@/lib/authz';
import { listRunnerSettings } from '@/server/services/runner-keepalive';

export const dynamic = 'force-dynamic';

export default async function RunnersPage() {
  await requireAdmin();
  const runners = await listRunnerSettings();

  return (
    <section className="space-y-5" aria-labelledby="runner-heading">
      <div>
        <h1 id="runner-heading" className="text-xl font-semibold text-slate-900">
          Runners
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Health checks and scheduled keepalive skip disabled runners. Test-run routing changes apply within
          30 seconds.
        </p>
        <p
          role="note"
          className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
        >
          Test runs fall back to all configured runners when every runner is off. If settings cannot be read,
          health checks and test runs use all configured runners.
        </p>
      </div>
      <RunnerKeepalivePanel initialRunners={runners} />
    </section>
  );
}
