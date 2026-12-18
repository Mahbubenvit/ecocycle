'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Apple, Check, Cpu, CupSoda, Newspaper, Package, Search, Wine, X as XMark } from 'lucide-react';
import { cn } from '@/lib/utils';

const MATERIALS = [
  { key: 'plastic', label: 'Plastic', icon: CupSoda, bin: 'bg-info',
    dos: ['Rinse bottles, tubs and containers', 'Squash bottles and put the cap back on', 'Keep types loose – no bags inside bags'],
    donts: ['Bag recyclables inside plastic bags', 'Add dirty or greasy food packaging', 'Include soft films, cling wrap or crisp packets'] },
  { key: 'paper', label: 'Paper & card', icon: Newspaper, bin: 'bg-primary',
    dos: ['Keep paper dry and clean', 'Flatten cardboard boxes', 'Remove polystyrene and plastic inserts'],
    donts: ['Put greasy pizza boxes with paper', 'Add wet, soiled or waxed paper', 'Include used tissues or paper towels'] },
  { key: 'glass', label: 'Glass', icon: Wine, bin: 'bg-success',
    dos: ['Rinse jars and bottles', 'Separate by colour if asked', 'Leave lids on metal – recycle them separately'],
    donts: ['Include broken mirrors or ceramics with glass', 'Add drinking glasses or oven-proof glass', 'Put light bulbs in the glass bin'] },
  { key: 'metal', label: 'Metal', icon: Package, bin: 'bg-accent',
    dos: ['Rinse food cans', 'Scrunch clean foil into a ball', 'Keep aerosols empty and capped'],
    donts: ['Include full or part-full paint tins', 'Throw batteries in with general waste', 'Add sharp scrap metal loose'] },
  { key: 'ewaste', label: 'E-waste', icon: Cpu, bin: 'bg-secondary',
    dos: ['Bundle cables and small electronics', 'Remove batteries where you safely can', 'Wipe personal data from phones and laptops'],
    donts: ['Throw batteries in with general waste', 'Break or open devices', 'Put electronics in the dry recycling bin'] },
  { key: 'organic', label: 'Food & organic', icon: Apple, bin: 'bg-warning',
    dos: ['Collect scraps in a separate caddy', 'Drain liquids before binning', 'Use compostable liners only'],
    donts: ['Mix food waste with dry recyclables', 'Add meat or dairy to a home compost', 'Include plastic or “biodegradable” packaging'] },
];

// verdict: yes = recycle it, prep = recycle after a quick step, special = separate handling, no = general waste
const ITEMS = [
  ['Plastic bottle', 'plastic', 'yes', 'Empty, rinse, squash and replace the cap.', 'pet water bottle soda'],
  ['Shampoo bottle', 'plastic', 'yes', 'Rinse out and keep the pump if it is plastic.', 'bathroom conditioner'],
  ['Yoghurt pot', 'plastic', 'prep', 'Rinse clean – food residue spoils a whole batch.', 'tub container'],
  ['Plastic bag', 'plastic', 'no', 'Soft film jams sorting machines. Reuse it, or use a store drop-off.', 'carrier shopping bag cling film wrap crisp packet'],
  ['Takeaway coffee cup', 'plastic', 'no', 'The plastic lining makes most paper cups non-recyclable.', 'paper cup disposable'],
  ['Cardboard box', 'paper', 'yes', 'Flatten it and remove any tape or plastic inserts.', 'carton parcel amazon packaging'],
  ['Newspaper', 'paper', 'yes', 'Keep it dry – wet paper loses its fibres.', 'magazine paper leaflet'],
  ['Pizza box', 'paper', 'prep', 'Recycle only the clean lid. Greasy bottom goes in general waste.', 'greasy takeaway'],
  ['Used tissue', 'paper', 'no', 'Too short-fibred to recycle. Compost it if clean.', 'paper towel napkin kitchen roll'],
  ['Receipt', 'paper', 'no', 'Most thermal receipts carry a coating that spoils paper recycling.', 'ticket thermal'],
  ['Glass jar', 'glass', 'yes', 'Rinse it. Lids go in metal.', 'bottle pickle jam'],
  ['Wine bottle', 'glass', 'yes', 'Empty it and leave the label on.', 'beer glass bottle'],
  ['Drinking glass', 'glass', 'no', 'Different melting point to bottle glass – it contaminates the batch.', 'cup tumbler pyrex oven'],
  ['Broken mirror', 'glass', 'no', 'Treated glass cannot be recycled with packaging glass.', 'window ceramic plate mug'],
  ['Light bulb', 'ewaste', 'special', 'Take it to a bulb or electrical recycling point.', 'led lamp fluorescent'],
  ['Aluminium can', 'metal', 'yes', 'Rinse and drop it in. Infinitely recyclable.', 'soda tin drink'],
  ['Food tin', 'metal', 'yes', 'Rinse out; labels are fine.', 'can beans soup steel'],
  ['Aluminium foil', 'metal', 'prep', 'Only if clean – scrunch into a ball bigger than your fist.', 'tin foil'],
  ['Aerosol can', 'metal', 'prep', 'Only when completely empty, with the cap off.', 'spray deodorant'],
  ['Paint tin', 'metal', 'special', 'Empty tins can be recycled; liquid paint is hazardous waste.', 'paint can'],
  ['Phone', 'ewaste', 'special', 'Wipe your data, then book an e-waste pickup.', 'mobile smartphone iphone'],
  ['Laptop', 'ewaste', 'special', 'Wipe your data and book an e-waste pickup.', 'computer tablet'],
  ['Charger or cable', 'ewaste', 'special', 'Bundle them and add to an e-waste pickup.', 'usb wire cord adapter'],
  ['Battery', 'ewaste', 'special', 'Never in the bin – fire risk. Bring to a battery collection point.', 'aa aaa lithium'],
  ['Remote control', 'ewaste', 'special', 'Small electronics go in e-waste. Take the batteries out first.', 'tv controller'],
  ['Banana peel', 'organic', 'special', 'Food waste goes in a food or compost caddy.', 'food scraps fruit vegetable'],
  ['Coffee grounds', 'organic', 'special', 'Great for compost. Keep them out of dry recycling.', 'tea bag'],
  ['Clothes', 'organic', 'special', 'Donate wearable items, or use a textile bank.', 'shoes textile fabric'],
];

