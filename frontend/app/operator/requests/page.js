'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useApi, useDebounced, qs } from '@/lib/hooks';
import { EmptyState, ErrorState, PageHeader, Pagination, SearchInput, StatusBadge, TableSkeleton } from '@/components/ui';
import { REQUEST_STATUSES, STATUS_META, dateFmt, kg } from '@/lib/utils';

export default function OperatorRequests() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('-createdAt');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const reset = () => setPage(1);
  const { data, meta, isLoading, error, mutate } = useApi(`/operator/requests${qs({ q: dq, status, sort, from, to, page, limit: 10 })}`);

  return (
    <>
      <PageHeader title="My assigned requests" subtitle="Only requests assigned to you are listed." />
      <section className="dash-card overflow-hidden !p-0">
        <div className="grid gap-3 border-b border-base-300 p-4 md:grid-cols-2 xl:grid-cols-5">
          <SearchInput className="sm:max-w-none" value={q} onChange={(v) => { setQ(v); reset(); }} placeholder="Request no., customer or address" />
          <select className="select select-bordered w-full" value={status} onChange={(e) => { setStatus(e.target.value); reset(); }} aria-label="Status">
            <option value="all">All statuses</option>
            {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
          </select>
          <select className="select select-bordered w-full" value={sort} onChange={(e) => { setSort(e.target.value); reset(); }} aria-label="Sort">
            <option value="-createdAt">Newest first</option>
            <option value="createdAt">Oldest first</option>
            <option value="date">Pickup date ↑</option>
            <option value="-date">Pickup date ↓</option>
            <option value="-weight">Heaviest first</option>
          </select>
          <input type="date" className="input input-bordered w-full" value={from} onChange={(e) => { setFrom(e.target.value); reset(); }} aria-label="Pickup from" title="Preferred pickup from" />
          <input type="date" className="input input-bordered w-full" value={to} onChange={(e) => { setTo(e.target.value); reset(); }} aria-label="Pickup to" title="Preferred pickup to" />
        </div>
        {isLoading ? <TableSkeleton rows={6} cols={7} /> : error ? <ErrorState error={error} onRetry={mutate} /> : !data?.length ? (
          <EmptyState title="No requests found" text="Requests appear here once an administrator assigns them to you." />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Request</th><th>Customer</th><th>Pickup address</th><th>Preferred date</th><th>Categories</th><th className="text-right">Est. weight</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r._id} className="hover">
                    <td className="font-semibold text-primary">{r.requestNumber}</td>
                    <td className="whitespace-nowrap">{r.customerSnapshot?.name}</td>
                    <td className="max-w-[220px] truncate text-sm" title={r.pickup.address}>{r.pickup.address}<span className="block text-xs text-base-content/50">{r.pickup.areaName}</span></td>
                    <td className="whitespace-nowrap text-sm">{dateFmt(r.pickup.preferredDate)}<span className="block text-xs text-base-content/50">{r.pickup.preferredTimeSlot}</span></td>
                    <td className="max-w-[160px] truncate text-sm">{r.items.map((i) => i.categoryName).join(', ')}</td>
                    <td className="whitespace-nowrap text-right">{kg(r.items.reduce((s, i) => s + i.estimatedWeight, 0))}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td className="text-right"><Link href={`/operator/requests/${r._id}`} className="btn btn-xs btn-primary rounded-full">Manage</Link></td>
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
