'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, Loader2, Recycle } from 'lucide-react';
import { toast } from 'sonner';
import { useApi, useDebounced, qs } from '@/lib/hooks';
import { api } from '@/lib/api';
import { ConfirmDialog, EmptyState, ErrorState, Field, PageHeader, Pagination, SearchInput, Skeleton, StatusBadge } from '@/components/ui';
import { cn, dateFmt, kg } from '@/lib/utils';

const r3 = (n) => Math.round(n * 1000) / 1000;

function RequestCard({ r, centers, onChange, readOnly }) {
  const [open, setOpen] = useState(!readOnly);
  const [rows, setRows] = useState({});
  const [errs, setErrs] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    const init = {};
    r.items.forEach((i) => {
      init[String(i.category)] = {
        recyclableWeight: i.recyclableWeight ?? '',
        nonRecyclableWeight: i.nonRecyclableWeight ?? '',
        recyclingCenterId: i.recyclingCenter ? String(i.recyclingCenter) : '',
        notes: i.processingNotes || '',
      };
    });
    setRows(init);
  }, [r]);

  const patch = (id, p) => setRows((s) => ({ ...s, [id]: { ...s[id], ...p } }));
  const allProcessed = r.items.every((i) => i.processingStatus === 'PROCESSED');

  // typing the recyclable weight pre-fills the non-recyclable remainder
  function setRecyclable(i, v) {
    const id = String(i.category);
    const n = parseFloat(v);
    patch(id, { recyclableWeight: v, nonRecyclableWeight: Number.isNaN(n) ? '' : String(Math.max(0, r3(i.actualWeight - n))) });
  }

  function validate() {
    const e = {};
    r.items.forEach((i) => {
      const id = String(i.category);
      const a = parseFloat(rows[id]?.recyclableWeight);
      const b = parseFloat(rows[id]?.nonRecyclableWeight);
      if (Number.isNaN(a) || a < 0) e[id] = 'Enter recyclable weight';
      else if (Number.isNaN(b) || b < 0) e[id] = 'Enter non-recyclable weight';
      else if (Math.abs(r3(a + b) - r3(i.actualWeight)) > 0.001) e[id] = `Recyclable + non-recyclable must equal ${kg(i.actualWeight)} (now ${kg(r3(a + b))})`;
    });
    setErrs(e);
    return !Object.keys(e).length;
  }

  async function save() {
    if (!validate()) return;
    setSaving(true);
    try {
      await api(`/operator/requests/${r._id}/recycling`, {
        method: 'POST',
        body: { items: r.items.map((i) => { const x = rows[String(i.category)]; return { categoryId: String(i.category), recyclableWeight: parseFloat(x.recyclableWeight), nonRecyclableWeight: parseFloat(x.nonRecyclableWeight), recyclingCenterId: x.recyclingCenterId || '', notes: x.notes }; }) },
      });
      toast.success('Recycling information saved');
      onChange();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function complete() {
    setCompleting(true);
    try {
      await api(`/operator/requests/${r._id}/complete`, { method: 'POST' });
      toast.success('Request completed');
      setConfirm(false);
      onChange();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setCompleting(false);
    }
  }

  return (
    <article className="dash-card !p-0 overflow-hidden">
      <button className="flex w-full items-center justify-between gap-3 p-4 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <div>
          <p className="font-display text-lg font-semibold text-secondary">{r.requestNumber}</p>
          <p className="text-xs text-base-content/55">{r.customerSnapshot?.name} · {kg(r.totalActualWeight)} · {readOnly ? `completed ${dateFmt(r.completedAt)}` : `paid ${dateFmt(r.paidAt)}`}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={r.status} />
          <ChevronDown size={18} className={cn('transition', open && 'rotate-180')} />
        </div>
      </button>
      {open && (
        <div className="space-y-4 border-t border-base-300 p-4">
          {r.items.map((i) => {
            const id = String(i.category);
            const x = rows[id] || {};
            return (
              <div key={id} className="rounded-xl border border-base-300 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{i.categoryName} <span className="font-normal text-base-content/60">· collected {kg(i.actualWeight)}</span></p>
                  <StatusBadge status={i.processingStatus} />
                </div>
                <div className="grid gap-3 md:grid-cols-4">
                  <Field label="Recyclable (kg)"><input type="number" min="0" step="0.01" disabled={readOnly} className="input input-bordered w-full" value={x.recyclableWeight ?? ''} onChange={(e) => setRecyclable(i, e.target.value)} /></Field>
                  <Field label="Non-recyclable (kg)"><input type="number" min="0" step="0.01" disabled={readOnly} className="input input-bordered w-full" value={x.nonRecyclableWeight ?? ''} onChange={(e) => patch(id, { nonRecyclableWeight: e.target.value })} /></Field>
                  <Field label="Recycling center">
                    <select disabled={readOnly} className="select select-bordered w-full" value={x.recyclingCenterId || ''} onChange={(e) => patch(id, { recyclingCenterId: e.target.value })}>
                      <option value="">— none —</option>
                      {centers?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                  </Field>
                  <Field label="Processing notes"><input disabled={readOnly} maxLength={400} className="input input-bordered w-full" value={x.notes || ''} onChange={(e) => patch(id, { notes: e.target.value })} /></Field>
                </div>
                {errs[id] && <p className="field-error mt-2 text-sm">{errs[id]}</p>}
              </div>
            );
          })}
          {!readOnly && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button className="btn btn-outline btn-primary rounded-full" onClick={save} disabled={saving}>{saving ? <Loader2 size={16} className="animate-spin" /> : <Recycle size={16} />} Save recycling</button>
              <button className="btn btn-primary rounded-full" onClick={() => setConfirm(true)} disabled={!allProcessed} title={allProcessed ? '' : 'Save recycling for every category first'}><CheckCircle2 size={16} /> Mark as completed</button>
            </div>
          )}
        </div>
      )}
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} loading={completing} title="Mark request as completed?" message={`All categories of ${r.requestNumber} are processed. The customer will be notified and can view the recycling summary.`} confirmText="Complete request" onConfirm={complete} />
    </article>
  );
}

export default function RecyclingPage() {
  const [tab, setTab] = useState('pending');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, meta, isLoading, error, mutate } = useApi(`/operator/recycling${qs({ tab, q: dq, page, limit: 6 })}`);
  const centers = useApi('/operator/centers');

  return (
    <>
      <PageHeader title="Sorting & recycling" subtitle="Record recyclable / non-recyclable quantities for paid requests." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" className="tabs tabs-box w-fit">
          {[['pending', 'To process (paid)'], ['completed', 'Completed']].map(([k, l]) => (
            <button key={k} role="tab" className={cn('tab', tab === k && 'tab-active')} onClick={() => { setTab(k); setPage(1); }}>{l}</button>
          ))}
        </div>
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search request number" />
      </div>
      {isLoading ? <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div> : error ? <ErrorState error={error} onRetry={mutate} /> : !data?.length ? (
        <div className="dash-card"><EmptyState title={tab === 'pending' ? 'Nothing to process' : 'No completed requests yet'} text={tab === 'pending' ? 'Requests appear here after the customer has paid.' : undefined} /></div>
      ) : (
        <div className="space-y-4">
          {data.map((r) => <RequestCard key={`${r._id}-${r.updatedAt}`} r={r} centers={centers.data} readOnly={tab === 'completed'} onChange={mutate} />)}
        </div>
      )}
      <div className="mt-4"><Pagination meta={meta} onPage={setPage} /></div>
    </>
  );
}
