import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/authz';
import { StudentHeader } from '@/components/StudentHeader';
import { signOutAction } from '@/app/actions/auth';

export const dynamic = 'force-dynamic';

/**
 * Server-side gate for every student surface. The middleware only redirects
 * unauthenticated visitors for UX; this is the check that matters.
 */
export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  return (
    <div className="student-ui min-h-screen">
      <StudentHeader admin={user.role === 'ADMIN'}>
        <div className="hidden text-right lg:block">
          <p className="text-sm font-medium">{user.name ?? user.email}</p>
          <p className="text-xs text-slate-500">
            {user.email}
            {user.batch ? ' · ' + user.batch : ''}
          </p>
        </div>
        <form action={signOutAction}>
          <button className="h-9 rounded-md border border-slate-200 px-3 text-sm font-medium hover:bg-slate-100">
            Sign out
          </button>
        </form>
      </StudentHeader>
      <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-10">
        {children}
      </main>
    </div>
  );
}
