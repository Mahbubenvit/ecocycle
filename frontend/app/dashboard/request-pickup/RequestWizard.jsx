'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import { CardsSkeleton, EmptyState, ErrorState, Field, ImageUpload, PageHeader } from '@/components/ui';
import { TIME_SLOTS, imgSrc, kg, money, dateFmt } from '@/lib/utils';
import { cn } from '@/lib/utils';

const STEPS = ['Categories', 'Quantities', 'Pickup', 'Review'];
const todayStr = () => new Date().toISOString().slice(0, 10);

export default function RequestWizard() {
  const router = useRouter();
  const preselect = useSearchParams().get('category');
  const cats = useApi('/categories');
  const areas = useApi('/areas');
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState({}); // id -> { estimatedWeight, description, image }
  const [pickup, setPickup] = useState({ address: '', areaId: '', preferredDate: '', preferredTimeSlot: '', instructions: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (preselect && cats.data?.some((c) => c._id === preselect)) {
      setSelected((s) => (s[preselect] ? s : { ...s, [preselect]: { estimatedWeight: '', description: '', image: '' } }));
    }
  }, [preselect, cats.data]);

  const chosen = useMemo(() => (cats.data || []).filter((c) => selected[c._id]), [cats.data, selected]);
  const estimate = chosen.reduce((s, c) => s + (parseFloat(selected[c._id].estimatedWeight) || 0) * c.pricePerKg, 0);
  const area = areas.data?.find((a) => a._id === pickup.areaId);

  function toggle(id) {
    setSelected((s) => {
      const n = { ...s };
      if (n[id]) delete n[id];
      else n[id] = { estimatedWeight: '', description: '', image: '' };
      return n;
    });
    setErrors({});
  }
  const patchItem = (id, p) => setSelected((s) => ({ ...s, [id]: { ...s[id], ...p } }));

  function validate(s) {
    const e = {};
    if (s === 0 && !chosen.length) e.categories = 'Select at least one waste category';
    if (s === 1) {
      chosen.forEach((c) => {
        const w = parseFloat(selected[c._id].estimatedWeight);
        if (!w || w < 0.1) e[`w_${c._id}`] = 'Enter at least 0.1 kg';
        else if (w > 5000) e[`w_${c._id}`] = 'Maximum 5000 kg';
        if ((selected[c._id].description || '').length > 300) e[`d_${c._id}`] = 'Max 300 characters';
      });
    }
    if (s === 2) {
      if ((pickup.address || '').trim().length < 8) e.address = 'Please enter the full pickup address';
      if (!pickup.areaId) e.areaId = 'Select a service area';
      if (!pickup.preferredDate) e.preferredDate = 'Choose a pickup date';
      else if (pickup.preferredDate < todayStr()) e.preferredDate = 'Date cannot be in the past';
      if (!pickup.preferredTimeSlot) e.preferredTimeSlot = 'Choose a time slot';
    }
    setErrors(e);
    return !Object.keys(e).length;
  }

  const next = () => validate(step) && setStep((x) => Math.min(3, x + 1));

  async function submit() {
    if (![0, 1, 2].every(validate)) return toast.error('Please complete all steps');
    setSubmitting(true);
    try {
      const res = await api('/customer/requests', {
        method: 'POST',
        body: {
          items: chosen.map((c) => ({ categoryId: c._id, estimatedWeight: parseFloat(selected[c._id].estimatedWeight), description: selected[c._id].description, image: selected[c._id].image })),
          pickup: { ...pickup, address: pickup.address.trim() },
        },
      });
      setDone(res.data);
      toast.success('Request submitted');
    } catch (e) {
      toast.error(e.message);
      if (e.errors) setErrors(e.errors);
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="dash-card mx-auto max-w-xl py-10 text-center">
        <CheckCircle2 className="mx-auto text-success" size={64} />
        <h1 className="mt-4 font-display text-3xl font-semibold text-secondary">Request submitted!</h1>
        <p className="mt-2 text-base-content/70">Your request number is</p>
        <p className="mt-1 font-display text-3xl font-semibold text-primary">{done.requestNumber}</p>
        <p className="mx-auto mt-3 max-w-md text-sm text-base-content/60">It is now waiting for admin approval. You will receive a notification as soon as an operator is assigned.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/dashboard/requests/${done._id}`} className="btn btn-primary rounded-full">View request</Link>
          <button className="btn btn-outline rounded-full" onClick={() => { setDone(null); setSelected({}); setStep(0); setPickup({ address: '', areaId: '', preferredDate: '', preferredTimeSlot: '', instructions: '' }); }}>New request</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Request waste pickup" subtitle="Four quick steps – the final fee is based on the weight our operator actually collects." />
      <ol className="mb-6 grid grid-cols-4 gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} className={cn('flex items-center gap-2 rounded-xl border px-2 py-2 text-xs font-bold sm:px-4 sm:text-sm', i === step ? 'border-primary bg-primary text-primary-content' : i < step ? 'border-primary/30 bg-primary/10 text-primary' : 'border-base-300 bg-base-100 text-base-content/45')}>
            <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs', i === step ? 'bg-white/25' : 'bg-base-200')}>{i < step ? <Check size={14} /> : i + 1}</span>
            <span className="hidden sm:inline">{s}</span>
          </li>
        ))}
      </ol>

      <section className="dash-card">
        {step === 0 && (
          <>
            <h2 className="font-display text-xl font-semibold text-secondary">Step 1 · Select waste categories</h2>
            <p className="mb-5 text-sm text-base-content/60">You can choose several categories in one request.</p>
            {cats.isLoading ? <CardsSkeleton n={3} /> : cats.error ? <ErrorState error={cats.error} onRetry={cats.mutate} /> : !cats.data?.length ? <EmptyState title="No categories available" text="Please check back soon." /> : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {cats.data.map((c) => {
                  const on = !!selected[c._id];
                  return (
                    <button type="button" key={c._id} onClick={() => toggle(c._id)} aria-pressed={on} className={cn('relative flex h-full flex-col overflow-hidden rounded-2xl border-2 text-left transition', on ? 'border-primary shadow-md' : 'border-base-300 hover:border-primary/40')}>
                      <div className="aspect-[16/8] bg-base-200">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={imgSrc(c.image)} alt="" className="h-full w-full object-cover" /></div>
                      {on && <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-content shadow"><Check size={18} /></span>}
                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-start justify-between gap-2"><h3 className="font-display text-lg font-semibold text-secondary">{c.name}</h3><span className="badge badge-primary badge-outline whitespace-nowrap">{money(c.pricePerKg)}/kg</span></div>
                        <p className="mt-1 line-clamp-2 text-xs text-base-content/60">{c.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            {errors.categories && <p className="field-error mt-3 text-sm">{errors.categories}</p>}
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="font-display text-xl font-semibold text-secondary">Step 2 · Estimate the quantity</h2>
            <p className="mb-5 text-sm text-base-content/60">Estimates are only used for planning and the initial price. The operator records the real weight.</p>
            <div className="space-y-4">
              {chosen.map((c) => (
                <div key={c._id} className="rounded-2xl border border-base-300 p-4">
                  <div className="mb-3 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imgSrc(c.image)} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    <div><p className="font-display text-lg font-semibold text-secondary">{c.name}</p><p className="text-xs text-base-content/55">{money(c.pricePerKg)} per kg</p></div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Estimated weight (kg)" required error={errors[`w_${c._id}`]}>
                      <input type="number" inputMode="decimal" min="0.1" step="0.1" className="input input-bordered w-full" value={selected[c._id].estimatedWeight} onChange={(e) => patchItem(c._id, { estimatedWeight: e.target.value })} placeholder="e.g. 5" />
                    </Field>
                    <Field label="Description (optional)" error={errors[`d_${c._id}`]}>
                      <input className="input input-bordered w-full" maxLength={300} value={selected[c._id].description} onChange={(e) => patchItem(c._id, { description: e.target.value })} placeholder="e.g. clean bottles in two bags" />
                    </Field>
                  </div>
                  <div className="mt-4"><ImageUpload compact folder="waste" label="Waste photo (optional)" value={selected[c._id].image} onChange={(url) => patchItem(c._id, { image: url })} /></div>
                  <p className="mt-3 text-right text-sm text-base-content/60">Line estimate: <b className="text-primary">{money((parseFloat(selected[c._id].estimatedWeight) || 0) * c.pricePerKg)}</b></p>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="font-display text-xl font-semibold text-secondary">Step 3 · Pickup information</h2>
            <p className="mb-5 text-sm text-base-content/60">Only active service areas can be selected.</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2"><Field label="Pickup address" required error={errors.address}><input className="input input-bordered w-full" value={pickup.address} onChange={(e) => setPickup({ ...pickup, address: e.target.value })} placeholder="House / street / landmark" /></Field></div>
              <Field label="City / area" required error={errors.areaId}>
                <select className="select select-bordered w-full" value={pickup.areaId} onChange={(e) => setPickup({ ...pickup, areaId: e.target.value })} disabled={areas.isLoading}>
                  <option value="">{areas.isLoading ? 'Loading areas…' : 'Select area'}</option>
                  {(areas.data || []).map((a) => <option key={a._id} value={a._id}>{a.name} – {a.city}</option>)}
                </select>
              </Field>
              <Field label="Preferred pickup date" required error={errors.preferredDate}><input type="date" min={todayStr()} className="input input-bordered w-full" value={pickup.preferredDate} onChange={(e) => setPickup({ ...pickup, preferredDate: e.target.value })} /></Field>
              <Field label="Preferred time slot" required error={errors.preferredTimeSlot}>
                <select className="select select-bordered w-full" value={pickup.preferredTimeSlot} onChange={(e) => setPickup({ ...pickup, preferredTimeSlot: e.target.value })}>
                  <option value="">Select time slot</option>
                  {TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <div className="md:col-span-2"><Field label="Additional instructions (optional)"><textarea rows={3} maxLength={400} className="textarea textarea-bordered w-full" value={pickup.instructions} onChange={(e) => setPickup({ ...pickup, instructions: e.target.value })} placeholder="Gate code, where to leave the bags…" /></Field></div>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="font-display text-xl font-semibold text-secondary">Step 4 · Review &amp; submit</h2>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-base-300">
              <table className="table">
                <thead><tr><th>Category</th><th className="text-right">Unit price</th><th className="text-right">Estimated</th><th className="text-right">Estimate</th></tr></thead>
                <tbody>
                  {chosen.map((c) => (
                    <tr key={c._id}><td className="font-semibold">{c.name}</td><td className="text-right">{money(c.pricePerKg)}/kg</td><td className="text-right">{kg(parseFloat(selected[c._id].estimatedWeight))}</td><td className="text-right">{money(parseFloat(selected[c._id].estimatedWeight) * c.pricePerKg)}</td></tr>
                  ))}
                </tbody>
                <tfoot><tr><td colSpan={3} className="text-right font-bold">Estimated collection fee</td><td className="text-right font-display text-xl font-semibold text-primary">{money(estimate)}</td></tr></tfoot>
              </table>
            </div>
            <div className="mt-4 grid gap-4 rounded-2xl bg-base-200 p-4 text-sm sm:grid-cols-2">
              <div><p className="text-xs font-bold uppercase text-base-content/50">Pickup address</p><p>{pickup.address}</p><p className="text-base-content/60">{area?.name}, {area?.city}</p></div>
              <div><p className="text-xs font-bold uppercase text-base-content/50">Preferred date &amp; time</p><p>{dateFmt(pickup.preferredDate)}</p><p className="text-base-content/60">{pickup.preferredTimeSlot}</p></div>
              {pickup.instructions && <div className="sm:col-span-2"><p className="text-xs font-bold uppercase text-base-content/50">Instructions</p><p>{pickup.instructions}</p></div>}
            </div>
            <p className="mt-4 text-xs text-base-content/55">The final fee will be calculated from the actual collected weight using the prices above. Payment is requested after collection.</p>
          </>
        )}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-base-300 pt-5">
          <button className="btn btn-ghost rounded-full" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || submitting}>Back</button>
          {step < 3 ? (
            <button className="btn btn-primary rounded-full px-8" onClick={next}>Continue</button>
          ) : (
            <button className="btn btn-primary rounded-full px-8" onClick={submit} disabled={submitting}>{submitting && <Loader2 size={16} className="animate-spin" />} Submit request</button>
          )}
        </div>
      </section>
    </>
  );
}
