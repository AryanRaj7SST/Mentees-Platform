'use client';
import * as React from 'react';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { PreviewFrame, type ConsoleLine } from '@/components/editor/PreviewFrame';
import { ConsolePanel } from '@/components/editor/ConsolePanel';
import { TestResults, type RunOutcome, type ExpectedTest } from './TestResults';
import { Button, Spinner, ResizeHandle } from '@/components/ui';
import { cn } from '@/lib/utils';
import { RotateCcw, Eye, EyeOff, Maximize2, CodeXml, Play } from 'lucide-react';
const files = { html: 'index.html', css: 'style.css', js: 'script.js' };
type Pane = 'html' | 'css' | 'js';
type Code = Record<Pane, string>;
type Setter<T> = React.Dispatch<React.SetStateAction<T>>;
export function CodingEnvironment({
  previewScript,
  previewByDefault = true,
  editorId,
  tests,
  code,
  setCode,
  pane,
  setPane,
  previewKey,
  consoleLines,
  setConsoleLines,
  pushConsole,
  bottomTab,
  setBottomTab,
  outcome,
  running,
  runError,
  runTests,
  resetStarter,
  locked = false,
  submitting = false,
  isPasteAllowed = true,
  handlePasteAttempt,
  flush,
  status,
  children,
  ungraded = false,
}: {
  previewScript?: string;
  previewByDefault?: boolean;
  editorId: string;
  tests: ExpectedTest[];
  code: Code;
  setCode: Setter<Code>;
  pane: Pane;
  setPane: Setter<Pane>;
  previewKey: number;
  consoleLines: ConsoleLine[];
  setConsoleLines: Setter<ConsoleLine[]>;
  pushConsole: (line: Omit<ConsoleLine, 'id'>) => void;
  bottomTab: 'tests' | 'output';
  setBottomTab: Setter<'tests' | 'output'>;
  outcome: RunOutcome | null;
  running: boolean;
  runError: string | null;
  runTests: () => void;
  resetStarter: () => void;
  locked?: boolean;
  submitting?: boolean;
  isPasteAllowed?: boolean;
  handlePasteAttempt?: () => void;
  flush: () => void;
  status: React.ReactNode;
  children?: React.ReactNode;
  ungraded?: boolean;
}) {
  const [fullscreenPreview, setFullscreenPreview] = React.useState(false);
  const [showPreview, setShowPreview] = React.useState(previewByDefault);
  React.useEffect(() => {
    if (window.matchMedia('(max-width: 639px)').matches) setShowPreview(false);
  }, []);
  const [previewWidth, setPreviewWidth] = React.useState(380);
  const [bottomHeight, setBottomHeight] = React.useState(240);
  const editorValue = pane === 'html' ? code.html : pane === 'css' ? code.css : code.js;
  const language = pane === 'js' ? 'javascript' : pane;
  return (
    <>
      {/* Right: Frontend Environment (Top) + Test Cases & Output (Bottom) */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#10233d]">
        {/* Upper Section: Frontend Environment */}
        <div className="flex min-h-0 flex-1 flex-col bg-[#10233d]">
          {/* Top Environment Header (White bar) */}
          <div className="flex h-11 shrink-0 select-none items-center justify-between overflow-x-auto whitespace-nowrap border-b border-slate-200 bg-white px-4 text-sm">
            <span className="flex items-center gap-2 font-medium text-slate-800">
              <CodeXml size={16} /> Code
            </span>
            <div className="flex items-center gap-4 text-slate-500">
              <button
                type="button"
                onClick={resetStarter}
                disabled={locked}
                className="flex items-center gap-1 text-xs transition hover:text-slate-900"
                title="Reset to starter code"
              >
                <RotateCcw size={16} />
              </button>

              <button
                type="button"
                onClick={() => setFullscreenPreview((v) => !v)}
                className="flex items-center gap-1 text-sm transition-colors hover:text-slate-900"
                title="Maximize Preview"
              >
                <Maximize2 size={16} />
                <span>Maximize</span>
              </button>
            </div>
          </div>

          <div className="flex h-10 shrink-0 items-center justify-between overflow-x-auto whitespace-nowrap border-b border-white/10 bg-[#101c2e] px-1 text-sm">
            <div className="flex h-full items-center">
              {(Object.keys(files) as Pane[]).map((file) => (
                <button
                  key={file}
                  type="button"
                  aria-pressed={pane === file}
                  onClick={() => setPane(file)}
                  className={cn(
                    'flex h-full items-center border-t-2 px-2 sm:px-4',
                    pane === file
                      ? 'border-blue-400 bg-[#21334a] text-white'
                      : 'border-transparent text-slate-300 hover:text-white',
                  )}
                >
                  {files[file]}
                </button>
              ))}
            </div>
            {/* Hide/Show Preview button */}
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="flex min-h-10 items-center gap-2 px-2 text-xs text-slate-300 hover:text-white"
              aria-pressed={showPreview}
              aria-label={showPreview ? 'Hide preview' : 'Show preview'}
              title={showPreview ? 'Hide live preview' : 'Show live preview'}
            >
              {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
              <span className="hidden sm:inline">{showPreview ? 'Hide preview' : 'Show preview'}</span>
            </button>
          </div>

          {/* Editor & Preview Split */}
          <div className="flex min-h-0 flex-1">
            {/* Code Area */}
            <div className="flex min-w-0 flex-1 flex-col bg-[#131f30]">
              <div className="min-h-0 flex-1">
                <CodeEditor
                  key={`${editorId}-${pane}`}
                  value={editorValue}
                  language={language as 'html' | 'css' | 'javascript'}
                  readOnly={locked}
                  preventPaste={!locked && !isPasteAllowed}
                  onPasteAttempt={handlePasteAttempt}
                  onChange={(next) => setCode((prev) => ({ ...prev, [pane === 'js' ? 'js' : pane]: next }))}
                  onSaveShortcut={() => void flush()}
                  onRunShortcut={() => void runTests()}
                />
              </div>
              {/* Status footer */}
              <div
                className="flex h-7 items-center justify-between border-t border-[#1a2d46] bg-[#0d1724] px-3 text-xs text-slate-400"
                role="status"
                aria-live="polite"
              >
                {status}
              </div>
            </div>

            {/* Side-by-Side Live Preview */}
            {showPreview && (
              <ResizeHandle
                direction="horizontal"
                className="bg-[#10233d]"
                onResize={(delta) => {
                  setPreviewWidth((w) => Math.max(240, Math.min(800, w - delta)));
                }}
              />
            )}
            <div
              style={{
                width: `${previewWidth}px`,
                maxWidth: '50%',
                display: showPreview ? 'flex' : 'none',
              }}
              className="flex flex-shrink-0 flex-col border-l border-slate-200 bg-[#fff]"
            >
              <div className="h-full w-full overflow-hidden">
                <PreviewFrame
                  html={code.html}
                  css={code.css}
                  js={previewScript ?? code.js}
                  refreshKey={previewKey}
                  onConsole={pushConsole}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Splitter: Environment vs Test Cases & Output */}
        <ResizeHandle
          direction="vertical"
          onResize={(delta) => {
            setBottomHeight((h) => Math.max(140, Math.min(550, h - delta)));
          }}
        />

        {/* Bottom Section: Test Cases & Output */}
        <div
          style={{ height: `${bottomHeight}px`, maxHeight: '48%' }}
          className="flex flex-shrink-0 flex-col border-t border-slate-200 bg-white"
        >
          {/* Tabs Header */}
          <div className="flex h-11 shrink-0 select-none items-center justify-between overflow-x-auto whitespace-nowrap border-b border-slate-200 bg-white px-2 sm:px-4">
            <div className="flex items-center gap-3 sm:gap-6">
              <button
                type="button"
                onClick={() => setBottomTab('tests')}
                className={cn(
                  'flex h-11 items-center gap-2 border-b-2 text-sm font-medium transition-colors',
                  bottomTab === 'tests'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700',
                )}
              >
                <span>Test cases</span>
                <span className="text-xs font-normal text-slate-500">
                  ({outcome ? `${outcome.passedCount}/${outcome.totalCount}` : `0/${tests.length}`})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBottomTab('output')}
                className={cn(
                  'flex h-11 items-center gap-2 border-b-2 text-sm font-medium transition-colors',
                  bottomTab === 'output'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700',
                )}
              >
                <span>Output</span>
                {consoleLines.length > 0 && (
                  <span className="rounded-full bg-slate-200 px-1.5 text-[10px] text-slate-700">
                    {consoleLines.length}
                  </span>
                )}
              </button>
            </div>

            {/* Right actions: Expand icon & Run tests button */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void runTests()}
                disabled={locked || running}
                aria-busy={running || undefined}
                className="inline-flex h-8 items-center gap-2 rounded-md bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                title="Run test cases"
              >
                {running ? <Spinner className="h-4 w-4" /> : <Play size={16} className="hidden sm:block" />}
                <span>{running ? 'Running…' : 'Run Tests'}</span>
              </button>
              <button
                type="button"
                className="hidden text-slate-500 hover:text-slate-700 sm:block"
                onClick={() =>
                  setBottomHeight((h) => (h > 300 ? 240 : Math.min(550, window.innerHeight * 0.6)))
                }
                title="Expand panel"
              >
                <Maximize2 size={16} />
              </button>
            </div>
          </div>

          {/* Tabs Content */}
          <div className="relative flex-1 overflow-auto">
            {bottomTab === 'tests' ? (
              <div className="h-full overflow-auto bg-white">
                <TestResults
                  outcome={outcome}
                  running={running || submitting}
                  error={runError}
                  onRetry={() => void runTests()}
                  expectedTests={tests}
                  ungraded={ungraded}
                  theme="light"
                />
              </div>
            ) : (
              <div className="h-full bg-[#0d1724]">
                <ConsolePanel lines={consoleLines} onClear={() => setConsoleLines([])} />
              </div>
            )}
          </div>

          {children}
        </div>
      </div>{' '}
      {/* Fullscreen Preview Modal */}
      {fullscreenPreview ? (
        <div className="fixed inset-0 z-50 flex flex-col bg-ink-950 p-4">
          <div className="flex items-center justify-between pb-3">
            <span className="text-sm font-semibold text-slate-200">Fullscreen Preview</span>
            <Button size="sm" variant="secondary" onClick={() => setFullscreenPreview(false)}>
              Close Fullscreen
            </Button>
          </div>
          <div className="flex-1 overflow-hidden rounded-lg bg-white ring-1 ring-ink-700">
            <PreviewFrame
              html={code.html}
              css={code.css}
              js={previewScript ?? code.js}
              refreshKey={previewKey}
              onConsole={pushConsole}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
