'use client';
import * as React from 'react';
import dynamic from 'next/dynamic';
import { ThemeToggle } from '@/components/ThemeToggle';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ExerciseLoading } from './ExerciseLoading';
import styles from './practice.module.css';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { CodingEnvironment } from '@/components/exam/CodingEnvironment';
import { QuestionPanel } from '@/components/exam/QuestionPanel';
import { ResizeHandle } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import type { ConsoleLine } from '@/components/editor/PreviewFrame';
import type { RunOutcome } from '@/components/exam/TestResults';
import type { Exercise } from './library';
import { previewJs, runChecks, type Code } from './runner';

const SolutionDialog = dynamic(() => import('./SolutionDialog').then((m) => m.SolutionDialog), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 text-white" role="status">
      Loading comparison…
    </div>
  ),
});
export function ExerciseWorkspace({
  exercise,
  userId,
  problemNumber,
  order,
  total,
  previous,
  next,
}: {
  exercise: Exercise & { solution: string };
  userId: string;
  problemNumber: number;
  order: number;
  total: number;
  previous?: string;
  next?: string;
}) {
  const { id, title, description, html, css, js, topic, checks } = exercise;
  const params = useSearchParams();
  const suffix = params.size ? '?' + params.toString() : '';
  const storageKey = 'practice:v1:' + userId + ':' + id;
  const revealedKey = 'revealed:v1:' + userId + ':' + id;
  const toast = useToast();
  const [code, setCode] = React.useState<Code>({ html, css, js });
  const [comparing, setComparing] = React.useState(false);
  const [backup, setBackup] = React.useState<{ code: Code; revealed: boolean } | null>(null);
  const [revealed, setRevealed] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [pane, setPane] = React.useState<keyof Code>('js');
  const [previewKey, setPreviewKey] = React.useState(0);
  const [consoleLines, setConsoleLines] = React.useState<ConsoleLine[]>([]);
  const lineId = React.useRef(0);
  const [bottomTab, setBottomTab] = React.useState<'tests' | 'output'>('tests');
  const [outcome, setOutcome] = React.useState<RunOutcome | null>(null);
  const [running, setRunning] = React.useState(false);
  const [runError, setRunError] = React.useState<string | null>(null);
  const [width, setWidth] = React.useState(420);
  const active = React.useRef<AbortController | null>(null);
  const tests = checks.map(([name], i) => ({ name, id: id + '-' + i, points: 0 }));
  const setRevealedFlag = React.useCallback(
    (value: boolean) => {
      setRevealed(value);
      try {
        localStorage.setItem(revealedKey, value ? 'yes' : 'no');
      } catch {
        /* Storage may be disabled; React state still tracks the flag. */
      }
    },
    [revealedKey],
  );
  const handlePasteAttempt = React.useCallback(() => {
    toast.push('Pasting is disabled. Type the code yourself.', 'error');
  }, [toast]);
  React.useEffect(() => {
    try {
      setRevealed(localStorage.getItem(revealedKey) === 'yes');
    } catch {
      /* Storage may be disabled. Keep the editor available. */
    }
    try {
      const draft = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (draft && ['html', 'css', 'js'].every((k) => typeof draft[k] === 'string')) {
        if (topic === 'DOM' && draft.js === '// Write your JavaScript here\n') draft.js = js;
        setCode(draft);
      }
    } catch {
      /* Storage may be disabled. Keep the editor available. */
    }
    setReady(true);
    return () => active.current?.abort();
  }, [storageKey, revealedKey, topic, js]);
  const save = React.useCallback(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(code));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [storageKey, code]);
  React.useEffect(() => {
    if (ready) save();
    active.current?.abort();
    setRunning(false);
    setOutcome(null);
    setRunError(null);
  }, [code, ready, save, previewKey]);
  async function runTests() {
    if (running) return;
    const controller = new AbortController();
    active.current = controller;
    setBottomTab('tests');
    setRunning(true);
    setRunError(null);
    setOutcome(null);
    try {
      const result = await runChecks(exercise, code, controller.signal);
      if (!controller.signal.aborted) {
        setOutcome(result);
        if (result.totalCount && !result.failedCount) {
          if (revealed) {
            toast.push(
              'Not counted: you used the example solution. Reset to starter code and type it yourself.',
              'error',
            );
          } else {
            try {
              localStorage.setItem('solved:v1:' + userId + ':' + id, 'yes');
            } catch {
              /* Session-only feedback still works. */
            }
          }
        }
      }
    } catch (error) {
      if (!controller.signal.aborted)
        setRunError(error instanceof Error ? error.message : 'Unable to run tests.');
    } finally {
      if (!controller.signal.aborted) setRunning(false);
    }
  }
  function replaceFiles(files: Code) {
    setCode(files);
    setPreviewKey((k) => k + 1);
    setConsoleLines([]);
    setPane('js');
    setBottomTab('tests');
  }
  function resetStarter() {
    if (!window.confirm('Replace this practice draft with the starter code?')) return;
    setBackup(null);
    replaceFiles({ html, css, js });
    setRevealedFlag(false);
  }
  if (!ready) return <ExerciseLoading />;
  return (
    <main id="main" className={`student-ui flex h-dvh min-h-[600px] flex-col bg-white ${styles.enter}`}>
      {comparing && (
        <SolutionDialog
          current={code}
          example={{ html, css, js: exercise.solution }}
          onKeep={() => setComparing(false)}
          onReplace={() => {
            setBackup((prev) => prev ?? { code, revealed });
            replaceFiles({ html, css, js: exercise.solution });
            setRevealedFlag(true);
            setComparing(false);
          }}
        />
      )}
      <header className="flex min-h-14 items-center justify-between gap-2 border-b border-slate-200 px-4 text-sm">
        <Link
          href={'/practice' + suffix}
          className="flex min-h-11 items-center gap-2 font-medium text-slate-700 hover:text-blue-700"
        >
          <ArrowLeft size={16} />
          Practice
        </Link>
        <span className="hidden font-medium text-slate-500 sm:inline">{topic} · Ungraded</span>
        <nav aria-label="Exercises" className="flex items-center gap-1">
          {previous && (
            <Link
              aria-label="Previous exercise"
              className="grid h-11 w-11 place-items-center rounded hover:bg-slate-100"
              href={'/practice/tasks/' + previous + suffix}
            >
              <ChevronLeft size={18} />
            </Link>
          )}
          <span>
            {order} of {total}
          </span>
          {next && (
            <Link
              aria-label="Next exercise"
              className="grid h-11 w-11 place-items-center rounded hover:bg-slate-100"
              href={'/practice/tasks/' + next + suffix}
            >
              <ChevronRight size={18} />
            </Link>
          )}
          <ThemeToggle />
        </nav>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <div
          style={{ '--question-width': width + 'px' } as React.CSSProperties}
          className="h-[30%] shrink-0 border-b lg:h-full lg:w-[var(--question-width)] lg:max-w-[42%] lg:border-r"
        >
          <QuestionPanel
            ungraded
            onSolution={() => setComparing(true)}
            onUndo={
              backup
                ? () => {
                    replaceFiles(backup.code);
                    setRevealedFlag(backup.revealed);
                    setBackup(null);
                  }
                : undefined
            }
            category={exercise.category}
            order={problemNumber}
            question={{
              id,
              title,
              description,
              points: 0,
              mediaUrl: null,
              instructions: null,
              expectedBehavior: exercise.expectedBehavior,
              starterHtml: html,
              starterCss: css,
              starterJs: js,
              tests,
              difficulty: exercise.difficulty,
            }}
          />
        </div>
        <ResizeHandle
          className="hidden lg:block"
          direction="horizontal"
          onResize={(delta) => setWidth((w) => Math.min(750, Math.max(260, w + delta)))}
        />
        <CodingEnvironment
          ungraded
          isPasteAllowed={false}
          handlePasteAttempt={handlePasteAttempt}
          editorId={id}
          tests={tests}
          code={code}
          setCode={setCode}
          pane={pane}
          setPane={setPane}
          previewKey={previewKey}
          previewByDefault={topic === 'DOM'}
          previewScript={previewJs(id, code.js)}
          consoleLines={consoleLines}
          setConsoleLines={setConsoleLines}
          pushConsole={(line) => {
            const entry = { ...line, id: lineId.current++ };
            setConsoleLines((lines) => [...lines.slice(-199), entry]);
          }}
          bottomTab={bottomTab}
          setBottomTab={setBottomTab}
          outcome={outcome}
          running={running}
          runError={runError}
          runTests={runTests}
          resetStarter={resetStarter}
          flush={save}
          status={saved ? 'Draft saved on this device' : 'Draft not saved'}
        />
      </div>
    </main>
  );
}
