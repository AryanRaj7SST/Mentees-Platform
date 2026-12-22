import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CounterPreview } from '@/components/practice/CounterPreview';
import { problems } from '@/components/practice/library';

export default function StudentHome() {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid items-center gap-8 py-4 md:grid-cols-[0.85fr_1.15fr] md:gap-12 md:py-12 lg:gap-20 lg:py-16">
        <section>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-slate-950 lg:text-5xl">
            JavaScript practice
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-600 lg:text-lg lg:leading-8">
            Work through {problems.length} exercises on the DOM and asynchronous JavaScript. Run tests and
            compare solutions at your own pace.
          </p>
          <Link
            href="/practice"
            className="mt-8 inline-flex h-12 items-center gap-4 rounded-md bg-blue-600 px-5 font-medium text-white hover:bg-blue-700"
          >
            Browse exercises <ArrowRight size={16} />
          </Link>
        </section>
        <CounterPreview />
      </div>
      <section className="mt-6 flex flex-wrap items-center justify-between gap-6 border-t border-slate-200 py-8 md:mt-0 md:py-10">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Exams</h2>
          <p className="mt-2 leading-6 text-slate-600">
            Check your schedule, start an assigned exam or resume one in progress.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex h-12 items-center gap-4 rounded-md border border-slate-300 bg-white px-5 font-medium hover:bg-slate-100"
        >
          View exams <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  );
}
