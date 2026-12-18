import Link from 'next/link';

export function LogoMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#1d7a4b" />
      <path d="M32 12c10 8 16 16 16 24a16 16 0 0 1-32 0c0-8 6-16 16-24z" fill="#e8b230" />
      <path d="M32 20v30M32 36l-8-7M32 42l8-7" stroke="#0e3b2b" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function Logo({ href = '/', light = false }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="EcoCycle home">
      <LogoMark />
      <span className={`font-display text-xl font-semibold tracking-tight ${light ? 'text-white' : 'text-secondary'}`}>
        Eco<span className="text-primary">Cycle</span>
      </span>
    </Link>
  );
}
