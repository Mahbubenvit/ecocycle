'use client';
import { motion } from 'framer-motion';
import { Award, Crown, Leaf, Medal, Sprout, TreePine, Trees, Trophy, Lock } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { cn, kg } from '@/lib/utils';
import CountUp from './CountUp';

// Rough, clearly-labelled estimates: ~1.5 kg CO2e avoided per kg recycled; one tree absorbs ~21 kg CO2 a year.
const CO2_PER_KG = 1.5;
const KG_CO2_PER_TREE_YEAR = 21;

const LEVELS = [
  { name: 'Seedling', min: 0, icon: Sprout },
  { name: 'Sprout', min: 10, icon: Leaf },
  { name: 'Sapling', min: 50, icon: TreePine },
  { name: 'Tree', min: 150, icon: Trees },
  { name: 'Forest Guardian', min: 500, icon: Crown },
];

const BADGES = (c) => [
  { key: 'first', label: 'First pickup', hint: 'Complete 1 collection', ok: c.completedCollections >= 1 },
  { key: 'five', label: 'Regular', hint: 'Complete 5 collections', ok: c.completedCollections >= 5 },
  { key: 'w25', label: '25 kg club', hint: 'Recycle 25 kg', ok: c.totalWasteCollected >= 25 },
  { key: 'w100', label: 'Century', hint: 'Recycle 100 kg', ok: c.totalWasteCollected >= 100 },
  { key: 'paid', label: 'Fair payer', hint: 'Pay for a collection', ok: c.totalAmountPaid > 0 },
];

export default function EcoImpact({ cards }) {
  const { data: board } = useApi('/customer/leaderboard', { refreshInterval: 60000 });
  const c = { completedCollections: 0, totalWasteCollected: 0, totalAmountPaid: 0, ...(cards || {}) };
  const weight = c.totalWasteCollected;
  const li = LEVELS.reduce((acc, l, i) => (weight >= l.min ? i : acc), 0);
  const level = LEVELS[li];
  const next = LEVELS[li + 1];
  const pct = next ? Math.min(100, ((weight - level.min) / (next.min - level.min)) * 100) : 100;
  const co2 = weight * CO2_PER_KG;
  const trees = co2 / KG_CO2_PER_TREE_YEAR;
  const badges = BADGES(c);
  const earned = badges.filter((b) => b.ok).length;

  return (
    <div className="mt-6 grid gap-5 xl:grid-cols-3">
      <section className="dash-card xl:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-secondary">Your eco impact</h3>
          <span className="badge badge-primary gap-1.5 py-3"><level.icon size={14} /> {level.name}</span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            { label: 'Waste recycled', value: kg(weight), icon: Leaf },
            { label: 'CO₂ avoided (est.)', value: `${co2.toFixed(1)} kg`, icon: Award },
            { label: 'Tree-years (est.)', value: trees.toFixed(1), icon: TreePine },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-primary/5 p-4">
              <s.icon size={18} className="text-primary" />
              <p className="mt-2 font-display text-2xl font-semibold text-secondary"><CountUp value={s.value} /></p>
              <p className="text-xs text-base-content/60">{s.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <div className="mb-1.5 flex justify-between text-xs font-semibold text-base-content/60">
            <span>{level.name}</span>
            <span>{next ? `${kg(Math.max(0, next.min - weight))} to ${next.name}` : 'Top level reached 🎉'}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-base-200" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
            <motion.div className="h-full rounded-full bg-primary" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: 'easeOut' }} />
          </div>
        </div>
        <div className="mt-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-base-content/50">Badges · {earned}/{badges.length}</p>
          <div className="flex flex-wrap gap-2">
            {badges.map((b) => (
              <span key={b.key} title={b.hint} className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold', b.ok ? 'border-accent/40 bg-accent/15 text-amber-700' : 'border-base-300 text-base-content/40')}>
                {b.ok ? <Medal size={14} /> : <Lock size={13} />} {b.label}
              </span>
            ))}
          </div>
        </div>
        <p className="mt-4 text-[11px] text-base-content/40">CO₂ and tree figures are rough estimates (≈1.5 kg CO₂e per kg recycled; ≈21 kg CO₂ per tree per year).</p>
      </section>

      <section className="dash-card">
        <div className="flex items-center gap-2"><Trophy size={18} className="text-accent" /><h3 className="font-display text-lg font-semibold text-secondary">Community leaderboard</h3></div>
        {!board?.top?.length ? (
          <p className="mt-4 text-sm text-base-content/55">No collections yet – be the first on the board.</p>
        ) : (
          <ol className="mt-3 space-y-2">
            {board.top.map((r) => (
              <li key={r.rank} className={cn('flex items-center gap-3 rounded-xl px-3 py-2 text-sm', r.isMe ? 'bg-primary/10 font-semibold' : 'bg-base-200/60')}>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-content">{r.rank}</span>
                <span className="flex-1 truncate">{r.name}{r.isMe && ' (you)'}</span>
                <span className="text-xs text-base-content/60">{kg(r.weight)}</span>
              </li>
            ))}
          </ol>
        )}
        {board?.me && board.me.rank > 5 && <p className="mt-3 text-center text-xs text-base-content/60">You are #{board.me.rank} of {board.participants} · {kg(board.me.weight)}</p>}
        <p className="mt-3 text-[11px] text-base-content/40">Names are shown as first name + initial only.</p>
      </section>
    </div>
  );
}
