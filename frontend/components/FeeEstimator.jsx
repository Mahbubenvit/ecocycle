'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Calculator, Plus, Trash2, ArrowRight } from 'lucide-react';
import { money, kg } from '@/lib/utils';

/** Public, client-side estimator: category price per kg × weight. The real fee is always set from the weighed amount. */
export default function FeeEstimator({ categories = [] }) {
  const [rows, setRows] = useState([{ id: categories[0]?._id || '', weight: 5 }]);
  const byId = useMemo(() => Object.fromEntries(categories.map((c) => [c._id, c])), [categories]);
  if (!categories.length) return null;

  const set = (i, patch) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const lines = rows.map((r) => ({ ...r, price: byId[r.id]?.pricePerKg ?? byId[r.id]?.unitPrice ?? 0, total: (Number(r.weight) || 0) * (byId[r.id]?.pricePerKg ?? byId[r.id]?.unitPrice ?? 0) }));
  const total = lines.reduce((s, l) => s + l.total, 0);
  const weight = rows.reduce((s, r) => s + (Number(r.weight) || 0), 0);

  return (
    <div className="card-eco mx-auto max-w-3xl p-6 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Calculator size={22} /></span>
        <div>
          <h3 className="font-display text-xl font-semibold text-secondary">Instant fee estimator</h3>
          <p className="text-sm text-base-content/60">Pick what you have and roughly how much. The final fee uses the weight we measure on pickup.</p>
        </div>
      </div>
      <div className="mt-6 space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select className="select select-bordered w-full sm:flex-1" value={r.id} onChange={(e) => set(i, { id: e.target.value })} aria-label="Waste category">
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name} – {money(c.pricePerKg ?? c.unitPrice)}/kg</option>)}
            </select>
            <div className="flex items-center gap-2">
              <input type="number" min="0.1" max="5000" step="0.1" className="input input-bordered w-28" value={r.weight} onChange={(e) => set(i, { weight: e.target.value })} aria-label="Weight in kilograms" />
              <span className="text-sm text-base-content/60">kg</span>
              <span className="w-20 text-right text-sm font-semibold">{money(lines[i].total)}</span>
              <button className="btn btn-ghost btn-sm btn-circle" disabled={rows.length === 1} onClick={() => setRows((x) => x.filter((_, j) => j !== i))} aria-label="Remove row"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
        <button className="btn btn-ghost btn-sm rounded-full" disabled={rows.length >= 8} onClick={() => setRows((r) => [...r, { id: categories[0]._id, weight: 1 }])}><Plus size={16} /> Add another category</button>
      </div>
      <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-secondary p-5 text-secondary-content sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-secondary-content/70">Estimated total · {kg(weight)}</p>
          <p className="font-display text-3xl font-semibold text-white">{money(total)}</p>
        </div>
        <Link href="/dashboard/request-pickup" className="btn rounded-full border-0 bg-accent text-accent-content hover:bg-amber-400">Request this pickup <ArrowRight size={16} /></Link>
      </div>
    </div>
  );
}
