import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarCheck, CircleDollarSign, ClipboardList, Droplets, Leaf, Recycle, ShieldCheck, Smartphone, Sparkles, Truck, UserCheck, Wallet, Check, X as XMark, Quote } from 'lucide-react';
import Hero from '@/components/Hero';
import SortGuide from '@/components/SortGuide';
import CategoryCard from '@/components/CategoryCard';
import Reveal from '@/components/Reveal';
import { publicFetch } from '@/lib/public-api';

export const dynamic = 'force-dynamic';

const why = [
  { icon: CircleDollarSign, title: 'Pay by actual weight', text: 'You only pay for what is really collected. Prices per kg are public and saved with your request.' },
  { icon: CalendarCheck, title: 'Pickup that fits your day', text: 'Choose your date and time slot. Our operators confirm the exact schedule for you.' },
  { icon: ShieldCheck, title: 'Verified, secure payments', text: 'Every payment is verified with the payment gateway on our server before it counts.' },
  { icon: Recycle, title: 'Transparent recycling', text: 'See how many kilograms were recycled versus sent to disposal for every request.' },
  { icon: Smartphone, title: 'Track everything', text: 'Live status timeline and in-app notifications from request to completion.' },
  { icon: Sparkles, title: 'AI recycling guide', text: 'Not sure where an item belongs? Our built-in assistant answers in seconds.' },
];

const steps = [
  { icon: ClipboardList, title: 'Submit a request', text: 'Pick categories, estimate the weight and choose a pickup slot.' },
  { icon: UserCheck, title: 'Admin approves', text: 'We review your request and assign a trained operator.' },
  { icon: Truck, title: 'Operator collects', text: 'The operator confirms the schedule, collects and weighs your waste.' },
  { icon: Wallet, title: 'You pay the fee', text: 'The final fee = actual weight × price per kg. Pay securely online.' },
  { icon: Recycle, title: 'Sorted & recycled', text: 'Waste is sorted and you can see the recycling summary.' },
];

const facts = [
  { icon: Droplets, big: 'Up to 95%', text: 'less energy is needed to make aluminium from recycled metal than from raw ore.' },
  { icon: Recycle, big: '∞', text: 'Glass can be recycled again and again without losing quality or purity.' },
  { icon: Leaf, big: 'Hundreds of years', text: 'is how long a plastic bottle can persist in the environment if it is not recycled.' },
];


const faqs = [
  { q: 'How much does a pickup cost?', a: 'The fee is calculated from the actual weight collected multiplied by the price per kg of each category. You can see the unit prices before you submit a request.' },
  { q: 'Can I request several waste types at once?', a: 'Yes. Select as many active categories as you need in a single request and enter an estimated weight for each.' },
  { q: 'When do I pay?', a: 'After the operator records the real weight and confirms the final fee, your request moves to “Awaiting payment” and you can pay online.' },
  { q: 'Can I cancel a request?', a: 'You can cancel while the request is Requested, Approved or Scheduled. Once collection starts it can no longer be cancelled.' },
];

