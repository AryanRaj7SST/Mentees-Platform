import { requireAuth } from '@/lib/authz';
import { problems } from '@/components/practice/library';
import { ProblemList } from '@/components/practice/ProblemList';

export default async function Practice() {
  const user = await requireAuth();
  return <ProblemList problems={problems} userId={user.id} />;
}
