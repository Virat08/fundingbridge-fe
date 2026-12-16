import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trophy,
  IndianRupee,
  Receipt,
  Layers,
  Share2,
  Plus,
  Calendar,
  AlertTriangle,
  FileCheck2,
  CheckCircle2,
  CreditCard,
  Users,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { formatINR } from '../../utils/formatters';
import Modal from '../../components/common/Modal';
import SearchableServiceSelect from '../../components/common/SearchableServiceSelect';
import MultiSchemeSelect from '../../components/common/MultiSchemeSelect';
import KpiCard from '../../components/common/KpiCard';
import RadialGaugeCard from '../../components/common/RadialGaugeCard';
import AnimatedBrandBackdrop from '../../components/common/AnimatedBrandBackdrop';
import { FintechPageTransition, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';
import { KpiSkeletonGrid } from '../../components/common/Skeleton';
import { BrandChartTooltip } from './DashboardCharts';

function getISTGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).format(new Date())
  );
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function SalesExecutiveDashboard() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const [datePreset, setDatePreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [newAppOpen, setNewAppOpen] = useState(false);
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [appForm, setAppForm] = useState({
    clientId: '',
    serviceId: '',
    applicationTitle: '',
    schemeName: '',
    schemes: [],
    paymentTerm: 'Term 1',
    agreedAmount: '',
    fundingRequired: '',
  });
  const [formErr, setFormErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/sales-exec/overview', {
        params: { datePreset, startDate, endDate },
      });
      setData(res.data.data);
    } finally {
      setLoading(false);
    }
  }, [datePreset, startDate, endDate]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api.get('/clients', { params: { limit: 100 } }).then((r) => setClients(r.data.data.items || [])).catch(() => {});
    api.get('/services').then((r) => setServices(r.data.data || [])).catch(() => {});
  }, []);

  const handleCreateApp = async (e) => {
    e.preventDefault();
    setFormErr('');
    try {
      const res = await api.post('/applications', {
        ...appForm,
        ...(appForm.agreedAmount ? { agreedAmount: Number(appForm.agreedAmount) } : {}),
        ...(appForm.fundingRequired ? { fundingRequired: Number(appForm.fundingRequired) } : {}),
      });
      setNewAppOpen(false);
      navigate(`/applications/${res.data.data._id}`);
    } catch (err) {
      setFormErr(err.response?.data?.message || 'Unable to create application');
    }
  };

  const k = data?.kpis || {};
  const ww = data?.workWatch || {};
  const ls = data?.leadStats || {};
  const trend = data?.scoreTrend || [];
  const totalDebits = (k.gstAmount || 0) + (k.serviceDeduction || 0) + (k.sharedGiven || 0);
  const scoreRatio = (k.receivedCredits || 0) > 0
    ? Math.max(10, Math.min(100, Math.round(((k.netScore || 0) / k.receivedCredits) * 100)))
    : 0;

  const workWatchRows = [
    { label: 'Active Applications', value: ww.activeApplications ?? 0, icon: AlertTriangle, accent: 'text-amber-400 bg-amber-500/15', to: '/applications' },
    { label: 'Pending Verification', value: ww.pendingVerification ?? 0, icon: FileCheck2, accent: 'text-sky-400 bg-sky-500/15', to: '/verification-queue' },
    { label: 'Completed Applications', value: ww.completedApplications ?? 0, icon: CheckCircle2, accent: 'text-semantic-success bg-emerald-500/15', to: '/applications' },
    { label: 'Transactions Counted', value: ww.transactionsCounted ?? 0, icon: CreditCard, accent: 'text-[#7EB6FF] bg-[#4F8FF7]/15', to: '/my-score' },
    { label: 'Close-By Shares', value: ww.closeByShares ?? 0, icon: Users, accent: 'text-gold-400 bg-gold-500/15', to: '/my-score' },
  ];

  return (
    <FintechPageTransition className="space-y-5">
      {/* Greeting & Quick Controls Banner */}
      <div className="fb-card relative overflow-hidden p-5 sm:p-6 bg-gradient-to-r from-navy-950 via-navy-800 to-navy-900 text-white border border-gold-500/25 shadow-lg">
        <AnimatedBrandBackdrop variant="hero" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-gold-400">
              FundingBridge Sales Executive Workspace
            </div>
            <h1 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-white">
              Hi {user?.fullName}, {getISTGreeting()}
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-navy-200">
              Your personal net score, received credits, GST & service deductions, and active work watch.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5 text-gold-400" />
              <select
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value)}
                className="bg-transparent font-semibold text-white focus:outline-none [&>option]:text-navy-900"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="last7">Last 7 Days</option>
                <option value="last30">Last 30 Days</option>
                <option value="this_month">This Month</option>
                <option value="previous_month">Previous Month</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>
            {datePreset === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-lg bg-white/95 px-2 py-1 text-xs text-navy-900" />
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="rounded-lg bg-white/95 px-2 py-1 text-xs text-navy-900" />
              </div>
            )}
            <button type="button" onClick={() => navigate('/applications/create')} className="fb-btn-gold text-xs py-2">
              <Plus className="h-4 w-4" /> New Application
            </button>
            <button
              type="button"
              onClick={() => navigate('/my-score')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25 transition"
            >
              My Scorecard <ArrowUpRight className="h-3.5 w-3.5 text-gold-300" />
            </button>
          </div>
        </div>
      </div>

      {/* 5 Signature Sparkline KPI Cards */}
      {loading && !data ? (
        <KpiSkeletonGrid count={5} />
      ) : (
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          <StaggerItem>
            <KpiCard
              title="Net Score"
              value={formatINR(k.netScore || 0)}
              subtitle={`${k.applicationsCounted || 0} applications counted`}
              icon={Trophy}
              accent="emerald"
              progressLabel="Verified Net"
            />
          </StaggerItem>
          <StaggerItem>
            <KpiCard
              title="Received Credits"
              value={formatINR(k.receivedCredits || 0)}
              subtitle="Verified payment terms"
              icon={IndianRupee}
              accent="sky"
              progressLabel="Inflow"
            />
          </StaggerItem>
          <StaggerItem>
            <KpiCard
              title="GST Amount"
              value={formatINR(k.gstAmount || 0)}
              subtitle="Inclusive GST deducted"
              icon={Receipt}
              accent="navy"
              progressLabel="Tax Deducted"
            />
          </StaggerItem>
          <StaggerItem>
            <KpiCard
              title="Service Deduction"
              value={formatINR(k.serviceDeduction || 0)}
              subtitle="Configured service rules"
              icon={Layers}
              accent="rose"
              progressLabel="Service Cost"
            />
          </StaggerItem>
          <StaggerItem>
            <KpiCard
              title="Shared Given"
              value={formatINR(k.sharedGiven || 0)}
              subtitle="Close-by credit shares"
              icon={Share2}
              accent="gold"
              progressLabel="Split Rules"
            />
          </StaggerItem>
        </StaggerGrid>
      )}

      {/* BENTO ANALYTICS ROW: My Score Trend (6 cols) + Net Score Radial Gauge (3 cols) + Work Watch (3 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-6 fb-card p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-ink-primary">My Score Trend</h2>
              <p className="text-xs text-ink-secondary">Credits, debits, and net score (last 6 months)</p>
            </div>
            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-semantic-success tabular-nums">
              {formatINR(k.netScore || 0)} net
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trend}>
                <defs>
                  <linearGradient id="fbCreditGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4F8FF7" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#254A75" stopOpacity={0.7} />
                  </linearGradient>
                  <linearGradient id="fbDebitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#DC5656" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#F87171" stopOpacity={0.65} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(148,163,184,0.12)' : '#E7ECF2'} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: isDark ? '#8EA3BF' : '#6B7788' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: isDark ? '#8EA3BF' : '#6B7788' }} axisLine={false} tickLine={false} />
                <Tooltip content={<BrandChartTooltip isCurrency />} />
                <Bar dataKey="credits" name="Received Credits" fill="url(#fbCreditGrad)" radius={[6, 6, 0, 0]} barSize={22} />
                <Bar dataKey="debits" name="Total Debits" fill="url(#fbDebitGrad)" radius={[6, 6, 0, 0]} barSize={16} />
                <Line
                  type="monotone"
                  dataKey="netScore"
                  name="Net Score"
                  stroke="#D9AD55"
                  strokeWidth={3}
                  dot={{ r: 4, fill: isDark ? '#0B1120' : '#142B45', stroke: '#D9AD55', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-3">
          <RadialGaugeCard
            title="Scorecard Efficiency"
            subtitle="Net realization ratio"
            centerValue={formatINR(k.netScore || 0)}
            centerLabel={`${scoreRatio}% net retention`}
            progressPercent={scoreRatio || 10}
            leftLabel="Total Credits"
            leftValue={formatINR(k.receivedCredits || 0)}
            rightLabel="Total Debits"
            rightValue={formatINR(totalDebits)}
          />
        </div>

        {/* Work Watch */}
        <div className="xl:col-span-3 fb-card p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-ink-primary">Work Watch</h2>
            <p className="text-xs text-ink-secondary mb-3.5">Your active personal workload</p>
            <div className="space-y-2">
              {workWatchRows.map((row) => {
                const Icon = row.icon;
                return (
                  <button
                    key={row.label}
                    type="button"
                    onClick={() => navigate(row.to)}
                    className="w-full flex items-center justify-between rounded-xl border border-hairline bg-slate-50/60 px-3 py-2.5 hover:border-gold-400/50 transition text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${row.accent}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-semibold text-ink-primary truncate">{row.label}</span>
                    </div>
                    <span className="text-sm font-extrabold text-ink-primary tabular-nums">{row.value}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Employee Lead & Follow-up Pipeline Metrics (Real DB Counts) */}
      <div className="fb-card p-5 space-y-4">
        {(ls.overdueFollowUps ?? 0) > 0 && (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DC5656] animate-pulse shrink-0" />
              <span className="font-bold text-[#DC5656]">
                {ls.overdueFollowUps} Overdue Callback{ls.overdueFollowUps > 1 ? 's' : ''} Pending Action
              </span>
              <span className="text-ink-secondary">Overdue follow-ups remain tracked until completed or rescheduled.</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/follow-ups?bucket=overdue')}
              className="text-xs font-bold text-[#DC5656] hover:underline"
            >
              Review Overdue Queue →
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-ink-primary">My Assigned Leads & Follow-ups</h2>
            <p className="text-xs text-ink-secondary">Live call dispositions, document collections, and scheduled callbacks</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => navigate('/leads')} className="fb-btn-secondary text-xs py-1.5 px-3">
              Open My Leads <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => navigate('/follow-ups')} className="fb-btn-gold text-xs py-1.5 px-3">
              Follow-ups ({(ls.todaysFollowUps ?? 0) + (ls.overdueFollowUps ?? 0)})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: 'Total Assigned Leads', value: ls.totalAssignedLeads ?? 0, tone: 'text-ink-primary', to: '/leads' },
            { label: 'New / Pending Leads', value: ls.newLeads ?? 0, tone: 'text-semantic-info', to: '/leads' },
            { label: 'Contacted Leads', value: ls.contactedLeads ?? 0, tone: 'text-gold-400', to: '/leads' },
            { label: 'Docs Recieved', value: ls.docsReceived ?? 0, tone: 'text-semantic-success', to: '/leads' },
            { label: 'Callbacks Pending', value: ls.callbacksPending ?? 0, tone: 'text-semantic-warning', to: '/leads' },
            { label: 'Not Answered', value: ls.notAnswered ?? 0, tone: 'text-ink-secondary', to: '/leads' },
            { label: 'Interested Leads', value: ls.interestedLeads ?? 0, tone: 'text-semantic-success', to: '/leads' },
            { label: 'Not Interested', value: ls.notInterestedLeads ?? 0, tone: 'text-semantic-danger', to: '/leads' },
            { label: "Today's Follow-ups", value: ls.todaysFollowUps ?? 0, tone: 'text-semantic-info', to: '/follow-ups' },
            { label: 'Overdue Follow-ups', value: ls.overdueFollowUps ?? 0, tone: 'text-semantic-danger', to: '/follow-ups' },
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => navigate(stat.to)}
              className="rounded-xl border border-hairline bg-slate-50/60 p-3 text-left hover:border-gold-500/40 transition"
            >
              <div className="text-[11px] font-semibold text-ink-secondary truncate">{stat.label}</div>
              <div className={`mt-1 text-xl font-extrabold tabular-nums ${stat.tone}`}>{stat.value}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Create Application Modal */}
      <Modal open={newAppOpen} onClose={() => setNewAppOpen(false)} title="Create New Application">
        <form onSubmit={handleCreateApp} className="space-y-3">
          {formErr && <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-2.5 text-xs text-semantic-danger">{formErr}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Client *</label>
              <select
                required
                value={appForm.clientId}
                onChange={(e) => setAppForm({ ...appForm, clientId: e.target.value })}
                className="fb-input"
              >
                <option value="">Select your assigned client</option>
                {clients.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.clientName} ({c.clientId})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="fb-label">Service *</label>
              <SearchableServiceSelect
                services={services}
                value={appForm.serviceId}
                onChange={(sid) => setAppForm({ ...appForm, serviceId: sid })}
                placeholder="Search active service..."
              />
            </div>
            <div className="sm:col-span-2">
              <label className="fb-label">Schemes (Multiple Select)</label>
              <MultiSchemeSelect
                services={services}
                value={appForm.schemes}
                onChange={(arr) => setAppForm({ ...appForm, schemes: arr, schemeName: arr.join(', ') })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="fb-label">Application Title *</label>
              <input
                required
                value={appForm.applicationTitle}
                onChange={(e) => setAppForm({ ...appForm, applicationTitle: e.target.value })}
                className="fb-input"
                placeholder="e.g. CGTMSE Term Loan Advisory"
              />
            </div>
            <div>
              <label className="fb-label">Payment Term</label>
              <select value={appForm.paymentTerm} onChange={(e) => setAppForm({ ...appForm, paymentTerm: e.target.value })} className="fb-input">
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Full Payment">Full Payment</option>
              </select>
            </div>
            <div>
              <label className="fb-label">Agreed Fee (Incl. GST)</label>
              <input type="number" value={appForm.agreedAmount} onChange={(e) => setAppForm({ ...appForm, agreedAmount: e.target.value })} className="fb-input" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewAppOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Create Application</button>
          </div>
        </form>
      </Modal>
    </FintechPageTransition>
  );
}