const VERDICT = {
  yes: { label: 'Yes, recycle it', cls: 'border-success/40 bg-success/10 text-success', icon: Check },
  prep: { label: 'Yes – after a quick step', cls: 'border-warning/50 bg-warning/10 text-warning', icon: AlertTriangle },
  special: { label: 'Special handling', cls: 'border-info/40 bg-info/10 text-info', icon: AlertTriangle },
  no: { label: 'Not recyclable here', cls: 'border-error/40 bg-error/10 text-error', icon: XMark },
};
const POPULAR = ['Plastic bottle', 'Pizza box', 'Battery', 'Glass jar', 'Phone', 'Plastic bag'];

export default function SortGuide() {
  const [mat, setMat] = useState('plastic');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState(null);
  const m = MATERIALS.find((x) => x.key === mat);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return ITEMS.filter(([name, , , , alias]) => `${name} ${alias}`.toLowerCase().includes(s)).slice(0, 5);
  }, [q]);
  const shown = picked ? ITEMS.find((i) => i[0] === picked) : results[0];

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-5">
      {/* checker */}
      <div className="card-eco p-6 lg:col-span-2">
        <h3 className="font-display text-xl font-semibold text-secondary">Can I recycle this?</h3>
        <p className="mt-1 text-sm text-base-content/60">Type an item and get a straight answer.</p>
        <label className="input input-bordered mt-4 flex w-full items-center gap-2">
          <Search size={16} className="opacity-50" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPicked(null); }} placeholder="e.g. pizza box, battery, jar…" className="grow" aria-label="Item to check" />
          {q && <button type="button" onClick={() => { setQ(''); setPicked(null); }} aria-label="Clear"><XMark size={14} /></button>}
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          {(q ? results.map((r) => r[0]) : POPULAR).map((name) => (
            <button key={name} onClick={() => { setPicked(name); setQ(name); }} className={cn('rounded-full border px-3 py-1 text-xs font-semibold transition hover:border-primary hover:bg-primary/5', picked === name ? 'border-primary bg-primary/10 text-primary' : 'border-base-300')}>{name}</button>
          ))}
        </div>
        <div className="mt-4 min-h-[8.5rem]" aria-live="polite">
          <AnimatePresence mode="wait">
            {shown ? (() => {
              const v = VERDICT[shown[2]];
              const mt = MATERIALS.find((x) => x.key === shown[1]);
              return (
                <motion.div key={shown[0]} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn('rounded-2xl border p-4', v.cls)}>
                  <p className="flex items-center gap-2 font-display text-lg font-semibold"><v.icon size={18} /> {v.label}</p>
                  <p className="mt-1 text-sm font-semibold text-base-content">{shown[0]} <span className="font-normal text-base-content/50">· {mt.label}</span></p>
                  <p className="mt-1 text-sm text-base-content/75">{shown[3]}</p>
                  {shown[2] === 'special' && <Link href="/dashboard/request-pickup" className="mt-3 inline-block text-sm font-bold text-primary">Book a pickup →</Link>}
                </motion.div>
              );
            })() : (
              <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-2xl border border-dashed border-base-300 p-4 text-sm text-base-content/55">
                {q ? 'We do not have that one yet. Try a simpler word, or ask our chat assistant (bottom right).' : 'Pick a common item above or type your own.'}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* material guide */}
      <div className="card-eco p-6 lg:col-span-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Material">
          {MATERIALS.map((x) => (
            <button key={x.key} role="tab" aria-selected={x.key === mat} onClick={() => setMat(x.key)}
              className={cn('inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition', x.key === mat ? 'border-primary bg-primary text-primary-content shadow' : 'border-base-300 hover:border-primary/50 hover:bg-primary/5')}>
              <x.icon size={16} /> {x.label}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={mat} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-success/30 bg-success/5 p-5">
              <h4 className="flex items-center gap-2 font-display text-lg font-semibold text-success"><Check size={18} /> Do</h4>
              <ul className="mt-3 space-y-2.5 text-sm">{m.dos.map((d) => <li key={d} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-success" />{d}</li>)}</ul>
            </div>
            <div className="rounded-2xl border border-error/30 bg-error/5 p-5">
              <h4 className="flex items-center gap-2 font-display text-lg font-semibold text-error"><XMark size={18} /> Don’t</h4>
              <ul className="mt-3 space-y-2.5 text-sm">{m.donts.map((d) => <li key={d} className="flex gap-2"><XMark size={16} className="mt-0.5 shrink-0 text-error" />{d}</li>)}</ul>
            </div>
          </motion.div>
        </AnimatePresence>
        <p className="mt-5 text-xs text-base-content/45">Rules vary by local recycling centre. When in doubt, ask our assistant or the operator at pickup.</p>
      </div>
    </div>
  );
}
