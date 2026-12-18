'use client';
import { CalendarClock, CheckCircle2, ClipboardList, PackageCheck, Scale, Sparkles } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { ErrorState, PageHeader, StatCard, StatGrid } from '@/components/ui';
import { Bars, ChartCard, Donut, Lines } from '@/components/Charts';
import { kg } from '@/lib/utils';

export default function OperatorOverview() {
  const { data, isLoading, error, mutate } = useApi('/operator/stats');
  const c = data?.cards;
  return (
    <>
      <PageHeader title="Operator overview" subtitle="Your assigned work at a glance." />
      {error && <ErrorState error={error} onRetry={mutate} />}
      <StatGrid>
        <StatCard loading={isLoading} icon={ClipboardList} label="Total assigned" value={c?.totalAssigned} />
        <StatCard loading={isLoading} icon={Sparkles} tone="accent" label="New assigned" value={c?.newAssigned} hint="Waiting for a schedule" />
        <StatCard loading={isLoading} icon={CalendarClock} tone="info" label="Scheduled pickups" value={c?.scheduledPickups} />
        <StatCard loading={isLoading} icon={PackageCheck} tone="secondary" label="Collected requests" value={c?.collectedRequests} />
        <StatCard loading={isLoading} icon={CheckCircle2} tone="success" label="Completed requests" value={c?.completedRequests} />
        <StatCard loading={isLoading} icon={Scale} label="Total collected weight" value={kg(c?.totalCollectedWeight)} />
      </StatGrid>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Collection statistics" subtitle="Requests collected per month" empty={!data?.monthlyCollected?.some((m) => m.collected)}>
          <Bars data={data?.monthlyCollected || []} x="month" keys={[{ key: 'collected', name: 'Collections' }]} />
        </ChartCard>
        <ChartCard title="Total collected waste weight" subtitle="Kilograms per month" empty={!data?.monthlyCollected?.some((m) => m.weight)}>
          <Lines data={data?.monthlyCollected || []} x="month" keys={[{ key: 'weight', name: 'Weight (kg)' }]} />
        </ChartCard>
        <ChartCard title="Waste category distribution" subtitle="Collected kg by category" empty={!data?.categoryDistribution?.length}>
          <Donut data={(data?.categoryDistribution || []).map((d) => ({ name: d.name, value: d.weight }))} />
        </ChartCard>
        <ChartCard title="Recycled vs non-recycled" subtitle="From processed requests" empty={!data?.recycling || (!data.recycling.recyclable && !data.recycling.nonRecyclable)}>
          <Donut data={[{ name: 'Recyclable', value: data?.recycling?.recyclable || 0, color: '#1d7a4b' }, { name: 'Non-recyclable', value: data?.recycling?.nonRecyclable || 0, color: '#cf4338' }]} />
        </ChartCard>
      </div>
    </>
  );
}
