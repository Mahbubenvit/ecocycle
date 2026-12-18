'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Search, X, Inbox } from 'lucide-react';
import { STATUS_META, cn } from '@/lib/utils';
import { uploadImage } from '@/lib/api';
import CountUp from './../CountUp';
import { toast } from 'sonner';

export function StatusBadge({ status, className }) {
  const m = STATUS_META[status] || { label: status, cls: 'badge-ghost' };
  return <span className={cn('badge badge-sm whitespace-nowrap font-semibold', m.cls, className)}>{m.label}</span>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-semibold text-secondary sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-base-content/60">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, tone = 'primary', hint, loading }) {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    accent: 'bg-accent/20 text-amber-700',
    info: 'bg-info/10 text-info',
    error: 'bg-error/10 text-error',
    secondary: 'bg-secondary/10 text-secondary',
    success: 'bg-success/10 text-success',
  };
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="dash-card flex items-center gap-4">
      <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-xl', tones[tone])}>{Icon && <Icon size={22} />}</span>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-base-content/55">{label}</p>
        {loading ? <div className="skeleton mt-1.5 h-7 w-20 rounded" /> : <p className="truncate font-display text-2xl font-semibold text-secondary"><CountUp value={value} /></p>}
        {hint && !loading && <p className="truncate text-xs text-base-content/50">{hint}</p>}
      </div>
    </motion.div>
  );
}

export function StatGrid({ children }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

export function Skeleton({ className }) {
  return <div className={cn('skeleton rounded-lg', className)} />;
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, j) => <Skeleton key={j} className="h-6" />)}
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ n = 6 }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="card-eco overflow-hidden">
          <Skeleton className="h-44 rounded-none" />
          <div className="space-y-3 p-5"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /></div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', text, action }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-base-200 text-base-content/40"><Inbox size={26} /></span>
      <p className="font-display text-lg font-semibold text-secondary">{title}</p>
      {text && <p className="max-w-sm text-sm text-base-content/60">{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="alert alert-error alert-soft m-4">
      <span>{error?.message || 'Something went wrong while loading this data.'}</span>
      {onRetry && <button onClick={() => onRetry()} className="btn btn-sm">Retry</button>}
    </div>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.totalPages <= 1) return meta ? <p className="px-4 py-3 text-xs text-base-content/50">{meta.total} result{meta.total === 1 ? '' : 's'}</p> : null;
  const { page, totalPages, total, limit } = meta;
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  const pages = [];
  for (let p = Math.max(1, page - 1); p <= Math.min(totalPages, page + 1); p++) pages.push(p);
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-base-300 px-4 py-3 sm:flex-row">
      <p className="text-xs text-base-content/60">Showing {from}–{to} of {total}</p>
      <div className="join">
        <button className="btn btn-sm join-item" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        {pages[0] > 1 && <button className="btn btn-sm join-item" onClick={() => onPage(1)}>1</button>}
        {pages.map((p) => (
          <button key={p} className={cn('btn btn-sm join-item', p === page && 'btn-primary')} onClick={() => onPage(p)}>{p}</button>
        ))}
        {pages[pages.length - 1] < totalPages && <button className="btn btn-sm join-item" onClick={() => onPage(totalPages)}>{totalPages}</button>}
        <button className="btn btn-sm join-item" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className }) {
  return (
    <label className={cn('input input-bordered flex w-full items-center gap-2 sm:max-w-xs', className)}>
      <Search size={16} className="opacity-50" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="grow" aria-label={placeholder} />
      {value && <button type="button" onClick={() => onChange('')} aria-label="Clear search"><X size={14} /></button>}
    </label>
  );
}

export function Modal({ open, onClose, title, children, wide, footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onCancel={onClose}>
      <div className={cn('modal-box max-h-[90vh] p-0', wide ? 'max-w-3xl' : 'max-w-lg')}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-base-300 bg-base-100 px-5 py-3">
          <h3 className="font-display text-lg font-semibold text-secondary">{title}</h3>
          <button className="btn btn-sm btn-circle btn-ghost" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-base-300 px-5 py-3">{footer}</div>}
      </div>
      <form method="dialog" className="modal-backdrop"><button aria-label="Close">close</button></form>
    </dialog>
  );
}

