import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AnimatedMetricValue } from './MotionPrimitives';
import { useTheme } from '../../context/ThemeContext';

const SPARK_HEIGHTS = [34, 48, 42, 62, 54, 78, 70, 96];

export default function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'navy',
  sparkBars = true,
  progressLabel = 'Live telemetry',
}) {
  const reduced = useReducedMotion();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const accentMap = {
    navy: {
      icon: isDark ? 'bg-[#1A2847] text-[#7EB6FF] border-white/10' : 'bg-navy-50 text-navy-800 border-navy-100',
      barColor: isDark ? '#4F8FF7' : '#203F60',
      pill: isDark ? 'text-[#7EB6FF]' : 'text-navy-700',
      lineColor: '#4F8FF7',
    },
    gold: {
      icon: isDark ? 'bg-[#2B2416] text-[#F3D58B] border-gold-500/25' : 'bg-gold-50 text-gold-700 border-gold-200/70',
      barColor: '#D9AD55',
      pill: 'text-[#D9AD55]',
      lineColor: '#D9AD55',
    },
    emerald: {
      icon: isDark ? 'bg-[#112A27] text-[#34D399] border-emerald-500/25' : 'bg-emerald-50 text-semantic-success border-emerald-200/70',
      barColor: '#159B72',
      pill: 'text-semantic-success',
      lineColor: '#159B72',
    },
    rose: {
      icon: isDark ? 'bg-[#2C1822] text-[#FB7185] border-rose-500/25' : 'bg-rose-50 text-semantic-danger border-rose-200/70',
      barColor: '#DC5656',
      pill: 'text-semantic-danger',
      lineColor: '#DC5656',
    },
    sky: {
      icon: isDark ? 'bg-[#12263C] text-[#38BDF8] border-sky-500/25' : 'bg-sky-50 text-semantic-info border-sky-200/70',
      barColor: '#3288C7',
      pill: 'text-semantic-info',
      lineColor: '#3288C7',
    },
  };

  const t = accentMap[accent] || accentMap.navy;

  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -2, transition: { duration: 0.16 } }}
      className="fb-card-interactive relative overflow-hidden p-4 sm:p-5 group flex flex-col justify-between gap-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary truncate">
            {title}
          </p>
          <p className="mt-1.5 text-2xl sm:text-[26px] font-extrabold text-ink-primary tracking-tight tabular-nums truncate">
            <AnimatedMetricValue value={value} />
          </p>
          {subtitle && (
            <p className={`mt-1 text-xs font-medium truncate ${t.pill}`}>{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${t.icon} transition-transform duration-200 group-hover:scale-105`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      {sparkBars && (
        <div className="flex items-end justify-between gap-3 pt-1">
          {/* Micro Ascending Sparkline Bars (inspired by reference #2) */}
          <div className="flex items-end gap-1 h-6" aria-hidden="true">
            {SPARK_HEIGHTS.map((h, i) => (
              <span
                key={i}
                className="w-1.5 rounded-t-sm transition-all duration-300"
                style={{
                  height: `${h}%`,
                  backgroundColor: t.barColor,
                  opacity: i >= 5 ? 0.95 : 0.28 + i * 0.08,
                }}
              />
            ))}
          </div>

          {/* Right-aligned Health / Telemetry Pill */}
          <div className="flex flex-col items-end gap-1">
            <div className="h-1 w-14 rounded-full bg-slate-500/20 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: '74%', backgroundColor: t.lineColor }}
              />
            </div>
            <span className="text-[10px] font-medium text-ink-secondary">{progressLabel}</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}
