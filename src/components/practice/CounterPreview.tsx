'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';

export function CounterPreview() {
  const [count, setCount] = useState(0);
  const lines = [
    <>
      <span className="text-violet-300">let</span> count = <span className="text-amber-200">0</span>;
    </>,
    '',
    <>
      btn.<span className="text-sky-300">addEventListener</span>(
      <span className="text-emerald-300">&apos;click&apos;</span>, () =&gt; {'{'}
    </>,
    '  count++;',
    '  countEl.textContent = count;',
    '});',
  ];
  return (
    <section
      aria-label="Click Counter preview"
      className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex h-14 items-center justify-between border-b border-white/10 bg-[#152338] px-5">
        <div className="flex items-center gap-3 text-sm font-medium text-white">
          <span className="font-mono text-slate-300">01</span>Click Counter
        </div>
        <Link
          href="/practice/tasks/dom-1"
          className="flex min-h-10 items-center gap-2 text-sm text-blue-200 hover:text-white"
        >
          Open exercise
          <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="overflow-auto bg-[#101e33] py-6 font-mono text-xs leading-6 text-slate-100 sm:text-[15px] sm:leading-7">
        {lines.map((line, index) => (
          <div key={index} className="flex w-max min-w-full whitespace-pre pr-6">
            <span
              className="mr-3 w-6 shrink-0 select-none text-right text-[#869bb6] sm:mr-5 sm:w-10"
              aria-hidden
            >
              {index + 1}
            </span>
            {line}
          </div>
        ))}
      </div>
      <div className="flex min-h-20 items-center gap-4 px-5">
        <button
          onClick={() => setCount((c) => c + 1)}
          className="min-h-10 rounded-md border border-slate-300 px-4 text-sm font-medium hover:bg-slate-100"
        >
          Click me
        </button>
        <output aria-label="Click count" className="font-mono text-2xl">
          {count}
        </output>
        <button
          aria-label="Reset counter"
          title="Reset counter"
          onClick={() => setCount(0)}
          className="ml-auto grid h-10 w-10 place-items-center rounded-md text-slate-500 hover:bg-slate-100"
        >
          <RotateCcw size={16} />
        </button>
      </div>
    </section>
  );
}
