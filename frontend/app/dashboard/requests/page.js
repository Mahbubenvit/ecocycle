'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useApi, useDebounced, qs } from '@/lib/hooks';
import ExportCsvButton from '@/components/ExportCsvButton';
import { EmptyState, ErrorState, PageHeader, Pagination, SearchInput, StatusBadge, TableSkeleton } from '@/components/ui';
import { REQUEST_STATUSES, STATUS_META, dateFmt, money } from '@/lib/utils';

export default function MyRequests() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, meta, isLoading, error, mutate } = useApi(`/customer/requests${qs({ q: dq, status, sort, page, limit: 10 })}`);

  return (
    <>
      <PageHeader title="My collection requests" subtitle="Search, filter and open any of your requests." actions={<><ExportCsvButton path={`/customer/requests${qs({ q: dq, status, sort })}`} filename="my-ecocycle-requests.csv" /><Link href="/dashboard/request-pickup" className="btn btn-primary rounded-full">New request</Link></>} />
      <section className="dash-card overflow-hidden !p-0">
        <div className="flex flex-col gap-3 border-b border-base-300 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search by request number" />
          <select className="select select-bordered w-full sm:w-52" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            <option value="all">All statuses</option>
            {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
          </select>
          <select className="select select-bordered w-full sm:w-52" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sort">
            <option value="-createdAt">Newest first</option>
            <option value="createdAt">Oldest first</option>
            <option value="-date">Pickup date (latest)</option>
            <option value="date">Pickup date (earliest)</option>
          </select>
        </div>
        {isLoading ? <TableSkeleton rows={6} cols={6} /> : error ? <ErrorState error={error} onRetry={mutate} /> : !data?.length ? (
          <EmptyState title="No requests found" text={q || status !== 'all' ? 'Try changing your search or filters.' : 'You have not made any request yet.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Request</th><th>Requested on</th><th>Categories</th><th>Pickup</th><th>Status</th><th>Payment</th><th className="text-right">Fee</th><th /></tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r._id} className="hover">
                    <td className="font-semibold text-primary">{r.requestNumber}</td>
                    <td className="whitespace-nowrap text-sm">{dateFmt(r.createdAt)}</td>
                    <td className="max-w-[180px] truncate text-sm" title={r.items.map((i) => i.categoryName).join(', ')}>{r.items.map((i) => i.categoryName).join(', ')}</td>
                    <td className="whitespace-nowrap text-sm">{dateFmt(r.schedule?.date || r.pickup.preferredDate)}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td><StatusBadge status={r.paymentStatus} /></td>
                    <td className="text-right font-semibold">{money(r.finalFee ?? r.estimatedFee)}</td>
                    <td className="text-right"><Link href={`/dashboard/requests/${r._id}`} className="btn btn-xs btn-outline btn-primary rounded-full">View</Link></td>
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
