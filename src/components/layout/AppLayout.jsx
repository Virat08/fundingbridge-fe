import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Breadcrumbs from '../common/Breadcrumbs';
import ReminderPopup from '../common/ReminderPopup';
import { useSocket } from '../../context/SocketContext';

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { toast, setToast } = useSocket();
  const reduced = useReducedMotion();

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Topbar onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          <Breadcrumbs />
          <div className="p-4 lg:p-6 pt-3">
            <Outlet />
          </div>
        </main>
      </div>

      <ReminderPopup />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-4 right-4 z-50 max-w-sm rounded-2xl border border-gold-400/70 bg-navy-950 p-4 text-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gold-400">{toast.title}</p>
                <p className="mt-1 text-xs text-navy-100">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="rounded p-0.5 text-xs text-navy-200 hover:bg-white/10 hover:text-white transition"
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
