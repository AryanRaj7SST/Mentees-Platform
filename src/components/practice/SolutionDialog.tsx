'use client';

import { useEffect, useRef, useState } from 'react';
import { X, FileCode2, Check, Replace } from 'lucide-react';
import { MergeView } from '@codemirror/merge';
import { EditorState } from '@codemirror/state';
import { EditorView, lineNumbers } from '@codemirror/view';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import type { Code } from './runner';
import styles from './practice.module.css';

const files = { js: 'script.js', html: 'index.html', css: 'style.css' };
const languages = { js: javascript, html, css };

export function SolutionDialog({
  current,
  example,
  onKeep,
  onReplace,
}: {
  current: Code;
  example: Code;
  onKeep: () => void;
  onReplace: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<keyof Code>('js');
  const [side, setSide] = useState<'mine' | 'example'>('example');
  const before = current[file],
    after = example[file];
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const extensions = [
      EditorState.readOnly.of(true),
      EditorView.editable.of(false),
      EditorView.lineWrapping,
      lineNumbers(),
      languages[file](),
      EditorView.theme({
        '&': { backgroundColor: '#101e33', fontSize: '14px' },
        '.cm-scroller': { lineHeight: '1.65', fontFamily: 'ui-monospace, Consolas, monospace' },
        '.cm-content': { padding: '16px 0' },
        '.cm-gutters': { color: '#97abc5', backgroundColor: '#101e33', border: 'none' },
        '.cm-line': { padding: '0 12px' },
      }),
      oneDark,
    ];
    const view = new MergeView({
      parent: holder.current!,
      a: {
        doc: before,
        extensions: [extensions, EditorView.contentAttributes.of({ 'aria-label': 'My code' })],
      },
      b: {
        doc: after,
        extensions: [extensions, EditorView.contentAttributes.of({ 'aria-label': 'Example solution' })],
      },
      highlightChanges: true,
      gutter: true,
    });
    return () => view.destroy();
  }, [file, before, after]);
  return (
    <dialog
      ref={dialog}
      aria-label="Compare solution"
      onCancel={(e) => {
        e.preventDefault();
        onKeep();
      }}
      className={`m-auto h-[90dvh] max-h-none w-[96vw] max-w-[1600px] overflow-hidden rounded-xl border border-slate-600 bg-[#101e33] text-slate-100 shadow-2xl backdrop:bg-slate-950/60 ${styles.enter}`}
    >
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center border-b border-slate-200 bg-white text-slate-900">
          <div className="grid flex-1 grid-cols-2 text-base font-medium sm:text-lg">
            {(['mine', 'example'] as const).map((s) => (
              <div key={s} className="border-r border-slate-200">
                <span className="hidden px-6 py-5 md:block">
                  {s === 'mine' ? 'My code' : 'Example solution'}
                </span>
                <button
                  aria-pressed={side === s}
                  className={`min-h-14 w-full text-sm md:hidden ${side === s ? 'border-b-2 border-blue-600 text-blue-700' : 'text-slate-500'}`}
                  onClick={() => setSide(s)}
                >
                  {s === 'mine' ? 'My code' : 'Example solution'}
                </button>
              </div>
            ))}
          </div>
          <button
            className="grid h-12 w-12 place-items-center hover:bg-slate-100 md:absolute md:right-1"
            aria-label="Close comparison"
            onClick={onKeep}
          >
            <X size={19} />
          </button>
        </header>
        <nav aria-label="Compare files" className="flex shrink-0 overflow-x-auto bg-[#0a1627]">
          {(Object.keys(files) as (keyof Code)[]).map((k) => (
            <button
              key={k}
              aria-pressed={file === k}
              onClick={() => setFile(k)}
              className={`flex min-h-11 items-center gap-2 whitespace-nowrap border-t-2 px-3 text-sm sm:px-5 ${file === k ? 'border-blue-400 bg-[#1b3456] text-white' : 'border-transparent text-slate-300 hover:bg-slate-800'}`}
            >
              <FileCode2 size={15} className="hidden sm:block" />
              {files[k]}
              {current[k] !== example[k] && (
                <span aria-label="Changed" className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
              )}
            </button>
          ))}
        </nav>
        <div ref={holder} data-side={side} className={`min-h-0 flex-1 overflow-hidden ${styles.diff}`} />
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white p-3 sm:gap-4 sm:px-6">
          <p className="mr-auto w-full text-xs text-slate-600 sm:w-auto sm:text-sm">
            {before === after ? 'This file matches. ' : ''}Replacement updates all three files.
          </p>
          <button
            onClick={onKeep}
            className="flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 sm:px-5"
          >
            <Check size={16} className="hidden sm:block" />
            Keep my code
          </button>
          <button
            onClick={onReplace}
            className="flex min-h-11 items-center gap-2 rounded-md bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 sm:px-5"
          >
            <Replace size={16} className="hidden sm:block" />
            Replace with solution
          </button>
        </footer>
      </div>
    </dialog>
  );
}
