'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CalendarCheck, Calculator, Loader2, PackageCheck, Recycle } from 'lucide-react';
import { toast } from 'sonner';
import { useApi } from '@/lib/hooks';
import { api } from '@/lib/api';
import RequestView from '@/components/RequestView';
import { ConfirmDialog, ErrorState, Field, ImageUpload, Skeleton } from '@/components/ui';
import { TIME_SLOTS, kg, money, toInputDate } from '@/lib/utils';

const todayStr = () => new Date().toISOString().slice(0, 10);
const Section = ({ n, title, children }) => (
  <section className="dash-card mb-5">
    <h2 className="mb-4 flex items-center gap-3 font-display text-xl font-semibold text-secondary"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm text-primary-content">{n}</span>{title}</h2>
    {children}
  </section>
);

export default function OperatorRequestPage() {
  const { id } = useParams();
  const { data: r, isLoading, error, mutate } = useApi(`/operator/requests/${id}`);

  // schedule
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [sErr, setSErr] = useState({});
  const [saving, setSaving] = useState(false);
  // collection
  const [weights, setWeights] = useState({});
  const [proof, setProof] = useState('');
  const [notes, setNotes] = useState('');
  const [collectedAt, setCollectedAt] = useState(todayStr());
  const [cErr, setCErr] = useState({});
  const [collecting, setCollecting] = useState(false);
  const [confirmCollect, setConfirmCollect] = useState(false);
  // fee
  const [finalizing, setFinalizing] = useState(false);

  useEffect(() => {
    if (!r) return;
    setDate(r.schedule?.date ? toInputDate(r.schedule.date) : toInputDate(r.pickup.preferredDate));
    setSlot(r.schedule?.timeSlot || r.pickup.preferredTimeSlot || '');
  }, [r?._id, r?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveSchedule() {
    const e = {};
    if (!date) e.date = 'Choose a pickup date';
    else if (date < todayStr()) e.date = 'Date cannot be in the past';
    if (!slot) e.slot = 'Choose a time slot';
    setSErr(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await api(`/operator/requests/${id}/schedule`, { method: 'POST', body: { date, timeSlot: slot } });
      toast.success('Pickup schedule saved');
      mutate();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  const liveFee = r ? r.items.reduce((s, i) => s + (parseFloat(weights[String(i.category)]) || 0) * i.unitPrice, 0) : 0;
  const liveWeight = r ? r.items.reduce((s, i) => s + (parseFloat(weights[String(i.category)]) || 0), 0) : 0;

  function validateCollect() {
    const e = {};
    r.items.forEach((i) => {
      const v = weights[String(i.category)];
      const n = parseFloat(v);
      if (v === undefined || v === '' || Number.isNaN(n)) e[String(i.category)] = 'Required';
      else if (n < 0) e[String(i.category)] = 'Cannot be negative';
      else if (n > 5000) e[String(i.category)] = 'Too high';
    });
    if (!Object.keys(e).length && liveWeight <= 0) e._ = 'Total collected weight must be greater than zero';
    setCErr(e);
    return !Object.keys(e).length;
  }

  async function collect() {
    setCollecting(true);
    try {
      await api(`/operator/requests/${id}/collect`, {
        method: 'POST',
        body: { items: r.items.map((i) => ({ categoryId: String(i.category), actualWeight: parseFloat(weights[String(i.category)]) })), notes, proofImage: proof, collectedAt: (collectedAt === todayStr() ? new Date() : new Date(`${collectedAt}T12:00:00`)).toISOString() },
      });
      toast.success('Collection recorded');
      setConfirmCollect(false);
      mutate();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCollecting(false);
    }
  }

  async function finalize() {
    setFinalizing(true);
    try {
      await api(`/operator/requests/${id}/finalize-fee`, { method: 'POST' });
      toast.success('Final fee confirmed – customer notified');
      mutate();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setFinalizing(false);
    }
  }

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-32" /><Skeleton className="h-64" /></div>;
  if (error) return <><Link href="/operator/requests" className="btn btn-ghost btn-sm mb-3"><ArrowLeft size={16} /> Back</Link><ErrorState error={error} onRetry={mutate} /></>;

  const canSchedule = ['APPROVED', 'SCHEDULED'].includes(r.status);
  const canCollect = r.status === 'SCHEDULED';

  return (
    <>
      <Link href="/operator/requests" className="btn btn-ghost btn-sm mb-4"><ArrowLeft size={16} /> All assigned requests</Link>

      {r.status === 'COLLECTED' && (
        <Section n={4} title="Final fee calculation">
          <p className="text-sm text-base-content/70">The fee is calculated by the server: <b>Σ (actual weight × saved price per kg)</b>. Review and confirm to send the payment request to the customer.</p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-base-300">
            <table className="table table-sm">
              <thead><tr><th>Category</th><th className="text-right">Actual</th><th className="text-right">Saved price</th><th className="text-right">Subtotal</th></tr></thead>
              <tbody>{r.items.map((i) => <tr key={String(i.category)}><td>{i.categoryName}</td><td className="text-right">{kg(i.actualWeight)}</td><td className="text-right">{money(i.unitPrice)}</td><td className="text-right">{money(i.actualWeight * i.unitPrice)}</td></tr>)}</tbody>
              <tfoot><tr><td colSpan={3} className="text-right font-bold">Final fee</td><td className="text-right font-display text-xl font-semibold text-primary">{money(r.finalFee)}</td></tr></tfoot>
            </table>
          </div>
          <button className="btn btn-primary mt-4 rounded-full" onClick={finalize} disabled={finalizing}>{finalizing ? <Loader2 size={16} className="animate-spin" /> : <Calculator size={16} />} Confirm final amount</button>
        </Section>
      )}
      {r.status === 'AWAITING_PAYMENT' && <div className="alert alert-warning alert-soft mb-5"><span>Final fee {money(r.finalFee)} confirmed. Waiting for the customer’s payment.</span></div>}
      {r.status === 'PAID' && (
        <div className="alert alert-success alert-soft mb-5 flex-wrap justify-between"><span>Payment received. Record how the waste was sorted and recycled.</span><Link href="/operator/recycling" className="btn btn-sm btn-success rounded-full"><Recycle size={15} /> Go to recycling</Link></div>
      )}

      {canSchedule && (
        <Section n={2} title="Confirm pickup schedule">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Pickup date" required error={sErr.date}><input type="date" min={todayStr()} className="input input-bordered w-full" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Time slot" required error={sErr.slot}>
              <select className="select select-bordered w-full" value={slot} onChange={(e) => setSlot(e.target.value)}><option value="">Select slot</option>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</select>
            </Field>
            <div className="flex items-end"><button className="btn btn-primary w-full rounded-full" onClick={saveSchedule} disabled={saving}>{saving ? <Loader2 size={16} className="animate-spin" /> : <CalendarCheck size={16} />} {r.status === 'SCHEDULED' ? 'Update schedule' : 'Save schedule'}</button></div>
          </div>
          <p className="mt-2 text-xs text-base-content/55">Customer preferred: {toInputDate(r.pickup.preferredDate)} · {r.pickup.preferredTimeSlot}</p>
        </Section>
      )}

      {canCollect && (
        <Section n={3} title="Record waste collection">
          <p className="mb-4 text-sm text-base-content/70">Weigh each category on site and enter the <b>actual</b> weight. The fee is calculated on the server from these values and the saved prices.</p>
          <div className="space-y-3">
            {r.items.map((i) => (
              <div key={String(i.category)} className="grid items-end gap-3 rounded-xl border border-base-300 p-3 sm:grid-cols-3">
                <div><p className="font-semibold">{i.categoryName}</p><p className="text-xs text-base-content/55">Estimated {kg(i.estimatedWeight)} · {money(i.unitPrice)}/kg</p></div>
                <Field label="Actual weight (kg)" required error={cErr[String(i.category)]}>
                  <input type="number" min="0" step="0.01" inputMode="decimal" className="input input-bordered w-full" value={weights[String(i.category)] ?? ''} onChange={(e) => setWeights({ ...weights, [String(i.category)]: e.target.value })} />
                </Field>
                <p className="pb-3 text-right text-sm text-base-content/60">{money((parseFloat(weights[String(i.category)]) || 0) * i.unitPrice)}</p>
              </div>
            ))}
          </div>
          {cErr._ && <p className="field-error mt-2 text-sm">{cErr._}</p>}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Collection date" required><input type="date" max={todayStr()} className="input input-bordered w-full" value={collectedAt} onChange={(e) => setCollectedAt(e.target.value)} /></Field>
            <Field label="Collection notes (optional)"><input className="input input-bordered w-full" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything worth recording" /></Field>
          </div>
          <div className="mt-4"><ImageUpload folder="proofs" label="Collection proof image (optional)" value={proof} onChange={(u) => setProof(u)} /></div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-base-200 p-4">
            <p className="text-sm">Total <b>{kg(liveWeight)}</b> · Estimated final fee <b className="text-primary">{money(liveFee)}</b></p>
            <button className="btn btn-primary rounded-full" onClick={() => validateCollect() && setConfirmCollect(true)}><PackageCheck size={16} /> Save collection</button>
          </div>
        </Section>
      )}

      <RequestView r={r} showCustomer />

      <ConfirmDialog open={confirmCollect} onClose={() => setConfirmCollect(false)} loading={collecting} title="Save collected quantities?" message={`You are recording ${kg(liveWeight)} in total. The request becomes COLLECTED and the fee is calculated on the server.`} confirmText="Save collection" onConfirm={collect} />
    </>
  );
}
