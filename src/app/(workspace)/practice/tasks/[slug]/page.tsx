import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/authz';
import { exercises } from '@/components/practice/library';
import { ExerciseWorkspace } from '@/components/practice/ExerciseWorkspace';

export default async function Task({ params }: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  const { slug } = await params;
  const exercise = exercises.find((q) => q.id === slug);
  if (!exercise) notFound();
  const items = exercises.filter((q) => q.topic === exercise.topic);
  const index = items.indexOf(exercise);
  return (
    <ExerciseWorkspace
      key={exercise.id}
      exercise={exercise}
      userId={user.id}
      problemNumber={exercises.indexOf(exercise) + 1}
      order={index + 1}
      total={items.length}
      previous={items[index - 1]?.id}
      next={items[index + 1]?.id}
    />
  );
}
