'use client';
import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const KEY = 'ecocycle-theme';

/** Light / dark switch. The saved choice is applied before first paint by the inline script in app/layout.js. */
export default function ThemeToggle({ className = '' }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === 'ecocycle-dark'), []);
  function toggle() {
    const next = dark ? 'ecocycle' : 'ecocycle-dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch {}
    setDark(!dark);
  }
  return (
    <button onClick={toggle} className={`btn btn-ghost btn-circle btn-sm ${className}`} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
