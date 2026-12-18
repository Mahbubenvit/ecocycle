'use client';
import { BadgeDollarSign, CalendarClock, CheckCircle2, ClipboardList, Clock, Recycle, Scale, Truck, Users } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { EmptyState, ErrorState, PageHeader, StatCard, StatGrid } from '@/components/ui';
import { Bars, ChartCard, Donut, Lines } from '@/components/Charts';
import { STATUS_META, kg, money } from '@/lib/utils';

export default function AdminOverview() {
  const { data, isLoading, error, mutate } = useApi('/admin/stats');
  const c = data?.cards;
  const rec = data?.recycling;
  return (
    <>
      <PageHeader title="Admin overview" subtitle="Live platform statistics, aggregated from the database." />
      {error && <ErrorState error={error} onRetry={mutate} />}
      <StatGrid>
        <StatCard loading={isLoading} icon={Users} label="Total customers" value={c?.totalCustomers} />
        <StatCard loading={isLoading} icon={Truck} tone="info" label="Total operators" value={c?.totalOperators} />
        <StatCard loading={isLoading} icon={ClipboardList} tone="secondary" label="Collection requests" value={c?.totalRequests} />
        <StatCard loading={isLoading} icon={Clock} tone="accent" label="Pending requests" value={c?.pendingRequests} hint="Requested + approved" />
        <StatCard loading={isLoading} icon={CalendarClock} tone="info" label="Scheduled pickups" value={c?.scheduledPickups} />
        <StatCard loading={isLoading} icon={CheckCircle2} tone="success" label="Completed requests" value={c?.completedRequests} />
        <StatCard loading={isLoading} icon={Scale} label="Total waste collected" value={kg(c?.totalWasteCollected)} />
        <StatCard loading={isLoading} icon={Recycle} tone="success" label="Total recycled waste" value={kg(c?.totalRecycledWaste)} />
        <StatCard loading={isLoading} icon={BadgeDollarSign} tone="accent" label="Total revenue" value={money(c?.totalRevenue)} />
      </StatGrid>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Monthly collection requests" subtitle="Last 12 months" empty={!data?.monthly?.some((m) => m.requests)}>
          <Bars data={data?.monthly || []} x="month" keys={[{ key: 'requests', name: 'Requests' }]} />
        </ChartCard>
        <ChartCard title="Monthly revenue" subtitle="Verified payments only" empty={!data?.monthly?.some((m) => m.revenue)}>
          <Lines data={data?.monthly || []} x="month" keys={[{ key: 'revenue', name: 'Revenue' }]} colors={['#e8b230']} />
        </ChartCard>
        <ChartCard title="Waste category distribution" subtitle="Collected kg by category" empty={!data?.categoryDistribution?.length}>
          <Donut data={(data?.categoryDistribution || []).map((d) => ({ name: d.name, value: d.weight }))} />
        </ChartCard>
        <ChartCard title="Recycled vs non-recycled waste" empty={!rec || (!rec.recyclable && !rec.nonRecyclable)}>
          <Donut data={[{ name: 'Recycled', value: rec?.recyclable || 0, color: '#1d7a4b' }, { name: 'Non-recycled', value: rec?.nonRecyclable || 0, color: '#cf4338' }]} />
        </ChartCard>
        <ChartCard title="Request status distribution" empty={!data?.statusDistribution?.length}>
          <Bars horizontal data={(data?.statusDistribution || []).map((s) => ({ name: STATUS_META[s.status]?.label || s.status, count: s.count }))} x="name" keys={[{ key: 'count', name: 'Requests' }]} />
        </ChartCard>
        <ChartCard title="Area-wise collection" subtitle="Requests and collected kg per area" empty={!data?.areaStats?.length}>
          <Bars data={data?.areaStats || []} x="area" keys={[{ key: 'requests', name: 'Requests' }, { key: 'weight', name: 'Weight (kg)' }]} />
        </ChartCard>
      </div>

      <section className="dash-card mt-5 overflow-hidden !p-0">
        <div className="px-5 pt-5"><h3 className="font-display text-lg font-semibold text-secondary">Recycling center performance</h3><p className="text-xs text-base-content/55">Processed weight and recycling rate per center</p></div>
        {!data?.centerPerformance?.length ? <EmptyState title="No processed waste yet" /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Center</th><th className="text-right">Batches</th><th className="text-right">Processed</th><th className="text-right">Recyclable</th><th className="text-right">Non-recyclable</th><th>Recycling rate</th></tr></thead>
              <tbody>
                {data.centerPerformance.map((p) => (
                  <tr key={p.center}>
                    <td className="font-semibold">{p.center}</td><td className="text-right">{p.batches}</td><td className="text-right">{kg(p.processed)}</td><td className="text-right text-success">{kg(p.recyclable)}</td><td className="text-right">{kg(p.nonRecyclable)}</td>
                    <td className="min-w-[160px]"><div className="flex items-center gap-2"><progress className="progress progress-success w-24" value={p.recyclingRate} max="100" /><span className="text-sm font-semibold">{p.recyclingRate}%</span></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
