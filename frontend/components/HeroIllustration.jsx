/** Hand-drawn flat illustration: a doorstep pickup. Pure SVG, brand palette, subtle CSS motion (see globals.css .hero-*). */
export default function HeroIllustration({ className }) {
  const leaf = 'M32 12c10 8 16 16 16 24a16 16 0 0 1-32 0c0-8 6-16 16-24z';
  return (
    <svg viewBox="0 0 640 480" className={className} role="img" aria-label="A collector picking up sorted recycling from a customer's home with a collection truck">
      <defs>
        <linearGradient id="hs-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dff1e6" /><stop offset="1" stopColor="#fdf6e3" /></linearGradient>
        <radialGradient id="hs-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#f6c94c" /><stop offset="1" stopColor="#f6c94c" stopOpacity="0" /></radialGradient>
      </defs>

      <rect width="640" height="480" fill="url(#hs-sky)" />
      <circle cx="540" cy="92" r="70" fill="url(#hs-sun)" />
      <circle cx="540" cy="92" r="30" fill="#f2b92f" />

      <g className="hero-cloud-a" fill="#fff" opacity=".9"><ellipse cx="120" cy="84" rx="46" ry="14" /><ellipse cx="150" cy="72" rx="30" ry="14" /><ellipse cx="96" cy="76" rx="24" ry="11" /></g>
      <g className="hero-cloud-b" fill="#fff" opacity=".75"><ellipse cx="390" cy="54" rx="40" ry="12" /><ellipse cx="414" cy="45" rx="26" ry="12" /></g>

      {/* hills */}
      <path d="M0 318 Q110 262 230 306 T450 300 T640 286 V420 H0Z" fill="#cfe8d8" />
      <path d="M0 352 Q170 318 330 346 T640 336 V420 H0Z" fill="#a9d5bb" />

      {/* ground, pavement, road */}
      <rect y="392" width="640" height="88" fill="#8fc7a5" />
      <rect y="392" width="640" height="16" fill="#e4ece6" />
      <rect y="408" width="640" height="46" fill="#12281d" />
      <line x1="0" y1="431" x2="640" y2="431" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeDasharray="22 16" />

      {/* house */}
      <rect x="28" y="238" width="192" height="154" rx="6" fill="#fffdf8" stroke="#d9d2bd" />
      <polygon points="12,246 124,166 236,246" fill="#0e3b2b" />
      <rect x="184" y="180" width="16" height="42" fill="#0e3b2b" />
      <rect x="112" y="312" width="44" height="80" rx="4" fill="#e8b230" />
      <circle cx="146" cy="354" r="3" fill="#0e3b2b" />
      {[44, 168].map((x) => (
        <g key={x}>
          <rect x={x} y="266" width="44" height="40" rx="4" fill="#cde7f1" stroke="#fff" strokeWidth="3" />
          <path d={`M${x + 22} 266v40M${x} 286h44`} stroke="#fff" strokeWidth="2.5" />
        </g>
      ))}
      {/* sorted bins */}
      {[{ x: 36, c: '#2b7a9b' }, { x: 62, c: '#1d7a4b' }, { x: 88, c: '#e8b230' }].map((b) => (
        <g key={b.x}>
          <rect x={b.x} y="352" width="22" height="40" rx="3" fill={b.c} />
          <rect x={b.x - 2} y="348" width="26" height="7" rx="3" fill="#0e3b2b" fillOpacity=".35" />
          <circle cx={b.x + 11} cy="374" r="5" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2" />
        </g>
      ))}

      {/* customer, waving */}
      <g>
        <rect x="177" y="368" width="9" height="24" rx="3" fill="#274a3a" /><rect x="187" y="368" width="9" height="24" rx="3" fill="#274a3a" />
        <rect x="174" y="332" width="26" height="40" rx="11" fill="#2b7a9b" />
        <circle cx="187" cy="320" r="10.5" fill="#e3b48a" />
        <path d="M176.5 318c1-9 19-10 21 0-5-4-15-4-21 0z" fill="#3a2a1d" />
        <g className="hero-wave" style={{ transformOrigin: '198px 342px' }}><path d="M198 342l12-18" stroke="#e3b48a" strokeWidth="7" strokeLinecap="round" /></g>
      </g>

      {/* tree */}
      <rect x="258" y="344" width="8" height="48" fill="#6b4a2f" />
      <circle cx="262" cy="326" r="30" fill="#2e9e5b" /><circle cx="246" cy="338" r="17" fill="#3fbf7f" /><circle cx="280" cy="334" r="16" fill="#3fbf7f" />

      {/* collector with bin */}
      <g>
        <rect x="302" y="368" width="9" height="24" rx="3" fill="#274a3a" /><rect x="312" y="368" width="9" height="24" rx="3" fill="#274a3a" />
        <rect x="300" y="332" width="28" height="40" rx="11" fill="#0e3b2b" />
        <rect x="303" y="335" width="22" height="33" rx="6" fill="#e8b230" /><rect x="303" y="345" width="22" height="3" fill="#fff" opacity=".85" /><rect x="303" y="355" width="22" height="3" fill="#fff" opacity=".85" />
        <circle cx="314" cy="320" r="10.5" fill="#c98f63" />
        <path d="M302.5 318c1-11 22-11 23 0z" fill="#1d7a4b" /><rect x="320" y="316" width="11" height="3.5" rx="1.5" fill="#1d7a4b" />
        <path d="M326 344l14 12" stroke="#c98f63" strokeWidth="7" strokeLinecap="round" />
        {/* wheelie bin */}
        <path d="M334 356h30l-4 36h-22z" fill="#1d7a4b" /><rect x="331" y="351" width="36" height="8" rx="3" fill="#0e3b2b" />
        <path d="M349 366l5 8h-10z" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="342" cy="393" r="4" fill="#12281d" />
      </g>

      {/* truck */}
      <g className="hero-truck">
        <rect x="382" y="326" width="164" height="94" rx="10" fill="#1d7a4b" />
        <rect x="382" y="404" width="164" height="16" fill="#0e3b2b" fillOpacity=".25" />
        <g transform="translate(432 336) scale(.95)"><path d={leaf} fill="#e8b230" /><path d="M32 20v30M32 36l-8-7M32 42l8-7" stroke="#0e3b2b" strokeWidth="3.5" strokeLinecap="round" fill="none" /></g>
        <text x="464" y="407" textAnchor="middle" fontSize="12" fontWeight="800" letterSpacing="2" fill="#fff" fillOpacity=".9" fontFamily="Manrope Variable, sans-serif">ECOCYCLE</text>
        <path d="M546 352h30q16 4 22 24l4 44h-56z" fill="#e8b230" />
        <path d="M556 360h20q10 3 14 16h-34z" fill="#cde7f1" />
        <rect x="372" y="420" width="238" height="9" rx="4" fill="#0e3b2b" />
        {[424, 574].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="432" r="19" fill="#12281d" />
            <g className="hero-wheel" style={{ transformOrigin: `${cx}px 432px` }}><circle cx={cx} cy="432" r="9" fill="#dfe6e1" /><path d={`M${cx} 424v16M${cx - 8} 432h16`} stroke="#12281d" strokeWidth="2" /></g>
          </g>
        ))}
      </g>

      {/* drifting leaves */}
      {[{ x: 300, y: 250, d: '0s' }, { x: 470, y: 270, d: '1.5s' }, { x: 80, y: 200, d: '3s' }].map((l) => (
        <path key={l.x} className="hero-leaf" style={{ animationDelay: l.d }} transform={`translate(${l.x} ${l.y}) scale(.32)`} d={leaf} fill="#2e9e5b" opacity=".55" />
      ))}
    </svg>
  );
}
