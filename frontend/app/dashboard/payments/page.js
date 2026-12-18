'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Receipt } from 'lucide-react';
import { useApi, useDebounced, qs } from '@/lib/hooks';
import { EmptyState, ErrorState, Modal, PageHeader, Pagination, SearchInput, StatusBadge, TableSkeleton } from '@/components/ui';
import { dateFmt, money } from '@/lib/utils';

export default function PaymentsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState(null);
  const dq = useDebounced(q);
  const { data, meta, isLoading, error, mutate } = useApi(`/customer/payments${qs({ q: dq, status, page, limit: 10 })}`);

  return (
    <>
      <PageHeader title="Payment history" subtitle="All payment attempts for your collection requests." />
      <section className="dash-card overflow-hidden !p-0">
        <div className="flex flex-col gap-3 border-b border-base-300 p-4 sm:flex-row sm:items-center">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Request no. or transaction ID" className="sm:max-w-sm" />
          <select className="select select-bordered w-full sm:w-48" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            <option value="all">All statuses</option>
            {['PAID', 'PENDING', 'FAILED', 'CANCELLED'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        {isLoading ? <TableSkeleton rows={5} cols={6} /> : error ? <ErrorState error={error} onRetry={mutate} /> : !data?.length ? (
          <EmptyState title="No payments yet" text="Payments appear here after you pay a collection fee." />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Request</th><th>Transaction ID</th><th className="text-right">Amount</th><th>Method</th><th>Date</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p._id} className="hover">
                    <td><Link href={`/dashboard/requests/${p.request}`} className="font-semibold text-primary">{p.requestNumber}</Link></td>
                    <td className="max-w-[170px] truncate font-mono text-xs" title={p.transactionId}>{p.transactionId || '—'}</td>
                    <td className="text-right font-semibold">{money(p.amount)}</td>
                    <td className="capitalize">{p.method}</td>
                    <td className="whitespace-nowrap text-sm">{dateFmt(p.paidAt || p.createdAt, true)}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td className="text-right"><button className="btn btn-xs btn-outline btn-primary rounded-full" onClick={() => setSel(p)}>View details</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPage={setPage} />
      </section>

      <Modal open={!!sel} onClose={() => setSel(null)} title="Payment details">
        {sel && (
          <dl className="space-y-3 text-sm">
            {[
              ['Payment reference', sel.paymentRef],
              ['Request number', sel.requestNumber],
              ['Transaction ID', sel.transactionId || '—'],
              ['Amount', `${money(sel.amount)} ${String(sel.currency).toUpperCase()}`],
              ['Method', sel.method],
              ['Gateway', sel.gateway],
              ['Date', dateFmt(sel.paidAt || sel.createdAt, true)],
            ].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-base-200 pb-2"><dt className="text-base-content/60">{k}</dt><dd className="break-all text-right font-semibold capitalize-none">{v}</dd></div>)}
            <div className="flex items-center justify-between"><dt className="text-base-content/60">Status</dt><dd><StatusBadge status={sel.status} /></dd></div>
            {sel.failureReason && <p className="rounded-xl bg-error/10 p-3 text-error">{sel.failureReason}</p>}
            {sel.receiptUrl && <a href={sel.receiptUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-primary btn-sm rounded-full"><Receipt size={15} /> Open receipt</a>}
          </dl>
        )}
      </Modal>
    </>
  );
}
