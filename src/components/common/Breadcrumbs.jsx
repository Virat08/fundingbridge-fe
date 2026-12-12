import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLE_LABELS } from '../../utils/formatters';

const SEGMENT_LABELS = {
  dashboard: 'CRM Dashboard',
  leads: 'Leads',
  'follow-ups': 'Follow-ups',
  clients: 'Clients',
  applications: 'Applications',
  create: 'Create Application',
  'verification-queue': 'Verification Queue',
  documents: 'Documents',
  'payment-requests': 'Payment Requests',
  payments: 'Payments',
  invoices: 'Invoices',
  services: 'Services',
  employees: 'Employees',
  hierarchy: 'Role Hierarchy',
  attendance: 'Attendance',
  commissions: 'Commissions',
  'my-score': 'My Score',
  reports: 'Reports',
  notifications: 'Notifications',
  settings: 'Settings',
  'audit-logs': 'Audit Logs',
};

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const segments = pathname.split('/').filter(Boolean);

  const crumbs = segments.map((seg, idx) => {
    const path = `/${segments.slice(0, idx + 1).join('/')}`;
    const isId = /^[a-f0-9]{24}$/i.test(seg);
    const label = isId ? 'Details' : SEGMENT_LABELS[seg] || seg.replace(/-/g, ' ');
    return { path, label, isLast: idx === segments.length - 1 };
  });

  const activeTitle = crumbs[crumbs.length - 1]?.label || 'CRM Dashboard';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 px-4 lg:px-6 pt-4 pb-1 text-xs ${
        isDark ? 'text-slate-300' : 'text-ink-secondary'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span className={`text-base sm:text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-ink-primary'}`}>
          {activeTitle}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
            isDark
              ? 'border-gold-500/35 bg-gold-500/10 text-gold-300'
              : 'border-hairline bg-white text-navy-800'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />
          {ROLE_LABELS[user?.role] || user?.role}
        </span>
      </div>

      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0 overflow-x-auto whitespace-nowrap">
        <Link to="/dashboard" className="font-medium hover:text-gold-400 transition">
          Home
        </Link>

        {crumbs.map((c) => (
          <React.Fragment key={c.path}>
            <ChevronRight className="h-3.5 w-3.5 opacity-50 shrink-0" />
            {c.isLast ? (
              <span className={`font-semibold capitalize ${isDark ? 'text-gold-300' : 'text-navy-800'}`}>
                {c.label}
              </span>
            ) : (
              <Link to={c.path} className="font-medium hover:text-gold-400 capitalize transition">
                {c.label}
              </Link>
            )}
          </React.Fragment>
        ))}
      </nav>
    </div>
  );
}
