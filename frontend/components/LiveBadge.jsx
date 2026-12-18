'use client';
import { Loader2 } from 'lucide-react';

/** Small "Live" pill: shows the page refreshes itself, and spins while a refresh is in flight. */
export default function LiveBadge({ validating, label = 'Live' }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-semibold text-success" title="This page updates automatically">
      {validating ? <Loader2 size={12} className="animate-spin" /> : (
        <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-success" /></span>
      )}
      {label}
    </span>
  );
}
