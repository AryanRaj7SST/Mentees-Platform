'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect } from 'react';

export function ThemeToggle() {
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    function sync() {
      try {
        const preference = localStorage.getItem('assessment-theme');
        document.documentElement.dataset.theme =
          preference === 'light' || preference === 'dark' ? preference : media.matches ? 'dark' : 'light';
      } catch {
        /* A manual choice still applies to the current document. */
      }
    }
    media.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    return () => {
      media.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  function toggle() {
    const root = document.documentElement;
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = theme;
    try {
      localStorage.setItem('assessment-theme', theme);
    } catch {
      /* Storage is optional. */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="theme-switch grid h-10 w-10 shrink-0 place-items-center rounded-md text-slate-600 transition-colors hover:bg-slate-100"
    >
      <span className="to-dark" title="Switch to dark mode">
        <Moon size={18} />
        <span className="sr-only">Switch to dark mode</span>
      </span>
      <span className="to-light" title="Switch to light mode">
        <Sun size={18} />
        <span className="sr-only">Switch to light mode</span>
      </span>
    </button>
  );
}
