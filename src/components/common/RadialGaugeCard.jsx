import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';

/**
 * Executive Semicircular Arc Gauge Card (directly inspired by reference #2 top-right Sales Report card)
 */
export default function RadialGaugeCard({
  title = 'Revenue Overview',
  subtitle = 'Authorized financial summary',
  centerValue = '₹0',
  centerLabel = 'Summary',
  progressPercent = 72,
  leftLabel = 'Received',
  leftValue = '₹0',
  rightLabel = 'Pending',
  rightValue = '₹0',
}) {
  const reduced = useReducedMotion();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const clamped = Math.max(8, Math.min(100, Number(progressPercent || 0)));

  const radius = 84;
  const circumference = Math.PI * radius; // semicircle length
  const targetOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="fb-card-interactive p-5 flex flex-col justify-between h-full">
      <div>
        <h3 className="text-sm font-bold text-ink-primary">{title}</h3>
        <p className="text-xs text-ink-secondary mt-0.5">{subtitle}</p>
      </div>

      {/* Semicircular SVG Gauge */}
      <div className="relative flex flex-col items-center justify-center my-4">
        <svg viewBox="0 0 210 120" className="w-full max-w-[230px] overflow-visible">
          <defs>
            <linearGradient id="fbGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#D9AD55" />
              <stop offset="55%" stopColor="#4F8FF7" />
              <stop offset="100%" stopColor="#159B72" />
            </linearGradient>
          </defs>
          {/* Background track arc */}
          <path
            d="M 21 105 A 84 84 0 0 1 189 105"
            fill="none"
            stroke={isDark ? 'rgba(148, 163, 184, 0.16)' : '#E7ECF2'}
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Animated foreground arc */}
          <motion.path
            d="M 21 105 A 84 84 0 0 1 189 105"
            fill="none"
            stroke="url(#fbGaugeGrad)"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={reduced ? { strokeDashoffset: targetOffset } : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>

        <div className="-mt-10 text-center">
          <div className="text-2xl sm:text-[26px] font-extrabold text-ink-primary tracking-tight tabular-nums">
            {centerValue}
          </div>
          <div className="text-[11px] font-semibold text-ink-secondary mt-0.5">{centerLabel}</div>
        </div>
      </div>

      {/* Bottom Metric Pair */}
      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-hairline">
        <div>
          <div className="text-[11px] font-medium text-ink-secondary">{leftLabel}</div>
          <div className="mt-0.5 text-sm font-bold text-ink-primary tabular-nums">{leftValue}</div>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-medium text-ink-secondary">{rightLabel}</div>
          <div className="mt-0.5 text-sm font-bold text-gold-400 tabular-nums">{rightValue}</div>
        </div>
      </div>
    </div>
  );
}