export default async function HomePage() {
  const res = await publicFetch('/categories');
  const categories = res?.data || [];

  return (
    <>
      {/* 1. HERO */}
      <Hero categories={categories} />

      {/* 2. CATEGORIES */}
      <section className="section">
        <div className="container-page">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">What we collect</p>
            <h2 className="h-section mt-2">Waste categories we accept</h2>
            <p className="lead mt-3">Every category below is managed live by our team – if it is listed, we collect it.</p>
          </Reveal>
          {categories.length ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categories.slice(0, 6).map((c, i) => (
                <Reveal key={c._id} delay={i * 0.05}><CategoryCard c={c} /></Reveal>
              ))}
            </div>
          ) : (
            <p className="mt-10 rounded-2xl border border-dashed border-base-300 p-10 text-center text-base-content/60">Categories will appear here as soon as they are published.</p>
          )}
          <div className="mt-10 text-center"><Link href="/waste-categories" className="btn-eco-outline">View all categories</Link></div>
        </div>
      </section>

      {/* 3. WHY */}
      <section className="section bg-base-200/70">
        <div className="container-page">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Why choose us</p>
            <h2 className="h-section mt-2">Recycling that feels effortless</h2>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {why.map((w, i) => (
              <Reveal key={w.title} delay={i * 0.05} className="card-eco h-full p-6">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><w.icon size={24} /></span>
                <h3 className="mt-4 font-display text-xl font-semibold text-secondary">{w.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-base-content/70">{w.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section className="section">
        <div className="container-page">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">How it works</p>
            <h2 className="h-section mt-2">From your door to a new life in 5 steps</h2>
          </Reveal>
          <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            <span className="absolute left-[10%] right-[10%] top-8 hidden border-t-2 border-dashed border-primary/30 lg:block" aria-hidden />
            {steps.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.08} className="relative flex flex-col items-center text-center">
                <span className="relative z-10 grid h-16 w-16 place-items-center rounded-full border-4 border-base-100 bg-primary text-primary-content shadow-lg"><s.icon size={26} /></span>
                <span className="mt-3 text-xs font-bold uppercase tracking-widest text-accent-content/70"><span className="rounded-full bg-accent px-2 py-0.5 text-accent-content">Step {i + 1}</span></span>
                <h3 className="mt-2 font-display text-lg font-semibold text-secondary">{s.title}</h3>
                <p className="mt-1 text-sm text-base-content/65">{s.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. AWARENESS */}
      <section className="section bg-secondary text-secondary-content">
        <div className="container-page">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow !text-accent">Recycling awareness</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">Small habits, big planet-sized impact</h2>
            <p className="mt-3 text-secondary-content/70">Recycling saves raw materials and energy, cuts landfill and keeps litter out of our rivers and oceans.</p>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {facts.map((f, i) => (
              <Reveal key={f.big} delay={i * 0.08} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <f.icon className="text-accent" size={28} />
                <p className="mt-4 font-display text-3xl font-semibold text-white">{f.big}</p>
                <p className="mt-2 text-sm text-secondary-content/75">{f.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6a. SORT IT RIGHT */}
      <section className="section">
        <div className="container-page">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Sort it right</p>
            <h2 className="h-section mt-2">Not sure where it goes? Check here.</h2>
            <p className="lead mt-3">Search any item for an instant answer, or browse the do &amp; don’t list for each material.</p>
          </Reveal>
          <SortGuide />
        </div>
      </section>

      {/* 6b. FAQ */}
      <section className="section bg-base-200/70">
        <div className="container-page grid gap-10 lg:grid-cols-5">
          <Reveal className="lg:col-span-2">
            <p className="eyebrow">FAQ</p>
            <h2 className="h-section mt-2">Questions, answered</h2>
            <p className="lead mt-3">Still curious? Ask Eco, our AI assistant, using the chat button in the corner.</p>
            <Quote className="mt-6 text-primary/30" size={48} />
          </Reveal>
          <div className="space-y-3 lg:col-span-3">
            {faqs.map((f, i) => (
              <Reveal key={f.q} delay={i * 0.05}>
                <div className="collapse collapse-arrow rounded-2xl border border-base-300 bg-base-100">
                  <input type="radio" name="faq" defaultChecked={i === 0} aria-label={f.q} />
                  <div className="collapse-title font-display text-lg font-semibold text-secondary">{f.q}</div>
                  <div className="collapse-content text-sm leading-relaxed text-base-content/70"><p>{f.a}</p></div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section">
        <div className="container-page">
          <Reveal className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-center text-primary-content sm:px-12">
            <Recycle className="absolute -right-8 -top-8 opacity-10" size={220} />
            <h2 className="relative font-display text-3xl font-semibold sm:text-4xl">Ready for your first pickup?</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-primary-content/85">Create a free account and schedule a collection in under two minutes.</p>
            <div className="relative mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/register" className="btn rounded-full border-0 bg-accent px-7 text-accent-content hover:bg-amber-400">Get started free</Link>
              <Link href="/waste-categories" className="btn btn-outline rounded-full border-white/60 px-7 text-white hover:bg-white hover:text-primary">See prices</Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
