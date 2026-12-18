'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useApi, useDebounced, qs } from '@/lib/hooks';
import ExportCsvButton from '@/components/ExportCsvButton';
import { EmptyState, ErrorState, PageHeader, Pagination, SearchInput, StatusBadge, TableSkeleton } from '@/components/ui';
import { PAYMENT_STATUSES, REQUEST_STATUSES, STATUS_META, dateFmt, money } from '@/lib/utils';

function List() {
  const initialQ = useSearchParams().get('q') || '';
  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [sort, setSort] = useState('-createdAt');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const reset = () => setPage(1);
  const { data, meta, isLoading, error, mutate } = useApi(`/admin/requests${qs({ q: dq, status, paymentStatus, sort, from, to, page, limit: 10 })}`);

  return (
    <>
      <PageHeader title="Collection requests" subtitle="Review, approve, assign and track every request." actions={<ExportCsvButton includeCustomer path={`/admin/requests${qs({ q: dq, status, paymentStatus, sort, from, to })}`} filename="ecocycle-all-requests.csv" />} />
      <section className="dash-card overflow-hidden !p-0">
        <div className="grid gap-3 border-b border-base-300 p-4 md:grid-cols-2 xl:grid-cols-6">
          <SearchInput className="sm:max-w-none xl:col-span-2" value={q} onChange={(v) => { setQ(v); reset(); }} placeholder="Request number or customer name" />
          <select className="select select-bordered w-full" value={status} onChange={(e) => { setStatus(e.target.value); reset(); }} aria-label="Request status"><option value="all">All request statuses</option>{REQUEST_STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}</select>
          <select className="select select-bordered w-full" value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); reset(); }} aria-label="Payment status"><option value="all">All payment statuses</option>{PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}</select>
          <select className="select select-bordered w-full" value={sort} onChange={(e) => { setSort(e.target.value); reset(); }} aria-label="Sort"><option value="-createdAt">Newest first</option><option value="createdAt">Oldest first</option><option value="-fee">Highest fee</option><option value="date">Pickup date ↑</option></select>
          <div className="flex gap-2"><input type="date" className="input input-bordered w-full" value={from} onChange={(e) => { setFrom(e.target.value); reset(); }} aria-label="Created from" title="Created from" /><input type="date" className="input input-bordered w-full" value={to} onChange={(e) => { setTo(e.target.value); reset(); }} aria-label="Created to" title="Created to" /></div>
        </div>
        {isLoading ? <TableSkeleton rows={7} cols={7} /> : error ? <ErrorState error={error} onRetry={mutate} /> : !data?.length ? <EmptyState title="No requests match" text="Try changing the search or filters." /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Request</th><th>Customer</th><th>Area</th><th>Operator</th><th>Status</th><th>Payment</th><th className="text-right">Fee</th><th /></tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r._id} className="hover">
                    <td><span className="font-semibold text-primary">{r.requestNumber}</span><span className="block text-xs text-base-content/50">{dateFmt(r.createdAt)}</span></td>
                    <td className="whitespace-nowrap">{r.customerSnapshot?.name}</td>
                    <td className="whitespace-nowrap text-sm">{r.pickup.areaName}</td>
                    <td className="whitespace-nowrap text-sm">{r.operatorSnapshot?.name || <span className="text-base-content/40">—</span>}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td><StatusBadge status={r.paymentStatus} /></td>
                    <td className="text-right font-semibold">{money(r.finalFee ?? r.estimatedFee)}</td>
                    <td className="text-right"><Link href={`/admin/requests/${r._id}`} className="btn btn-xs btn-primary rounded-full">{r.status === 'REQUESTED' ? 'Review' : 'View'}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPage={setPage} />
      </section>
    </>
  );
}

export default function AdminRequests() {
  return <Suspense><List /></Suspense>;
}
