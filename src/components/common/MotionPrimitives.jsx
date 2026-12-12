import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function FintechPageTransition({ children, className = '' }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({ children, className = '' }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : 'hidden'}
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: reduced ? 0 : 0.04,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      variants={
        reduced
          ? undefined
          : {
              hidden: { opacity: 0, y: 8 },
              visible: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
              },
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth GPU-friendly integer count animation for KPI values.
 * Non-numeric or compact formatted strings (e.g., ₹12.40 L, 45.2%) render cleanly right away.
 */
export function AnimatedMetricValue({ value }) {
  const reduced = useReducedMotion();
  const isRawNumber = typeof value === 'number' && Number.isFinite(value);
  const [display, setDisplay] = useState(isRawNumber ? value : 0);

  useEffect(() => {
    if (!isRawNumber) return;
    if (reduced || value === 0) {
      setDisplay(value);
      return;
    }
    let rafId;
    const duration = 480;
    const start = performance.now();
    const from = 0;

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, isRawNumber, reduced]);

  if (!isRawNumber) return <>{value}</>;
  return <>{new Intl.NumberFormat('en-IN').format(display)}</>;
}