export function ConfirmDialog({ open, title, message, confirmText = 'Confirm', danger, loading, onConfirm, onClose, children }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={loading}>Cancel</button>
          <button className={cn('btn', danger ? 'btn-error' : 'btn-primary')} onClick={onConfirm} disabled={loading}>
            {loading && <Loader2 size={16} className="animate-spin" />} {confirmText}
          </button>
        </>
      }
    >
      <p className="text-sm text-base-content/75">{message}</p>
      {children}
    </Modal>
  );
}

export function Field({ label, error, hint, children, required }) {
  return (
    <label className="form-control block w-full">
      {label && (
        <span className="mb-1 block text-sm font-semibold text-base-content/80">
          {label} {required && <span className="text-error">*</span>}
        </span>
      )}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-base-content/50">{hint}</span>}
      {error && <span className="field-error block" role="alert">{error}</span>}
    </label>
  );
}

export function ImageUpload({ value, onChange, folder, label = 'Image', required, compact }) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const out = await uploadImage(file, folder);
      onChange(out.url, out.publicId);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      {label && <p className="mb-1 text-sm font-semibold text-base-content/80">{label} {required && <span className="text-error">*</span>}</p>}
      <div className="flex items-center gap-3">
        <div className={cn('relative grid shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-base-300 bg-base-200', compact ? 'h-16 w-16' : 'h-24 w-24')}>
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Preview" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus size={22} className="text-base-content/30" />
          )}
          {busy && <div className="absolute inset-0 grid place-items-center bg-base-100/70"><Loader2 className="animate-spin text-primary" /></div>}
        </div>
        <div className="space-y-1">
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} />
          <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => inputRef.current?.click()}>
            {busy ? 'Uploading…' : value ? 'Change' : 'Upload'}
          </button>
          {value && !required && <button type="button" className="btn btn-sm btn-ghost text-error" onClick={() => onChange('', '')}>Remove</button>}
          <p className="text-xs text-base-content/50">JPG, PNG or WEBP · max 5MB</p>
        </div>
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input type="checkbox" className="toggle toggle-primary" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-sm font-semibold">{label}</span>
    </label>
  );
}

const STEPS = ['REQUESTED', 'APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'];
export function RequestProgress({ status }) {
  if (status === 'REJECTED' || status === 'CANCELLED') {
    return <div className={cn('alert', status === 'REJECTED' ? 'alert-error' : 'alert-warning', 'alert-soft')}>This request was {status.toLowerCase()}.</div>;
  }
  const idx = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7" aria-label="Request progress">
      {STEPS.map((s, i) => (
        <li key={s} className={cn('rounded-xl border px-3 py-2 text-center text-xs font-semibold', i < idx && 'border-primary/30 bg-primary/10 text-primary', i === idx && 'border-primary bg-primary text-primary-content shadow', i > idx && 'border-base-300 text-base-content/40')}>
          <span className="block text-[10px] opacity-70">Step {i + 1}</span>
          {STATUS_META[s].label}
        </li>
      ))}
    </ol>
  );
}

export function TimelineLog({ entries = [] }) {
  return (
    <ul className="space-y-4 border-l-2 border-primary/20 pl-5">
      {[...entries].reverse().map((e, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-base-100 bg-primary" />
          <div className="flex flex-wrap items-center gap-2"><StatusBadge status={e.status} /><span className="text-xs text-base-content/50">{new Date(e.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span></div>
          <p className="mt-1 text-sm text-base-content/75">{e.note}{e.byName ? <span className="text-base-content/45"> · {e.byName}</span> : null}</p>
        </li>
      ))}
    </ul>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={cn('animate-spin', className)} />;
}
