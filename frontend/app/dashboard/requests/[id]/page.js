'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CreditCard, Loader2, Printer, XCircle } from 'lucide-react';
import LiveBadge from '@/components/LiveBadge';
import { toast } from 'sonner';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import RequestView from '@/components/RequestView';
import { ConfirmDialog, ErrorState, Skeleton } from '@/components/ui';
import { money } from '@/lib/utils';

const CANCELLABLE = ['REQUESTED', 'APPROVED', 'SCHEDULED'];

export default function RequestDetailPage() {
  const { id } = useParams();
  const { data, isLoading, isValidating, error, mutate } = useApi(`/customer/requests/${id}`, { refreshInterval: 15000 });
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);

  async function cancel() {
    setBusy(true);
    try {
      await api(`/customer/requests/${id}/cancel`, { method: 'POST' });
      toast.success('Request cancelled');
      setConfirm(false);
      mutate();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function pay() {
    setPaying(true);
    try {
      const res = await api('/customer/payments/checkout', { method: 'POST', body: { requestId: id } });
      window.location.href = res.data.url; // redirect to the payment gateway
    } catch (e) {
      toast.error(e.message);
      setPaying(false);
    }
  }

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-64" /><Skeleton className="h-48" /></div>;
  if (error) return <><Link href="/dashboard/requests" className="btn btn-ghost btn-sm mb-3"><ArrowLeft size={16} /> Back</Link><ErrorState error={error} onRetry={mutate} /></>;
  const r = data;
  const canPay = r.status === 'AWAITING_PAYMENT';
  const lastFailed = r.paymentStatus === 'FAILED';

  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard/requests" className="btn btn-ghost btn-sm"><ArrowLeft size={16} /> All requests</Link>
        <div className="flex flex-wrap items-center gap-2">
          <LiveBadge validating={isValidating} />
          <button className="btn btn-outline btn-sm rounded-full" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>
          {CANCELLABLE.includes(r.status) && <button className="btn btn-outline btn-error btn-sm rounded-full" onClick={() => setConfirm(true)}><XCircle size={16} /> Cancel request</button>}
        </div>
      </div>

      {canPay && (
        <div className="mb-5 flex flex-col items-start justify-between gap-4 rounded-2xl bg-secondary p-5 text-secondary-content sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-secondary-content/70">Final collection fee</p>
            <p className="font-display text-3xl font-semibold text-white">{money(r.finalFee)}</p>
            {lastFailed && <p className="mt-1 text-sm text-warning">Your previous payment did not go through – you can try again.</p>}
            {r.paymentStatus === 'PENDING' && <p className="mt-1 text-sm text-accent">A payment is in progress. If you did not finish it, you can start again.</p>}
          </div>
          <button className="btn rounded-full border-0 bg-accent px-8 text-accent-content hover:bg-amber-400" onClick={pay} disabled={paying}>
            {paying ? <Loader2 size={18} className="animate-spin" /> : <CreditCard size={18} />} {paying ? 'Redirecting…' : lastFailed ? 'Retry payment' : 'Pay now'}
          </button>
        </div>
      )}

      <RequestView r={r} />

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} loading={busy} danger title="Cancel this request?" message={`Request ${r.requestNumber} will be cancelled. This cannot be undone.`} confirmText="Yes, cancel request" onConfirm={cancel} />
    </>
  );
}
