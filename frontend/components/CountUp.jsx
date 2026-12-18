'use client';
import { useEffect, useRef, useState } from 'react';

/** Animates the first number found in a display value such as "$1,234.50" or "12.5 kg". Non-numeric values render as-is. */
export default function CountUp({ value, duration = 900 }) {
  const text = String(value ?? '');
  const m = text.match(/^([^0-9-]*)(-?[\d,]*\.?\d+)(.*)$/s);
  const target = m ? parseFloat(m[2].replace(/,/g, '')) : NaN;
  const decimals = m && m[2].includes('.') ? m[2].split('.')[1].length : 0;
  const [shown, setShown] = useState(m ? 0 : target);
  const from = useRef(0);

  useEffect(() => {
    if (Number.isNaN(target)) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(target); return; }
    const start = performance.now();
    const begin = from.current;
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(begin + (target - begin) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  if (!m) return <>{text}</>;
  return <>{m[1]}{Number(shown).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{m[3]}</>;
}
