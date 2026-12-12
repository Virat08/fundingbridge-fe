import React from 'react';

/**
 * Official FundingBridge Logo Vector Component
 * Variants:
 *  - variant="full"       : Stacked corporate mark with wordmark, Private Limited & tagline
 *  - variant="horizontal" : Full horizontal corporate lockup with bridge, bars, arrow, and tagline
 *  - variant="sidebar"    : Compact horizontal mark for sidebar & headers
 *  - variant="icon"       : Suspension bridge + rising growth bars + gold arrow mark only
 * Themes:
 *  - darkBg={true}        : Light silver-blue + gold for #0B1929 / #142B45 dark navy backgrounds
 *  - darkBg={false}       : Deep navy #142B45 + gold #D9AD55 for white/light backgrounds
 */
export default function BrandLogo({ variant = 'sidebar', compact = false, darkBg = false }) {
  const mode = compact ? 'icon' : variant;
  const uid = React.useId().replace(/:/g, '');

  const BridgeMark = ({ className = 'h-10 w-12' }) => (
    <svg viewBox="0 0 140 102" className={className} fill="none" aria-label="FundingBridge Emblem">
      <defs>
        <linearGradient id={`navyTower-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={darkBg ? '#9AB8D9' : '#2C527C'} />
          <stop offset="100%" stopColor={darkBg ? '#486E98' : '#142B45'} />
        </linearGradient>
        <linearGradient id={`goldGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3D58B" />
          <stop offset="55%" stopColor="#D9AD55" />
          <stop offset="100%" stopColor="#A67C27" />
        </linearGradient>
        <linearGradient id={`barGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={darkBg ? '#84ACD8' : '#2E5682'} />
          <stop offset="100%" stopColor={darkBg ? '#35587F' : '#142B45'} />
        </linearGradient>
      </defs>

      {/* Left Suspension Tower & Hangers */}
      <path d="M51 11L53 66H47L49 11C49 9 51 9 51 11Z" fill={`url(#navyTower-${uid})`} />
      <path d="M50 13C38 29 22 38 6 43" stroke={darkBg ? '#8EB0D5' : '#203F60'} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M50 13C59 27 68 33 76 34" stroke={darkBg ? '#8EB0D5' : '#203F60'} strokeWidth="2" strokeLinecap="round" />
      <path d="M18 38V48M27 34V46M36 28V44M44 21V43M58 24V43M66 30V44" stroke={darkBg ? '#6D92BA' : '#31547A'} strokeWidth="1.2" opacity="0.85" />

      {/* Right Gold Suspension Tower & Hangers */}
      <path d="M97 14L99 66H93L95 14C95 12 97 12 97 14Z" fill={`url(#goldGrad-${uid})`} />
      <path d="M96 16C89 28 82 33 75 34" stroke={`url(#goldGrad-${uid})`} strokeWidth="2" strokeLinecap="round" />
      <path d="M96 16C106 30 119 38 134 45" stroke={`url(#goldGrad-${uid})`} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M82 32V45M89 25V46M105 26V47M113 33V49M122 39V52" stroke="#D9AD55" strokeWidth="1.2" opacity="0.9" />

      {/* Sweeping Dual-Tone Bridge Deck */}
      <path d="M4 51C28 41 56 39 84 44C72 47 36 47 4 57Z" fill={`url(#navyTower-${uid})`} />
      <path d="M4 49C36 37 78 36 136 53L136 59C92 44 48 42 4 52Z" fill={`url(#goldGrad-${uid})`} />

      {/* 4 Ascending Growth Bars */}
      <rect x="57" y="67" width="6.5" height="9" rx="1.2" fill={`url(#barGrad-${uid})`} />
      <rect x="66.5" y="61" width="6.5" height="15" rx="1.2" fill={`url(#barGrad-${uid})`} />
      <rect x="76" y="55" width="6.5" height="21" rx="1.2" fill={`url(#barGrad-${uid})`} />
      <rect x="85.5" y="49" width="6.5" height="27" rx="1.2" fill={`url(#barGrad-${uid})`} />

      {/* Curved Gold Upward Growth Arrow */}
      <path d="M52 72C66 88 86 85 98 67" stroke={`url(#goldGrad-${uid})`} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M91 66L101.5 60.5L100 72.5Z" fill={`url(#goldGrad-${uid})`} />
    </svg>
  );

  if (mode === 'icon') {
    return (
      <div className={`inline-flex items-center justify-center rounded-xl p-1 ${darkBg ? 'bg-navy-900/60' : 'bg-navy-800/5'}`}>
        <BridgeMark className="h-8 w-10" />
      </div>
    );
  }

  if (mode === 'horizontal') {
    return (
      <div className="inline-flex items-center gap-3.5 select-none max-w-full">
        <BridgeMark className="h-14 w-[74px] shrink-0 drop-shadow-sm" />
        <div className="leading-tight min-w-0 text-left">
          <div className="text-lg sm:text-xl font-bold tracking-[0.06em]" style={{ fontFamily: "'Cinzel', Georgia, serif" }}>
            <span className={darkBg ? 'text-slate-100' : 'text-navy-800'}>FUNDING </span>
            <span className="bg-gradient-to-r from-gold-300 via-gold-500 to-gold-400 bg-clip-text text-transparent">
              BRIDGE
            </span>
          </div>
          <div className={`mt-0.5 text-[9.5px] font-bold tracking-[0.16em] uppercase ${darkBg ? 'text-gold-400' : 'text-gold-700'}`}>
            BUSINESS SOLUTIONS PRIVATE LIMITED
          </div>
          <div className={`mt-0.5 text-[8.5px] tracking-[0.18em] uppercase ${darkBg ? 'text-navy-200' : 'text-ink-secondary'}`}>
            CONNECTING NEEDS. BUILDING FUTURES.
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'full') {
    return (
      <div className="flex flex-col items-center text-center select-none max-w-full px-1">
        <BridgeMark className="h-20 w-28 sm:h-24 sm:w-32 drop-shadow-md" />
        <div
          className="mt-2 text-xl sm:text-3xl font-bold tracking-[0.06em]"
          style={{ fontFamily: "'Cinzel', Georgia, serif" }}
        >
          <span className={darkBg ? 'text-slate-100' : 'text-navy-800'}>FUNDING </span>
          <span className="bg-gradient-to-r from-gold-300 via-gold-500 to-gold-400 bg-clip-text text-transparent">
            BRIDGE
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-center gap-2 text-[9px] sm:text-[11px] font-bold tracking-[0.11em] sm:tracking-[0.22em] text-gold-400 uppercase max-w-full">
          <span className="hidden sm:block h-px w-6 bg-gold-500/60" />
          <span>BUSINESS SOLUTIONS PRIVATE LIMITED</span>
          <span className="hidden sm:block h-px w-6 bg-gold-500/60" />
        </div>
        <div className={`mt-1 text-[8.5px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.24em] uppercase ${darkBg ? 'text-navy-200' : 'text-ink-secondary'}`}>
          — CONNECTING NEEDS. BUILDING FUTURES. —
        </div>
      </div>
    );
  }

  // Default: compact horizontal sidebar variant
  return (
    <div className="flex items-center gap-2.5 select-none min-w-0">
      <BridgeMark className="h-9 w-11 shrink-0" />
      <div className="leading-tight min-w-0">
        <div
          className="text-sm font-bold tracking-wider truncate"
          style={{ fontFamily: "'Cinzel', Georgia, serif" }}
        >
          <span className={darkBg ? 'text-white' : 'text-navy-800'}>FUNDING </span>
          <span className="text-gold-500">BRIDGE</span>
        </div>
        <div className={`text-[9px] font-semibold tracking-wider uppercase truncate ${darkBg ? 'text-gold-300' : 'text-ink-secondary'}`}>
          Business Solutions Pvt Ltd
        </div>
      </div>
    </div>
  );
}
