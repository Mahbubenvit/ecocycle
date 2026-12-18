import { Recycle, Leaf } from 'lucide-react';

/** Hand-built banner illustration: collection truck, sorted bins and a green city skyline. */
export default function HeroArt({ className }) {
  return (
    <svg viewBox="0 0 640 520" className={className} role="img" aria-label="Illustration of a recycling truck collecting sorted waste bins in a green neighbourhood">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9f0e1" /><stop offset="1" stopColor="#f5f2e9" /></linearGradient>
        <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5fb27a" /><stop offset="1" stopColor="#2f8a55" /></linearGradient>
      </defs>
      <rect width="640" height="520" rx="36" fill="url(#sky)" />
      <circle cx="520" cy="96" r="52" fill="#e8b230" opacity=".95" />
      <circle cx="520" cy="96" r="72" fill="#e8b230" opacity=".18" />
      <g opacity=".9" fill="#ffffff"><ellipse cx="130" cy="92" rx="52" ry="16" /><ellipse cx="166" cy="80" rx="32" ry="14" /><ellipse cx="400" cy="150" rx="44" ry="13" /></g>
      {/* skyline */}
      <g fill="#bfdcc8"><rect x="40" y="250" width="46" height="120" rx="6" /><rect x="96" y="210" width="40" height="160" rx="6" /><rect x="470" y="230" width="52" height="140" rx="6" /><rect x="532" y="270" width="44" height="100" rx="6" /></g>
      <g fill="#9ccbab"><rect x="52" y="266" width="8" height="10" /><rect x="68" y="266" width="8" height="10" /><rect x="52" y="290" width="8" height="10" /><rect x="68" y="290" width="8" height="10" /><rect x="106" y="230" width="8" height="10" /><rect x="120" y="230" width="8" height="10" /><rect x="106" y="256" width="8" height="10" /><rect x="482" y="250" width="8" height="10" /><rect x="500" y="250" width="8" height="10" /><rect x="482" y="276" width="8" height="10" /></g>
      {/* hills */}
      <path d="M0 400 C120 340 240 350 340 385 C440 420 540 360 640 380 V520 H0Z" fill="url(#hill1)" />
      <path d="M0 450 C140 420 260 440 380 455 C480 468 560 440 640 450 V520 H0Z" fill="#1d7a4b" />
      <rect x="0" y="468" width="640" height="52" fill="#12281d" opacity=".9" />
      <g stroke="#e8b230" strokeWidth="4" strokeDasharray="26 22"><path d="M0 496 H640" /></g>
      {/* trees */}
      <g><rect x="574" y="372" width="8" height="40" fill="#5a3b20" /><circle cx="578" cy="360" r="28" fill="#2f8a55" /><circle cx="560" cy="376" r="18" fill="#4eaa56" /></g>
      <g><rect x="36" y="384" width="8" height="34" fill="#5a3b20" /><circle cx="40" cy="372" r="24" fill="#4eaa56" /></g>
      {/* bins */}
      <g className="float-mid">
        <g transform="translate(70 360)"><rect x="0" y="14" width="60" height="78" rx="8" fill="#2b7a9b" /><rect x="-5" y="4" width="70" height="16" rx="6" fill="#1d5f86" /><Recycle x="14" y="34" width="32" height="32" color="#fff" strokeWidth={2.2} /></g>
        <g transform="translate(140 372)"><rect x="0" y="14" width="56" height="66" rx="8" fill="#1d7a4b" /><rect x="-5" y="4" width="66" height="16" rx="6" fill="#0e3b2b" /><Leaf x="13" y="30" width="30" height="30" color="#fff" strokeWidth={2.2} /></g>
        <g transform="translate(206 380)"><rect x="0" y="14" width="52" height="58" rx="8" fill="#e8b230" /><rect x="-5" y="4" width="62" height="16" rx="6" fill="#b88a12" /><Recycle x="11" y="28" width="30" height="30" color="#2a1f00" strokeWidth={2.2} /></g>
      </g>
      {/* truck */}
      <g className="drive">
        <g transform="translate(270 318)">
          <rect x="0" y="22" width="212" height="112" rx="14" fill="#1d7a4b" />
          <rect x="0" y="22" width="212" height="22" rx="10" fill="#17633d" />
          <path d="M212 56h54a14 14 0 0 1 12 7l22 38a14 14 0 0 1 2 7v26H212z" fill="#e8b230" />
          <path d="M232 70h40a6 6 0 0 1 5 3l14 24h-59z" fill="#d9f0e1" />
          <rect x="0" y="134" width="300" height="16" rx="6" fill="#12281d" />
          <circle cx="56" cy="152" r="26" fill="#12281d" /><circle cx="56" cy="152" r="11" fill="#cfd5de" />
          <circle cx="238" cy="152" r="26" fill="#12281d" /><circle cx="238" cy="152" r="11" fill="#cfd5de" />
          <circle cx="106" cy="78" r="38" fill="#ffffff" opacity=".16" />
          <Recycle x="76" y="48" width="60" height="60" color="#fff" strokeWidth={1.8} />
          <rect x="146" y="10" width="46" height="18" rx="5" fill="#2b7a9b" transform="rotate(-8 169 19)" />
        </g>
      </g>
      {/* floating leaves */}
      <g className="float-slow" fill="#4eaa56"><path d="M300 190c18-22 46-20 58-10-6 24-34 34-58 10z" /><path d="M120 150c14-16 34-14 42-6-4 18-24 24-42 6z" fill="#2f8a55" /></g>
    </svg>
  );
}
