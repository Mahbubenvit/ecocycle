'use client';
import Link from 'next/link';
import { CalendarClock, CheckCircle2, ClipboardList, Clock, CreditCard, Scale, PackagePlus } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { EmptyState, ErrorState, PageHeader, StatCard, StatusBadge, TableSkeleton, StatGrid } from '@/components/ui';
import { ChartCard, Donut } from '@/components/Charts';
import { dateFmt, kg, money, STATUS_META } from '@/lib/utils';
import { useSession } from '@/lib/auth-client';
import EcoImpact from '@/components/EcoImpact';
import LiveBadge from '@/components/LiveBadge';

export default function CustomerOverview() {
  const { data, isLoading, isValidating, error, mutate } = useApi('/customer/stats', { refreshInterval: 20000 });
  const { data: session } = useSession();
  const c = data?.cards;
  return (
    <>
      <PageHeader
        title={`Hello, ${session?.user?.name?.split(' ')[0] || 'there'} 👋`}
        subtitle="Here is a summary of your collections and payments."
        actions={<><LiveBadge validating={isValidating && !isLoading} /><Link href="/dashboard/request-pickup" className="btn btn-primary rounded-full"><PackagePlus size={16} /> New pickup request</Link></>}
      />
      {error && <ErrorState error={error} onRetry={mutate} />}
      <StatGrid>
        <StatCard loading={isLoading} icon={ClipboardList} label="Total requests" value={c?.totalRequests} />
        <StatCard loading={isLoading} icon={Clock} tone="accent" label="Pending requests" value={c?.pendingRequests} hint="Requested or approved" />
        <StatCard loading={isLoading} icon={CalendarClock} tone="info" label="Scheduled pickups" value={c?.scheduledPickups} />
        <StatCard loading={isLoading} icon={CheckCircle2} tone="success" label="Completed collections" value={c?.completedCollections} />
        <StatCard loading={isLoading} icon={Scale} tone="secondary" label="Total waste collected" value={kg(c?.totalWasteCollected)} />
        <StatCard loading={isLoading} icon={CreditCard} tone="primary" label="Total amount paid" value={money(c?.totalAmountPaid)} />
      </StatGrid>

      <EcoImpact cards={c} />

      <div className="mt-6 grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-1">
          <ChartCard title="Request status overview" empty={!data?.statusOverview?.length} height={300}>
            <Donut data={(data?.statusOverview || []).map((s) => ({ name: STATUS_META[s.status]?.label || s.status, value: s.count }))} />
          </ChartCard>
        </div>
        <section className="dash-card overflow-hidden !p-0 xl:col-span-2">
          <div className="flex items-center justify-between px-5 pt-5">
            <h3 className="font-display text-lg font-semibold text-secondary">Recent collection requests</h3>
            <Link href="/dashboard/requests" className="text-sm font-bold text-primary">View all</Link>
          </div>
          {isLoading ? <TableSkeleton rows={4} cols={4} /> : !data?.recent?.length ? (
            <EmptyState title="No requests yet" text="Submit your first pickup request to get started." action={<Link href="/dashboard/request-pickup" className="btn btn-primary btn-sm rounded-full">Request pickup</Link>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Request</th><th>Categories</th><th>Status</th><th className="text-right">Fee</th></tr></thead>
                <tbody>
                  {data.recent.map((r) => (
                    <tr key={r._id} className="hover">
                      <td><Link href={`/dashboard/requests/${r._id}`} className="font-semibold text-primary">{r.requestNumber}</Link><p className="text-xs text-base-content/50">{dateFmt(r.createdAt)}</p></td>
                      <td className="max-w-[200px] truncate text-sm">{r.items.map((i) => i.categoryName).join(', ')}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="text-right font-semibold">{money(r.finalFee ?? r.estimatedFee)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
