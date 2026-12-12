import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Signature FundingBridge Animated Backdrop
 * - variant="auth" : 3D metallic champagne-gold spheres refracted behind frosted glass + subtle bridge curves & gold particles
 * - variant="hero" : Architectural radial glows, fine bridge arcs & subtle gold particles for dashboard banners
 */
export default function AnimatedBrandBackdrop({ variant = 'auth' }) {
  const isHero = variant === 'hero';
  const reduced = useReducedMotion();

  if (!isHero) {
    const spheres = [
      // Left mid sphere partially peeking behind left edge of frosted glass card
      {
        className: 'left-[8%] sm:left-[18%] lg:left-[24%] top-[34%] h-40 w-40 sm:h-52 sm:w-52',
        bg: 'radial-gradient(circle at 32% 30%, #F7E1A8 0%, #CFA04B 38%, #6D4E1D 72%, #1B1206 100%)',
        animate: { y: [0, -14, 0], x: [0, 8, 0] },
        duration: 11,
      },
      // Top-center large sphere glowing behind top rim of glass card (below logo)
      {
        className: 'left-[45%] top-[16%] sm:top-[20%] h-40 w-40 sm:h-52 sm:w-52',
        bg: 'radial-gradient(circle at 38% 32%, #F5DC9B 0%, #C69642 42%, #593E14 78%, #150E05 100%)',
        animate: { y: [0, 10, 0], scale: [1, 1.03, 1] },
        duration: 13,
      },
      // Top-right crisp sphere resting at upper-right corner
      {
        className: 'right-[6%] sm:right-[18%] lg:right-[23%] top-[10%] sm:top-[12%] h-28 w-28 sm:h-36 sm:w-36',
        bg: 'radial-gradient(circle at 30% 28%, #F8E5B3 0%, #D2A24C 40%, #634618 76%, #181006 100%)',
        animate: { y: [0, -10, 0], x: [0, -6, 0] },
        duration: 9.5,
      },
      // Bottom-left sphere peeking cleanly from bottom rim
      {
        className: 'left-[22%] sm:left-[32%] lg:left-[36%] bottom-[7%] sm:bottom-[10%] h-32 w-32 sm:h-40 sm:w-40',
        bg: 'radial-gradient(circle at 34% 30%, #F4D892 0%, #C99844 40%, #5B4015 76%, #140D04 100%)',
        animate: { y: [0, 10, 0], x: [0, -8, 0] },
        duration: 12,
      },
      // Bottom-right deep bronze/gold sphere
      {
        className: 'right-[4%] sm:right-[14%] lg:right-[20%] bottom-[4%] h-44 w-44 sm:h-56 sm:w-56 opacity-90',
        bg: 'radial-gradient(circle at 30% 28%, #E5BC70 0%, #A47630 42%, #483110 78%, #0E0903 100%)',
        animate: { y: [0, -12, 0], scale: [1, 1.03, 1] },
        duration: 14,
      },
    ];

    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
        {/* Deep obsidian-navy studio vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(20, 43, 69, 0.42) 0%, rgba(7, 11, 20, 0.94) 62%, #030509 100%)',
          }}
        />

        {/* Subtle bridge horizon filament curves */}
        <svg
          viewBox="0 0 1200 500"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-80 opacity-20"
          fill="none"
        >
          <path d="M0 390 C 320 265, 680 260, 1200 350" stroke="#D9AD55" strokeWidth="1.1" className="fb-animate-line" />
          <path d="M0 430 C 420 320, 820 300, 1200 220" stroke="#4F8FF7" strokeWidth="0.9" strokeOpacity="0.45" className="fb-animate-line" />
        </svg>

        {/* Sculptural 3D metallic gold spheres floating behind frosted card */}
        {spheres.map((s, idx) => (
          <motion.div
            key={idx}
            animate={reduced ? undefined : s.animate}
            transition={{ duration: s.duration, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute rounded-full will-change-transform ${s.className} ${idx === 4 ? 'hidden sm:block' : ''}`}
            style={{
              background: s.bg,
              boxShadow: '0 24px 60px rgba(0,0,0,0.75), inset -10px -14px 28px rgba(0,0,0,0.55)',
            }}
          />
        ))}
      </div>
    );
  }

  // Hero Banner Backdrop
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(217,173,85,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.16) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <motion.div
        animate={reduced ? undefined : { x: [0, 22, -8, 0], y: [0, -14, 10, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 -left-20 h-72 w-72 rounded-full opacity-20 blur-3xl will-change-transform"
        style={{ background: 'radial-gradient(circle, #D9AD55 0%, transparent 70%)' }}
      />
      <svg viewBox="0 0 1200 320" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full h-full opacity-20" fill="none">
        <path d="M0 250 C 300 175, 620 170, 1200 225" stroke="#D9AD55" strokeWidth="1.1" />
        <path d="M0 285 C 400 215, 760 195, 1200 130" stroke="#5B86B5" strokeWidth="1" strokeOpacity="0.6" />
      </svg>
    </div>
  );
}
