import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Menu, LogOut, User as UserIcon, Clock, Settings, Sun, Moon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLE_LABELS, formatINR } from '../../utils/formatters';

function getInitials(name = 'U') {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { unreadCount } = useSocket();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);
  const [istClock, setIstClock] = useState({ time: '', date: '' });
  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const time = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(now);
      const date = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
      })
        .format(now)
        .toUpperCase();
      setIstClock({ time, date });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setShowDropdown(false);
        setProfileMenu(false);
      }
    };
    const onClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenu(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/search', { params: { q } });
        setResults(res.data.data);
        setShowDropdown(true);
      } catch {
        // ignore
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [query]);

  const totalHits = results
    ? (results.leads?.length || 0) +
      (results.clients?.length || 0) +
      (results.applications?.length || 0) +
      (results.invoices?.length || 0) +
      (results.services?.length || 0) +
      (results.employees?.length || 0) +
      (results.payments?.length || 0)
    : 0;

  return (
    <header
      className={`sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b backdrop-blur-md px-4 lg:px-6 transition-colors duration-200 ${
        isDark
          ? 'border-white/10 bg-[#0A101E]/92'
          : 'border-hairline bg-white/95 shadow-2xs'
      }`}
    >
      <div className="flex items-center gap-3 flex-1 max-w-md" ref={searchRef}>
        <button
          type="button"
          onClick={onMenuClick}
          className={`lg:hidden rounded-lg p-2 transition ${
            isDark ? 'text-slate-200 hover:bg-white/10' : 'text-navy-800 hover:bg-canvas'
          }`}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results && setShowDropdown(true)}
            placeholder="Search..."
            className={`w-full rounded-xl border pl-9 pr-14 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-500/25 transition ${
              isDark
                ? 'border-white/10 bg-[#111A2E] text-slate-100 focus:border-gold-500/60'
                : 'border-hairline bg-canvas text-ink-primary focus:bg-white focus:border-navy-700'
            }`}
          />
          <kbd
            className={`hidden sm:inline-flex pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
              isDark ? 'border-white/10 bg-white/5 text-slate-400' : 'border-hairline bg-white text-ink-secondary'
            }`}
          >
            ⌘K
          </kbd>

          <AnimatePresence>
            {showDropdown && results && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 6, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, y: 4 }}
                transition={{ duration: 0.14 }}
                className={`absolute left-0 right-0 mt-1.5 rounded-xl border shadow-2xl max-h-96 overflow-y-auto z-50 p-2 text-sm ${
                  isDark ? 'border-white/15 bg-[#111A2E] text-slate-100' : 'border-hairline bg-white'
                }`}
              >
                {totalHits === 0 ? (
                  <div className="p-3 text-center text-ink-secondary text-xs">No matching authorized records</div>
                ) : (
                  <div className="space-y-2">
                    {results.clients?.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[10px] font-bold uppercase text-ink-secondary">Clients</div>
                        {results.clients.map((c) => (
                          <button key={c._id} type="button" onClick={() => { setShowDropdown(false); navigate(`/clients/${c._id}`); }} className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-navy-50 transition">
                            <span className="font-medium text-navy-800">{c.clientName}</span>
                            <span className="text-xs text-ink-secondary">{c.clientId}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {results.applications?.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[10px] font-bold uppercase text-ink-secondary">Applications</div>
                        {results.applications.map((a) => (
                          <button key={a._id} type="button" onClick={() => { setShowDropdown(false); navigate(`/applications/${a._id}`); }} className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-navy-50 transition">
                            <span className="font-medium text-navy-800">{a.applicationTitle}</span>
                            <span className="text-xs text-ink-secondary">{a.applicationId}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {results.leads?.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[10px] font-bold uppercase text-ink-secondary">Leads</div>
                        {results.leads.map((l) => (
                          <button key={l._id} type="button" onClick={() => { setShowDropdown(false); navigate(`/leads/${l._id}`); }} className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-navy-50 transition">
                            <span className="font-medium text-navy-800">{l.businessName}</span>
                            <span className="text-xs text-ink-secondary">{l.leadId} · {l.status}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {results.invoices?.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[10px] font-bold uppercase text-ink-secondary">Invoices</div>
                        {results.invoices.map((inv) => (
                          <button key={inv._id} type="button" onClick={() => { setShowDropdown(false); navigate('/invoices'); }} className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-navy-50 transition">
                            <span className="font-medium text-navy-800">{inv.invoiceNumber} · {inv.clientName}</span>
                            <span className="text-xs text-ink-secondary">{formatINR(inv.totalAmount)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {results.services?.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[10px] font-bold uppercase text-ink-secondary">Services</div>
                        {results.services.map((s) => (
                          <button key={s._id} type="button" onClick={() => { setShowDropdown(false); navigate('/services'); }} className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-navy-50 transition">
                            <span className="font-medium text-navy-800">{s.name}</span>
                            <span className="text-xs text-ink-secondary">{s.category}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {results.employees?.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[10px] font-bold uppercase text-ink-secondary">Employees</div>
                        {results.employees.map((e) => (
                          <button key={e._id} type="button" onClick={() => { setShowDropdown(false); navigate(`/employees/${e._id}`); }} className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-navy-50 transition">
                            <span className="font-medium text-navy-800">{e.fullName}</span>
                            <span className="text-xs text-ink-secondary">{e.employeeId}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Live IST Clock */}
        <div
          className={`hidden md:flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${
            isDark ? 'border-white/10 bg-[#111A2E] text-slate-200' : 'border-hairline bg-canvas text-navy-800'
          }`}
        >
          <Clock className={`h-3.5 w-3.5 ${isDark ? 'text-gold-400' : 'text-navy-800'}`} />
          <span className="font-semibold tabular-nums">{istClock.time}</span>
          <span className={`border-l pl-2 font-bold ${isDark ? 'border-white/15 text-slate-400' : 'border-slate-300 text-ink-secondary'}`}>
            {istClock.date}
          </span>
        </div>

        {/* Light / Midnight Executive Theme Toggle (inspired by reference #2) */}
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Switch to Light Workspace' : 'Switch to Executive Midnight Workspace'}
          aria-label="Toggle workspace theme"
          className={`relative inline-flex h-8 w-14 items-center rounded-full border p-0.5 transition-colors ${
            isDark ? 'border-gold-500/40 bg-[#17233B]' : 'border-hairline bg-canvas'
          }`}
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full shadow-xs transition-transform duration-200 ${
              isDark
                ? 'translate-x-6 bg-gradient-to-br from-gold-400 to-gold-500 text-navy-950'
                : 'translate-x-0 bg-navy-800 text-gold-300'
            }`}
          >
            {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/notifications')}
          className={`relative rounded-xl p-2 transition ${
            isDark ? 'text-slate-300 hover:bg-white/10 hover:text-white' : 'text-ink-secondary hover:bg-canvas hover:text-navy-800'
          }`}
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-navy-950 shadow-xs">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileMenu((v) => !v)}
            className={`flex items-center gap-2 rounded-full border p-1 pr-2.5 transition ${
              isDark ? 'border-white/10 bg-[#111A2E] hover:border-gold-500/40' : 'border-hairline hover:bg-canvas'
            }`}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-navy-700 to-navy-900 border border-gold-500/40 text-xs font-bold text-gold-400">
              {getInitials(user?.fullName)}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className={`text-xs font-semibold ${isDark ? 'text-slate-100' : 'text-ink-primary'}`}>
                {user?.fullName}
              </div>
              <div className={`text-[10px] font-medium ${isDark ? 'text-gold-400' : 'text-ink-secondary'}`}>
                {ROLE_LABELS[user?.role] || user?.role}
              </div>
            </div>
          </button>

          <AnimatePresence>
            {profileMenu && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                className={`absolute right-0 mt-1.5 w-56 rounded-xl border shadow-2xl py-1.5 z-50 text-sm ${
                  isDark ? 'border-white/15 bg-[#111A2E]' : 'border-hairline bg-white'
                }`}
              >
                <div className="px-3.5 py-2 border-b border-hairline mb-1">
                  <div className="text-xs font-bold text-ink-primary truncate">{user?.fullName}</div>
                  <div className="text-[11px] text-ink-secondary truncate">{user?.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenu(false);
                    navigate(`/employees/${user?._id}`);
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-ink-primary hover:bg-canvas transition"
                >
                  <UserIcon className="h-4 w-4 text-gold-500" /> Employee Profile
                </button>
                {user?.role === 'SUPER_ADMIN' && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenu(false);
                      navigate('/settings');
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-ink-primary hover:bg-canvas transition"
                  >
                    <Settings className="h-4 w-4 text-gold-500" /> Account & CRM Settings
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    setProfileMenu(false);
                    await logout();
                    navigate('/login');
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-semantic-danger hover:bg-rose-500/10 transition"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
