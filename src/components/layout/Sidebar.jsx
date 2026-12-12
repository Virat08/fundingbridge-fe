import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileCheck2,
  ClipboardCheck,
  FolderOpen,
  Building2,
  Briefcase,
  IndianRupee,
  FileText,
  Trophy,
  Users,
  CalendarClock,
  Wallet,
  UserCog,
  Network,
  Clock,
  Award,
  BarChart3,
  Bell,
  Settings,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import BrandLogo from '../common/BrandLogo';

const SALES_EXEC_GROUPS = [
  {
    title: 'OVERVIEW',
    items: [{ to: '/dashboard', label: 'Overview', icon: LayoutDashboard }],
  },
  {
    title: 'APPLICATIONS & SUPPORT',
    items: [
      { to: '/applications', label: 'My Applications', icon: FileCheck2 },
      { to: '/verification-queue', label: 'Verification Queue', icon: ClipboardCheck },
      { to: '/documents', label: 'Documents', icon: FolderOpen },
    ],
  },
  {
    title: 'CLIENTS & SERVICES',
    items: [
      { to: '/leads', label: 'My Leads', icon: Users, perm: 'leads:read' },
      { to: '/follow-ups', label: 'Follow-ups', icon: CalendarClock, perm: 'followups:read' },
      { to: '/clients', label: 'Clients', icon: Building2 },
      { to: '/services', label: 'Services', icon: Briefcase },
    ],
  },
  {
    title: 'FINANCE',
    items: [
      { to: '/payment-requests', label: 'Payment Requests', icon: IndianRupee },
      { to: '/invoices', label: 'Invoices', icon: FileText },
    ],
  },
  {
    title: 'PERFORMANCE',
    items: [{ to: '/my-score', label: 'My Score', icon: Trophy }],
  },
];

