'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowUpDown, CheckCircle2, ChevronDown, Circle, Dices, Search, X } from 'lucide-react';
import type { Problem } from './library';
import styles from './practice.module.css';

const topics = ['All', 'DOM', 'Asynchronous JavaScript'] as const;
const tones = { Easy: 'text-teal-700', Medium: 'text-amber-700', Hard: 'text-rose-600' };
const levels = Object.keys(tones);

function Filter({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label
      className={`relative flex min-h-11 items-center rounded-md border transition-colors focus-within:ring-2 focus-within:ring-blue-600 ${value ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'}`}
    >
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-full min-h-11 w-full cursor-pointer appearance-none rounded-md bg-transparent pl-3 pr-8 text-sm font-medium focus-visible:outline-none"
      >
        <option value="">{label}</option>
        {options.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <ChevronDown aria-hidden size={15} className="pointer-events-none absolute right-3" />
    </label>
  );
}

export function ProblemList({ problems, userId }: { problems: Problem[]; userId: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const query = params.get('q') ?? '';
  const topic = params.get('topic') || 'All';
  const category = params.get('category') ?? '';
  const difficulty = params.get('difficulty') ?? '';
  const status = params.get('status') ?? '';
  const sort = params.get('sort');
  const [solved, setSolved] = useState<Set<string>>(new Set());
  useEffect(() => {
    function refresh() {
      try {
        setSolved(
          new Set(
            problems
              .filter((p) => localStorage.getItem('solved:v1:' + userId + ':' + p.id) === 'yes')
              .map((p) => p.id),
          ),
        );
      } catch {
        /* Storage is optional. */
      }
    }
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [problems, userId]);
  function update(key: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (key === 'topic') next.delete('category');
    if (value && !(key === 'topic' && value === 'All')) next.set(key, value);
    else next.delete(key);
    window.history.replaceState(null, '', next.size ? '?' + next : '/practice');
  }
  const group = problems.filter((p) => topic === 'All' || p.topic === topic);
  const categories = Array.from(new Set(group.map((p) => p.category))).sort();
  const words = query.toLowerCase().trim().split(/\s+/);
  const rows = group.filter((p) => {
    const text = [p.number, p.id, p.title, p.category, p.topic].join(' ').toLowerCase();
    return (
      (!category || category === p.category) &&
      (!difficulty || difficulty === p.difficulty) &&
      (!status || solved.has(p.id) === (status === 'Solved')) &&
      words.every((word) => text.includes(word.replace(/^#/, '')))
    );
  });
  if (sort)
    rows.sort(
      (a, b) => (levels.indexOf(a.difficulty) - levels.indexOf(b.difficulty)) * (sort === 'asc' ? 1 : -1),
    );
  const suffix = params.size ? '?' + params.toString() : '';
  const clear = () => window.history.replaceState(null, '', '/practice');
  return (
    <section className={`mx-auto max-w-6xl pb-12 ${styles.enter}`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Practice problems</h1>
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <div className="h-1.5 w-28 overflow-hidden rounded bg-slate-200">
            <div
              className="h-full origin-left bg-blue-600 motion-safe:transition-transform"
              style={{ transform: 'scaleX(' + solved.size / problems.length + ')' }}
            />
          </div>
          <span>
            <strong className="font-medium text-slate-900">{solved.size}</strong> / {problems.length} solved
          </span>
        </div>
      </div>
      <nav
        aria-label="Topics"
        className="mb-5 flex justify-between gap-2 border-b border-slate-200 sm:justify-start sm:gap-8"
      >
        {topics.map((name) => (
          <button
            key={name}
            aria-pressed={topic === name}
            onClick={() => update('topic', name)}
            className={`inline-flex min-h-11 items-center gap-2 border-b-2 text-sm font-medium ${topic === name ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
          >
            {name === 'All' ? 'All' : name}
            {name !== 'All' && (
              <span className="hidden font-mono text-xs text-slate-500 sm:inline">
                {problems.filter((p) => p.topic === name).length}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <label className="col-span-2 flex min-h-11 flex-1 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-slate-500 focus-within:ring-2 focus-within:ring-blue-600 sm:min-w-60">
          <Search size={18} aria-hidden />
          <input
            type="search"
            aria-label="Search problems"
            placeholder="Search by title or ID"
            value={query}
            onChange={(e) => update('q', e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-[var(--muted)] focus-visible:outline-none"
          />
        </label>
        <Filter
          label="Subcategory"
          value={category}
          options={categories}
          onChange={(v) => update('category', v)}
        />
        <Filter
          label="Difficulty"
          value={difficulty}
          options={levels}
          onChange={(v) => update('difficulty', v)}
        />
        <Filter
          label="Status"
          value={status}
          options={['Solved', 'Unsolved']}
          onChange={(v) => update('status', v)}
        />
        <button
          disabled={!rows.length}
          onClick={() => {
            const row = rows[Math.floor(Math.random() * rows.length)];
            if (row) router.push('/practice/tasks/' + row.id + suffix);
          }}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-blue-600 px-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 sm:px-4"
        >
          <Dices size={16} />
          Random problem
        </button>
      </div>
      <div
        className={
          suffix ? 'flex min-h-12 items-center justify-between gap-3 text-sm text-slate-600' : 'sr-only'
        }
      >
        <span role="status">
          {rows.length} {rows.length === 1 ? 'problem' : 'problems'}
        </span>
        {suffix && (
          <button
            onClick={clear}
            className="flex min-h-11 items-center gap-1 font-medium text-blue-700 hover:underline"
          >
            <X size={15} />
            Clear filters
          </button>
        )}
      </div>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className="w-10 text-center font-medium sm:w-20">
                <span className="hidden sm:inline">Status</span>
                <span className="sm:hidden">✓</span>
              </th>
              <th className="pl-9 font-medium">Title</th>
              <th className="hidden w-[20%] font-medium md:table-cell">Subcategory</th>
              <th className="hidden w-44 font-medium lg:table-cell">Topic</th>
              <th
                className="w-24 font-medium sm:w-32"
                aria-sort={sort === 'asc' ? 'ascending' : sort === 'desc' ? 'descending' : 'none'}
              >
                <button
                  className="flex min-h-11 items-center gap-1 hover:text-blue-700"
                  onClick={() => update('sort', !sort ? 'asc' : sort === 'asc' ? 'desc' : '')}
                >
                  Difficulty <ArrowUpDown size={14} className={sort ? 'text-blue-700' : ''} />
                </button>
              </th>
            </tr>
          </thead>
          <tbody key={[topic, category, difficulty, status, sort].join(':')} className={styles.rows}>
            {rows.map((p) => (
              <tr key={p.id} className="problem-row relative motion-safe:transition-colors">
                <td className="text-center">
                  {solved.has(p.id) ? (
                    <CheckCircle2 className="inline text-teal-600" size={17} aria-label="Solved" />
                  ) : (
                    <Circle size={14} className="inline text-slate-400" aria-label="Unsolved" />
                  )}
                </td>
                <td className="py-4 pr-3">
                  <Link
                    className="flex items-baseline font-medium text-slate-900 after:absolute after:inset-0"
                    href={'/practice/tasks/' + p.id + suffix}
                  >
                    <span className="number mr-3 w-6 shrink-0 text-right">
                      {String(p.number).padStart(2, '0')}
                    </span>{' '}
                    {p.title}
                  </Link>
                  <span className="ml-9 mt-1 block text-xs text-slate-500 md:hidden">{p.category}</span>
                </td>
                <td className="hidden text-slate-600 md:table-cell">{p.category}</td>
                <td className="hidden text-xs text-slate-500 lg:table-cell">{p.topic}</td>
                <td className={`text-xs font-medium sm:text-sm ${tones[p.difficulty]}`}>{p.difficulty}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <div className="px-4 py-14 text-center">
            <p className="font-semibold">No problems match these filters.</p>
            <button
              onClick={clear}
              className="mt-2 min-h-11 text-sm font-medium text-blue-700 hover:underline"
            >
              Show all problems
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
