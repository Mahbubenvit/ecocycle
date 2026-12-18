'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarClock, CheckCircle2, Scale, ShieldCheck, Truck } from 'lucide-react';
import HeroIllustration from './HeroIllustration';
import { money } from '@/lib/utils';

const POINTS = [
  { icon: CalendarClock, title: 'You choose the time', text: 'Pick a day and a two-hour slot that suits you.' },
  { icon: Scale, title: 'Pay for real weight', text: 'We weigh at your door. No flat fees, no surprises.' },
  { icon: ShieldCheck, title: 'See where it goes', text: 'Every pickup ends with a clear recycling report.' },
];

const fade = (delay = 0) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay, ease: 'easeOut' } });

export default function Hero({ categories = [] }) {
  const sample = categories.find((c) => /plastic/i.test(c.name)) || categories[0];
  const kgSample = 5;

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-base-200/70 to-base-100">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-primary/10 blur-3xl" />
      <div className="container-page relative grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[0.95fr_1.05fr]">
        <div>
          <motion.p {...fade()} className="eyebrow">Doorstep recycling pickup</motion.p>
          <motion.h1 {...fade(0.05)} className="mt-4 font-display text-4xl font-semibold leading-[1.1] text-secondary sm:text-5xl lg:text-[3.3rem]">
            Recycling that comes to your door.
          </motion.h1>
          <motion.p {...fade(0.1)} className="lead mt-5 max-w-xl">
            Tell us what you have and when you are home. A trained collector weighs it, you pay only for that weight, and we show you what was recycled.
          </motion.p>
          <motion.div {...fade(0.15)} className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/dashboard/request-pickup" className="btn-eco group">Book a pickup <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></Link>
            <Link href="/services#estimator" className="btn-eco-outline">See what it costs</Link>
          </motion.div>
          <motion.ul {...fade(0.22)} className="mt-10 grid gap-6 border-t border-base-300 pt-7 sm:grid-cols-3">
            {POINTS.map((p) => (
              <li key={p.title} className="flex gap-3">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><p.icon size={18} /></span>
                <div>
                  <p className="text-sm font-bold text-secondary">{p.title}</p>
                  <p className="mt-0.5 text-sm leading-snug text-base-content/65">{p.text}</p>
                </div>
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div {...fade(0.15)} className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div className="overflow-hidden rounded-[2rem] border border-base-300 shadow-2xl shadow-primary/10">
            <HeroIllustration className="block h-auto w-full" />
          </div>

          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="absolute -left-3 top-8 flex items-center gap-3 rounded-2xl border border-base-300 bg-base-100 px-4 py-3 shadow-lg sm:-left-6">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-primary"><Truck size={18} /></span>
            <div>
              <p className="text-sm font-bold text-secondary">Pickup scheduled</p>
              <p className="text-xs text-base-content/60">Tue · 10:00 – 12:00</p>
            </div>
          </motion.div>

          {sample && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="absolute right-3 top-[40%] rounded-2xl border border-base-300 bg-base-100 px-5 py-3.5 shadow-lg sm:-right-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-base-content/50"><CheckCircle2 size={13} className="text-primary" /> Example fee</p>
              <p className="mt-0.5 font-display text-2xl font-semibold text-secondary">{money(sample.pricePerKg * kgSample)}</p>
              <p className="text-xs text-base-content/60">{kgSample} kg {sample.name.toLowerCase()} · {money(sample.pricePerKg)}/kg</p>
            </motion.div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