const MANAGEMENT_GROUPS = [
  {
    title: 'OVERVIEW',
    items: [{ to: '/dashboard', label: 'Overview', icon: LayoutDashboard }],
  },
  {
    title: 'CRM PIPELINE',
    items: [
      { to: '/leads', label: 'Leads', icon: Users, perm: 'leads:read' },
      { to: '/follow-ups', label: 'Follow-ups', icon: CalendarClock, perm: 'followups:read' },
      { to: '/clients', label: 'Clients', icon: Building2, perm: 'clients:read' },
      { to: '/services', label: 'Services', icon: Briefcase, perm: 'services:read' },
    ],
  },
  {
    title: 'APPLICATIONS & SUPPORT',
    items: [
      { to: '/applications', label: 'Applications', icon: FileCheck2, perm: 'applications:read' },
      { to: '/verification-queue', label: 'Verification Queue', icon: ClipboardCheck, perm: 'verification:submit' },
      { to: '/documents', label: 'Documents', icon: FolderOpen, perm: 'documents:read' },
    ],
  },
  {
    title: 'FINANCE',
    items: [
      { to: '/payment-requests', label: 'Payment Requests', icon: IndianRupee, perm: 'payment_requests:read' },
      { to: '/payments', label: 'Payments', icon: Wallet, perm: 'payments:read' },
      { to: '/invoices', label: 'Invoices', icon: FileText, perm: 'invoices:read' },
      { to: '/commissions', label: 'Commissions', icon: Award, perm: 'commissions:read' },
    ],
  },
  {
    title: 'HIERARCHY & GOVERNANCE',
    items: [
      { to: '/hierarchy', label: 'Role Hierarchy', icon: Network, roles: ['SUPER_ADMIN', 'ADMIN'] },
      { to: '/employees', label: 'Employees', icon: UserCog, roles: ['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER'] },
      { to: '/attendance', label: 'Attendance', icon: Clock, perm: 'attendance:self' },
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings, roles: ['SUPER_ADMIN'] },
      { to: '/audit-logs', label: 'Audit Logs', icon: ShieldAlert, roles: ['SUPER_ADMIN'] },
    ],
  },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, hasPermission } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [collapsed, setCollapsed] = useState(false);
  const reduced = useReducedMotion();

  const isSalesExec = user?.role === 'SALES_EXECUTIVE';
  const rawGroups = isSalesExec ? SALES_EXEC_GROUPS : MANAGEMENT_GROUPS;

  const groups = rawGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => {
        if (item.roles && !item.roles.includes(user?.role)) return false;
        if (item.perm && !hasPermission(item.perm)) return false;
        return true;
      }),
    }))
    .filter((g) => g.items.length > 0);

  const renderNav = (isMobile = false) => (
    <div
      className={`relative flex h-full flex-col overflow-hidden border-r transition-colors duration-200 ${
        isDark
          ? 'bg-[#0A101E] border-white/10 text-slate-200'
          : 'bg-white border-hairline text-ink-primary'
      }`}
    >
      {/* Subtle organic wave aura inside sidebar (inspired by reference #2) */}
      {isDark && (
        <svg
          viewBox="0 0 260 600"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M-30 180 C 120 260, 40 420, 210 560"
            stroke="url(#sbWaveGrad)"
            strokeWidth="44"
            strokeLinecap="round"
            opacity="0.16"
          />
          <defs>
            <linearGradient id="sbWaveGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3288C7" />
              <stop offset="100%" stopColor="#D9AD55" />
            </linearGradient>
          </defs>
        </svg>
      )}

      <div
        className={`relative z-10 flex h-16 items-center border-b px-3.5 ${
          isDark ? 'border-white/10' : 'border-hairline'
        } ${collapsed && !isMobile ? 'justify-center' : 'justify-between'}`}
      >
        <BrandLogo variant={collapsed && !isMobile ? 'icon' : 'sidebar'} darkBg={isDark} />
        {isMobile && (
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-1 transition ${
              isDark ? 'text-slate-400 hover:bg-white/10 hover:text-white' : 'text-ink-secondary hover:bg-canvas'
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {!isMobile && (
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3.5 top-20 z-30 flex h-7 w-7 items-center justify-center rounded-full border border-gold-500/40 bg-navy-800 text-gold-400 shadow-lg hover:bg-navy-700 hover:scale-105 transition"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      )}

      <nav className="relative z-10 flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((grp) => (
          <div key={grp.title}>
            {(!collapsed || isMobile) && (
              <div
                className={`px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider ${
                  isDark ? 'text-slate-400/75' : 'text-ink-secondary/80'
                }`}
              >
                {grp.title}
              </div>
            )}
            <div className="space-y-0.5">
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => onClose && onClose()}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 ${
                        collapsed && !isMobile ? 'justify-center px-2' : ''
                      } ${
                        isActive
                          ? isDark
                            ? 'bg-gradient-to-r from-[#1D2B48] to-[#141F36] text-white font-semibold border border-gold-500/35 shadow-[0_6px_18px_rgba(0,0,0,0.35)]'
                            : 'bg-navy-800 text-white font-semibold shadow-xs border-l-[3px] border-gold-500'
                          : isDark
                            ? 'text-slate-400 hover:bg-white/[0.045] hover:text-slate-100'
                            : 'text-ink-secondary hover:bg-navy-50 hover:text-navy-800'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                            isActive
                              ? 'text-gold-400'
                              : isDark
                                ? 'text-slate-400 group-hover:text-gold-300 group-hover:translate-x-0.5'
                                : 'text-ink-secondary group-hover:text-navy-800 group-hover:translate-x-0.5'
                          }`}
                        />
                        {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div
        className={`relative z-10 border-t p-3 text-xs ${
          isDark ? 'border-white/10 bg-[#080D19]' : 'border-hairline bg-canvas'
        }`}
      >
        {collapsed && !isMobile ? (
          <div
            title={user?.fullName}
            className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-navy-700 to-navy-900 border border-gold-500/40 font-bold text-gold-400 shadow-xs"
          >
            {(user?.fullName || 'U').charAt(0)}
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-navy-700 to-navy-900 border border-gold-500/40 font-bold text-gold-400 text-xs">
              {(user?.fullName || 'U').charAt(0)}
            </div>
            <div className="min-w-0">
              <div className={`truncate font-bold ${isDark ? 'text-slate-100' : 'text-ink-primary'}`}>
                {user?.fullName}
              </div>
              <div className="truncate text-[11px] font-semibold text-gold-400">
                {user?.employeeId} · {user?.role?.replace('_', ' ')}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ease-out ${collapsed ? 'w-[74px]' : 'w-64'}`}>
        {renderNav(false)}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? undefined : { opacity: 0 }}
              className="fixed inset-0 bg-navy-950/70 backdrop-blur-xs"
              onClick={onClose}
            />
            <motion.aside
              initial={reduced ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={reduced ? undefined : { x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl"
            >
              {renderNav(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
