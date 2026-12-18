'use client';
import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import Logo from './Logo';
import { FacebookIcon, InstagramIcon, LinkedinIcon, XIcon, YoutubeIcon } from './SocialIcons';
import { useApi } from '@/lib/hooks';

const quick = [
  ['Home', '/'],
  ['About Us', '/about'],
  ['Services', '/services'],
  ['Waste Categories', '/waste-categories'],
  ['Login', '/login'],
  ['Register', '/register'],
];
const socials = [
  { name: 'X', href: 'https://x.com', Icon: XIcon },
  { name: 'Facebook', href: 'https://facebook.com', Icon: FacebookIcon },
  { name: 'Instagram', href: 'https://instagram.com', Icon: InstagramIcon },
  { name: 'LinkedIn', href: 'https://linkedin.com', Icon: LinkedinIcon },
  { name: 'YouTube', href: 'https://youtube.com', Icon: YoutubeIcon },
];

export default function Footer() {
  const { data } = useApi('/categories?limit=6', { revalidateOnMount: true });
  return (
    <footer className="mt-auto bg-secondary text-secondary-content">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo light />
          <p className="text-sm leading-relaxed text-secondary-content/75">
            EcoCycle makes waste collection effortless: request a pickup, pay fairly by actual weight and see exactly how much of your waste was recycled.
          </p>
          <div className="flex gap-2">
            {socials.map(({ name, href, Icon }) => (
              <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-accent hover:text-accent-content">
                <Icon width={16} height={16} />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-4 font-display text-lg text-white">Quick Links</h3>
          <ul className="space-y-2 text-sm text-secondary-content/75">
            {quick.map(([l, h]) => (
              <li key={h}><Link className="hover:text-accent" href={h}>{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 font-display text-lg text-white">Waste Categories</h3>
          <ul className="space-y-2 text-sm text-secondary-content/75">
            {(data || []).slice(0, 6).map((c) => (
              <li key={c._id}><Link className="hover:text-accent" href={`/waste-categories?category=${c.slug}`}>{c.name}</Link></li>
            ))}
            {!data?.length && <li><Link className="hover:text-accent" href="/waste-categories">Browse all categories</Link></li>}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 font-display text-lg text-white">Contact</h3>
          <ul className="space-y-3 text-sm text-secondary-content/75">
            <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-accent" /> 24 Green Avenue, Metro City</li>
            <li className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0 text-accent" /> <a href="mailto:hello@ecocycle.example" className="hover:text-accent">hello@ecocycle.example</a></li>
            <li className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-accent" /> <a href="tel:+10000000000" className="hover:text-accent">+1 000 000 0000</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-xs text-secondary-content/60 sm:flex-row">
          <p>© {new Date().getFullYear()} EcoCycle – Smart Waste Collection & Recycling. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-accent">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-accent">Terms and Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
