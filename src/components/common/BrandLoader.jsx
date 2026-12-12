import React from 'react';
import BrandLogo from './BrandLogo';
import AnimatedBrandBackdrop from './AnimatedBrandBackdrop';

export default function BrandLoader({ fullScreen = true, label = 'Loading FundingBridge CRM...' }) {
  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-navy-800 text-white ${
        fullScreen ? 'min-h-screen' : 'min-h-[60vh] rounded-xl'
      }`}
    >
      <AnimatedBrandBackdrop variant="hero" />
      <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center fb-animate-enter">
        <div className="animate-pulse">
          <BrandLogo variant="icon" darkBg />
        </div>
        <div className="h-1 w-40 overflow-hidden rounded-full bg-navy-700">
          <div className="h-full w-1/2 animate-[pulse_1.2s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-gold-500 to-gold-300" />
        </div>
        <p className="text-xs font-medium tracking-wider text-gold-300 uppercase">{label}</p>
      </div>
    </div>
  );
}
