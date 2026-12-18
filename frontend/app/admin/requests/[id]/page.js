'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Ban, CheckCircle2, Loader2, Repeat, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import RequestView from '@/components/RequestView';
import { ConfirmDialog, ErrorState, Field, Modal, Skeleton, StatusBadge } from '@/components/ui';
import { dateFmt, money } from '@/lib/utils';

export default function AdminRequestDetail() {
  const { id } = useParams();
  const { data: r, isLoading, error, mutate } = useApi(`/admin/requests/${id}`);
  const ops = useApi('/admin/operators-active');
  const [modal, setModal] = useState(null); // 'approve' | 'reassign' | 'reject' | 'cancel'
  const [operatorId, setOperatorId] = useState('');
  const [text, setText] = useState('');
  const [fieldErr, setFieldErr] = useState('');
  const [busy, setBusy] = useState(false);

  function open(kind) {
    setModal(kind);
    setOperatorId('');
    setText('');
    setFieldErr('');
  }

  async function run() {
    setFieldErr('');
    let path, body;
    if (modal === 'approve' || modal === 'reassign') {
      if (!operatorId) return setFieldErr('Select an active operator');
      path = `/admin/requests/${id}/${modal}`;
      body = { operatorId, ...(modal === 'approve' && text ? { note: text } : {}) };
    } else if (modal === 'reject') {
      if (text.trim().length < 5) return setFieldErr('Please enter a rejection reason (min 5 characters)');
      path = `/admin/requests/${id}/reject`;
      body = { reason: text.trim() };
    } else {
      path = `/admin/requests/${id}/cancel`;
      body = { reason: text.trim() || 'Cancelled by admin' };
    }
    setBusy(true);
    try {
      const res = await api(path, { method: 'POST', body });
      toast.success(res.message);
      setModal(null);
      mutate();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-64" /></div>;
  if (error) return <><Link href="/admin/requests" className="btn btn-ghost btn-sm mb-3"><ArrowLeft size={16} /> Back</Link><ErrorState error={error} onRetry={mutate} /></>;

  const pre = ['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(r.status);
  const titles = { approve: 'Approve & assign operator', reassign: 'Reassign operator', reject: 'Reject request', cancel: 'Cancel request' };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/requests" className="btn btn-ghost btn-sm"><ArrowLeft size={16} /> All requests</Link>
        <div className="flex flex-wrap gap-2">
          {r.status === 'REQUESTED' && <button className="btn btn-primary btn-sm rounded-full" onClick={() => open('approve')}><CheckCircle2 size={16} /> Approve &amp; assign</button>}
          {['APPROVED', 'SCHEDULED'].includes(r.status) && <button className="btn btn-outline btn-primary btn-sm rounded-full" onClick={() => open('reassign')}><Repeat size={16} /> Reassign operator</button>}
          {pre && <button className="btn btn-outline btn-error btn-sm rounded-full" onClick={() => open('reject')}><XCircle size={16} /> Reject</button>}
          {pre && <button className="btn btn-ghost btn-sm rounded-full text-error" onClick={() => open('cancel')}><Ban size={16} /> Cancel</button>}
        </div>
      </div>

      <RequestView r={r} showCustomer />

      {r.payments?.length > 0 && (
        <section className="dash-card mt-5 overflow-hidden !p-0">
          <h3 className="px-5 pt-5 font-display text-lg font-semibold text-secondary">Payment records</h3>
          <div className="overflow-x-auto"><table className="table table-sm"><thead><tr><th>Reference</th><th>Transaction</th><th className="text-right">Amount</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>{r.payments.map((p) => <tr key={p._id}><td className="font-mono text-xs">{p.paymentRef}</td><td className="max-w-[180px] truncate font-mono text-xs">{p.transactionId || '—'}</td><td className="text-right">{money(p.amount)}</td><td className="text-sm">{dateFmt(p.paidAt || p.createdAt, true)}</td><td><StatusBadge status={p.status} /></td></tr>)}</tbody></table></div>
        </section>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={titles[modal] || ''}
        footer={<><button className="btn btn-ghost" onClick={() => setModal(null)} disabled={busy}>Close</button><button className={`btn ${modal === 'reject' || modal === 'cancel' ? 'btn-error' : 'btn-primary'}`} onClick={run} disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} Confirm</button></>}>
        <div className="space-y-4">
          {(modal === 'approve' || modal === 'reassign') && (
            <Field label="Operator" required error={fieldErr}>
              <select className="select select-bordered w-full" value={operatorId} onChange={(e) => setOperatorId(e.target.value)} disabled={ops.isLoading}>
                <option value="">{ops.isLoading ? 'Loading…' : 'Select an active operator'}</option>
                {(ops.data || []).map((o) => <option key={o.id} value={o.id}>{o.name} — {o.active} active job{o.active === 1 ? '' : 's'}</option>)}
              </select>
            </Field>
          )}
          {modal === 'approve' && <Field label="Note to operator (optional)"><input className="input input-bordered w-full" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} /></Field>}
          {modal === 'reject' && <Field label="Rejection reason" required error={fieldErr}><textarea rows={3} maxLength={400} className="textarea textarea-bordered w-full" value={text} onChange={(e) => setText(e.target.value)} placeholder="Explain why this request cannot be collected" /></Field>}
          {modal === 'cancel' && <Field label="Reason (optional)"><input className="input input-bordered w-full" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} /></Field>}
          {modal === 'approve' && !ops.isLoading && !ops.data?.length && <p className="text-sm text-warning">No active operators yet – create one under Operators first.</p>}
          <p className="text-xs text-base-content/55">The customer {modal === 'approve' ? 'and operator are' : modal === 'reassign' ? 'and both operators are' : 'is'} notified automatically.</p>
        </div>
      </Modal>
    </>
  );
}
