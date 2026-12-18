import Link from 'next/link';
import { Briefcase, Home, Recycle, Cpu, Scale, BellRing, ArrowRight } from 'lucide-react';
import Reveal from '@/components/Reveal';
import CategoryCard from '@/components/CategoryCard';
import { publicFetch } from '@/lib/public-api';
import { money } from '@/lib/utils';
import FeeEstimator from '@/components/FeeEstimator';

export const metadata = { title: 'Our Services' };
export const dynamic = 'force-dynamic';

const services = [
  { icon: Home, title: 'Household Pickup', text: 'Doorstep collection of everyday recyclables – plastic, paper, glass and metal – at a time that suits you.' },
  { icon: Briefcase, title: 'Business Collection', text: 'Regular, documented collection for shops, offices and cafés, with a recycling summary for every pickup.' },
  { icon: Scale, title: 'Weigh & Pay Fairly', text: 'Our operators weigh your waste on site. You pay the saved price per kg × the actual weight – nothing more.' },
  { icon: Recycle, title: 'Sorting & Recycling', text: 'Collected waste is sorted into recyclable and non-recyclable fractions and sent to partner recycling centers.' },
  { icon: Cpu, title: 'E-Waste & Special Items', text: 'Small electronics and cables are collected separately so valuable metals can be safely recovered.' },
  { icon: BellRing, title: 'Tracking & Alerts', text: 'A clear status timeline and in-app notifications keep you informed at every stage.' },
];

export default async function ServicesPage() {
  const res = await publicFetch('/categories');
  const categories = res?.data || [];
  return (
    <>
      <section className="leaf-bg">
        <div className="container-page py-16 text-center sm:py-20">
          <Reveal className="mx-auto max-w-3xl">
            <p className="eyebrow">Our services</p>
            <h1 className="mt-3 font-display text-4xl font-semibold text-secondary sm:text-5xl">Everything you need to recycle with confidence</h1>
            <p className="lead mt-4">From the first request to the final recycling report, we handle the whole journey.</p>
            <Link href="/dashboard/request-pickup" className="btn-eco mt-7">Request Pickup <ArrowRight size={18} /></Link>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container-page grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.05} className="card-eco flex h-full flex-col p-7">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><s.icon size={26} /></span>
              <h2 className="mt-5 font-display text-xl font-semibold text-secondary">{s.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-base-content/70">{s.text}</p>
              <Link href="/dashboard/request-pickup" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary">Request Pickup <ArrowRight size={15} /></Link>
            </Reveal>
          ))}
        </div>
      </section>

      {categories.length > 0 && (
        <section id="estimator" className="section scroll-mt-20">
          <div className="container-page">
            <Reveal className="mx-auto mb-8 max-w-2xl text-center">
              <p className="eyebrow">Plan ahead</p>
              <h2 className="h-section mt-2">Know the cost before you book</h2>
            </Reveal>
            <FeeEstimator categories={categories} />
          </div>
        </section>
      )}

      <section className="section bg-base-200/70">
        <div className="container-page">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Available collection services</p>
            <h2 className="h-section mt-2">Waste we collect right now</h2>
            <p className="lead mt-3">Live from our catalogue – categories and prices are maintained by our administrators.</p>
          </Reveal>
          {categories.length ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((c, i) => (
                <Reveal key={c._id} delay={i * 0.04} className="relative h-full">
                  <CategoryCard c={c} />
                  <span className="absolute right-3 top-3 rounded-full bg-base-100/95 px-3 py-1 text-xs font-bold text-primary shadow">{money(c.pricePerKg)} / kg</span>
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="mt-10 rounded-2xl border border-dashed border-base-300 p-10 text-center text-base-content/60">No active categories are available at the moment.</p>
          )}
          <div className="mt-10 text-center">
            <Link href="/dashboard/request-pickup" className="btn-eco">Request Pickup</Link>
          </div>
        </div>
      </section>
    </>
  );
}
