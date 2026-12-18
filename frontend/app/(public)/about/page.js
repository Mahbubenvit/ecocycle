import Link from 'next/link';
import { Eye, HeartHandshake, Leaf, Target, UserCog, Truck, User } from 'lucide-react';
import Reveal from '@/components/Reveal';

export const metadata = { title: 'About Us' };

const values = [
  { icon: Target, title: 'Our mission', text: 'Make responsible waste disposal the easiest choice for every household and business.' },
  { icon: Eye, title: 'Our vision', text: 'Cities where almost every collectable material finds its way back into the economy.' },
  { icon: HeartHandshake, title: 'Our promise', text: 'Fair prices by actual weight, honest recycling numbers and respectful service.' },
];
const roles = [
  { icon: User, title: 'Customers', text: 'Request pickups, follow progress, pay securely and read their recycling summary.' },
  { icon: Truck, title: 'Operators', text: 'Schedule pickups, weigh waste on site, calculate fees and record sorting results.' },
  { icon: UserCog, title: 'Administrators', text: 'Manage categories, prices, service areas and operators, and approve every request.' },
];

export default function AboutPage() {
  return (
    <>
      <section className="leaf-bg">
        <div className="container-page py-16 text-center sm:py-24">
          <Reveal className="mx-auto max-w-3xl">
            <p className="eyebrow">About EcoCycle</p>
            <h1 className="mt-3 font-display text-4xl font-semibold text-secondary sm:text-5xl">We turn everyday waste into a second chance</h1>
            <p className="lead mt-5">EcoCycle is a waste collection and recycling platform that connects people, collection teams and recycling centers in one transparent workflow.</p>
          </Reveal>
        </div>
      </section>
      <section className="section">
        <div className="container-page grid gap-5 md:grid-cols-3">
          {values.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.06} className="card-eco h-full p-7">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><v.icon /></span>
              <h2 className="mt-4 font-display text-xl font-semibold text-secondary">{v.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-base-content/70">{v.text}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="section bg-base-200/70">
        <div className="container-page">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Who uses the platform</p>
            <h2 className="h-section mt-2">One platform, three roles</h2>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {roles.map((r, i) => (
              <Reveal key={r.title} delay={i * 0.06} className="card-eco h-full p-7 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-secondary text-secondary-content"><r.icon /></span>
                <h3 className="mt-4 font-display text-xl font-semibold text-secondary">{r.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-base-content/70">{r.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow">Our approach</p>
            <h2 className="h-section mt-2">Transparent from pickup to recycling</h2>
            <p className="lead mt-4">We record the real weight at collection, calculate the final fee on our servers and show the recyclable vs non-recyclable split afterwards – so you always know what happened to your waste.</p>
            <Link href="/register" className="btn-eco mt-6">Join EcoCycle</Link>
          </Reveal>
          <Reveal delay={0.1} className="grid grid-cols-2 gap-4">
            {['Verified payments', 'Weight-based pricing', 'Recycling reports', 'Real-time notifications'].map((t) => (
              <div key={t} className="card-eco flex items-center gap-3 p-5"><Leaf className="text-primary" size={20} /><span className="text-sm font-semibold">{t}</span></div>
            ))}
          </Reveal>
        </div>
      </section>
    </>
  );
}
