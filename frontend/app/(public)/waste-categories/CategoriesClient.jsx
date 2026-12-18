'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Search } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { CardsSkeleton, EmptyState, ErrorState, Modal } from '@/components/ui';
import { imgSrc, money } from '@/lib/utils';

export default function CategoriesClient() {
  const { data, isLoading, error, mutate } = useApi('/categories');
  const [q, setQ] = useState('');
  const router = useRouter();
  const params = useSearchParams();
  const slug = params.get('category');
  const selected = data?.find((c) => c.slug === slug) || null;

  useEffect(() => {
    if (slug && data && !selected) router.replace('/waste-categories', { scroll: false });
  }, [slug, data, selected, router]);

  const list = (data || []).filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  const close = () => router.replace('/waste-categories', { scroll: false });

  return (
    <>
      <label className="input input-bordered mx-auto mb-8 flex w-full max-w-md items-center gap-2 rounded-full">
        <Search size={16} className="opacity-50" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search categories…" aria-label="Search categories" />
      </label>

      {isLoading ? (
        <CardsSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={mutate} />
      ) : !list.length ? (
        <EmptyState title="No categories found" text={q ? 'Try a different search term.' : 'No active categories are available right now.'} />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <article key={c._id} className="card-eco flex h-full flex-col overflow-hidden">
              <div className="relative aspect-[16/10] bg-base-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imgSrc(c.image)} alt={c.name} loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute right-3 top-3 rounded-full bg-base-100/95 px-3 py-1 text-xs font-bold text-primary shadow">{money(c.pricePerKg)} / kg</span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-xl font-semibold text-secondary">{c.name}</h2>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-base-content/70">{c.description}</p>
                {c.acceptedExamples?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.acceptedExamples.slice(0, 3).map((e) => <span key={e} className="badge badge-ghost badge-sm">{e}</span>)}
                    {c.acceptedExamples.length > 3 && <span className="badge badge-ghost badge-sm">+{c.acceptedExamples.length - 3}</span>}
                  </div>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                  <button onClick={() => router.replace(`/waste-categories?category=${c.slug}`, { scroll: false })} className="btn btn-sm btn-ghost rounded-full text-primary">View details</button>
                  <Link href={`/dashboard/request-pickup?category=${c._id}`} className="btn btn-sm btn-primary rounded-full">Request Pickup</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={close} title={selected?.name || ''} wide>
        {selected && (
          <div className="grid gap-6 md:grid-cols-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgSrc(selected.image)} alt={selected.name} className="aspect-[16/10] w-full rounded-xl object-cover" />
            <div>
              <p className="text-sm leading-relaxed text-base-content/75">{selected.description}</p>
              <p className="mt-4 text-xs font-bold uppercase tracking-wide text-base-content/50">Collection price</p>
              <p className="font-display text-3xl font-semibold text-primary">{money(selected.pricePerKg)} <span className="text-base text-base-content/55">per kg</span></p>
              <p className="mt-4 text-xs font-bold uppercase tracking-wide text-base-content/50">Accepted waste</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {(selected.acceptedExamples?.length ? selected.acceptedExamples : ['Contact us for accepted items']).map((e) => (
                  <li key={e} className="flex items-center gap-2"><Check size={15} className="text-success" /> {e}</li>
                ))}
              </ul>
              <Link href={`/dashboard/request-pickup?category=${selected._id}`} className="btn-eco mt-6">Request Pickup</Link>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
