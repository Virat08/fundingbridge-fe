import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserPlus,
  PhoneCall,
  Sparkles,
  CalendarClock,
  CheckCircle2,
  XCircle,
  Building2,
  FileCheck2,
  Clock,
  TrendingUp,
  UserCog,
  ShieldCheck,
  Percent,
  AlertTriangle,
  Activity,
  GitBranch,
  ArrowUpRight,
  Wallet,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import api from '../../services/api';
import KpiCard from '../../components/common/KpiCard';
import RadialGaugeCard from '../../components/common/RadialGaugeCard';
import StatusBadge from '../../components/common/StatusBadge';
import { FintechPageTransition, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';
import { KpiSkeletonGrid } from '../../components/common/Skeleton';
import { formatINR, formatISTDate } from '../../utils/formatters';
import { DateFilterBar, DashboardCharts, BrandChartTooltip } from './DashboardCharts';
import { useTheme } from '../../context/ThemeContext';

export function useDashboardLoader() {
  const [datePreset, setDatePreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard', { params: { datePreset, startDate, endDate } });
      setData(res.data.data);
    } finally {
      setLoading(false);
    }
  }, [datePreset, startDate, endDate]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, datePreset, setDatePreset, startDate, setStartDate, endDate, setEndDate };
}

export default function SuperAdminDashboard() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { data, loading, datePreset, setDatePreset, startDate, setStartDate, endDate, setEndDate } =
    useDashboardLoader();

  const k = data?.kpis || {};
  const charts = data?.charts || {};
  const widgets = data?.widgets || {};
  const conversionRate =
    k.totalLeads > 0 ? `${Math.round(((k.convertedLeads || 0) / k.totalLeads) * 1000) / 10}%` : '0%';
  const collectedRatio =
    (k.totalRevenue || 0) > 0
      ? Math.round(((k.totalPaymentsReceived || 0) / k.totalRevenue) * 100)
      : 0;

  return (
    <FintechPageTransition className="space-y-5">
      {loading && !data ? (
        <KpiSkeletonGrid count={8} />
      ) : (
        <>
          {/* TOP BENTO ROW (8 Cols 2x2 KPIs + 4 Cols Revenue Gauge — inspired by reference #2) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <StaggerGrid className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StaggerItem>
                <KpiCard
                  title="Total Leads"
                  value={k.totalLeads ?? 0}
                  subtitle={`${k.todaysLeads ?? 0} today · ${k.newLeads ?? 0} new`}
                  icon={UserPlus}
                  accent="sky"
                  progressLabel="Lead Intake"
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  title="Active Applications"
                  value={k.activeApplications ?? 0}
                  subtitle={`${k.completedApplications ?? 0} completed · ${k.pendingApplications ?? 0} pending`}
                  icon={FileCheck2}
                  accent="navy"
                  progressLabel="App Pipeline"
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  title="Total Clients"
                  value={k.totalClients ?? 0}
                  subtitle={`${k.employeeCount ?? 0} active staff (${k.totalAdmins ?? 0} Admins)`}
                  icon={Building2}
                  accent="gold"
                  progressLabel="Onboarded"
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  title="Conversion Rate"
                  value={conversionRate}
                  subtitle={`${k.convertedLeads ?? 0} converted · ${k.lostLeads ?? 0} lost`}
                  icon={Percent}
                  accent="emerald"
                  progressLabel="Win Efficiency"
                />
              </StaggerItem>
            </StaggerGrid>

            <div className="xl:col-span-4">
              <RadialGaugeCard
                title="Revenue & Collections"
                subtitle="Company-wide realized vs billed"
                centerValue={formatINR(k.totalRevenue, true)}
                centerLabel={`${collectedRatio}% collected`}
                progressPercent={collectedRatio || 12}
                leftLabel="Received Payments"
                leftValue={formatINR(k.totalPaymentsReceived, true)}
                rightLabel="Pending Payments"
                rightValue={formatINR(k.pendingPayments, true)}
              />
            </div>
          </div>

          {/* MIDDLE BENTO ROW (8 Cols Spline Analytics + 4 Cols Top Performers Leaderboard) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-8 fb-card p-5 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-sm font-bold text-ink-primary">Lead & Revenue Pipeline Analytics</h2>
                  <p className="text-xs text-ink-secondary">Monthly lead volume and verified conversions from MongoDB</p>
                </div>
                <DateFilterBar
                  datePreset={datePreset}
                  setDatePreset={setDatePreset}
                  startDate={startDate}
                  setStartDate={setStartDate}
                  endDate={endDate}
                  setEndDate={setEndDate}
                />
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.monthlyLeadGeneration || []}>
                    <defs>
                      <linearGradient id="saLeadSpline" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F8FF7" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#4F8FF7" stopOpacity={0.01} />
                      </linearGradient>
                      <linearGradient id="saConvSpline" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#159B72" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#159B72" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(148,163,184,0.12)' : '#E7ECF2'} vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: isDark ? '#8EA3BF' : '#6B7788' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: isDark ? '#8EA3BF' : '#6B7788' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<BrandChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Area type="monotone" dataKey="leads" name="Total Leads" stroke="#4F8FF7" strokeWidth={2.5} fill="url(#saLeadSpline)" />
                    <Area type="monotone" dataKey="converted" name="Converted" stroke="#159B72" strokeWidth={2.5} fill="url(#saConvSpline)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Right 4 Cols: Top Sales Representatives Leaderboard */}
            <div className="xl:col-span-4 fb-card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-sm font-bold text-ink-primary">Top Team Representatives</h2>
                    <p className="text-xs text-ink-secondary">Performance by leads & conversions</p>
                  </div>
                  <Link to="/hierarchy" className="text-xs font-semibold text-gold-400 hover:underline inline-flex items-center gap-1">
                    Hierarchy <GitBranch className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="space-y-3">
                  {(charts.employeePerformance || []).length === 0 ? (
                    <div className="py-10 text-center text-xs text-ink-secondary">No employee activity metrics yet.</div>
                  ) : (
                    (charts.employeePerformance || []).slice(0, 5).map((emp, idx) => {
                      const initials = String(emp.name || 'E')
                        .split(/\s+/)
                        .map((w) => w[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase();
                      return (
                        <div
                          key={emp.name || idx}
                          className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-slate-50/60 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-navy-700 to-navy-900 border border-gold-500/35 text-xs font-bold text-gold-300">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-ink-primary truncate">{emp.name}</div>
                              <div className="text-[11px] text-ink-secondary tabular-nums">{emp.leads || 0} leads assigned</div>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-semantic-success tabular-nums">
                            {emp.converted || 0} Converted
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <Link to="/employees" className="fb-btn-secondary w-full mt-4 text-xs py-2">
                View All {k.employeeCount ?? 0} Employees <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Organization & Pipeline Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <KpiCard title="Admins" value={k.totalAdmins ?? 0} icon={ShieldCheck} accent="navy" sparkBars={false} />
            <KpiCard title="Sales Execs" value={k.totalSalesExecutives ?? 0} icon={Users} accent="sky" sparkBars={false} />
            <KpiCard title="Contacted Leads" value={k.contactedLeads ?? 0} icon={PhoneCall} accent="navy" sparkBars={false} />
            <KpiCard title="Interested" value={k.interestedLeads ?? 0} icon={TrendingUp} accent="gold" sparkBars={false} />
            <KpiCard title="Follow-ups Due" value={k.followUpsDue ?? 0} icon={CalendarClock} accent="rose" sparkBars={false} />
            <KpiCard title="Today's Leads" value={k.todaysLeads ?? 0} icon={Sparkles} accent="gold" sparkBars={false} />
          </div>

          {/* Operational Action Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="fb-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-gold-400" />
                  <h2 className="text-sm font-bold text-ink-primary">
                    Pending Approvals ({k.pendingApprovalsCount ?? 0})
                  </h2>
                </div>
                <Link to="/verification-queue" className="text-xs font-semibold text-gold-400 hover:underline inline-flex items-center gap-1">
                  Review <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-hairline">
                {(widgets.pendingApprovals || []).length === 0 ? (
                  <div className="p-6 text-center text-xs text-ink-secondary">All payment proofs verified.</div>
                ) : (
                  (widgets.pendingApprovals || []).map((item) => {
                    const appRef = item.application?._id || (typeof item.application === 'string' ? item.application : '');
                    const toPath = appRef ? `/applications/${appRef}` : '/verification-queue';
                    return (
                      <Link key={item._id} to={toPath} className="block px-5 py-3 hover:bg-slate-50 transition">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-ink-primary truncate">
                            {item.clientName || item.application?.clientName || item.applicationNumber || item.application?.applicationId || 'Application'}
                          </span>
                          <StatusBadge value={item.status} />
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-ink-secondary">
                          <span>{item.employee?.fullName || 'Executive'}</span>
                          <span className="font-semibold text-gold-400 tabular-nums">{formatINR(item.amount)}</span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>

            <div className="fb-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-semantic-danger" />
                  <h2 className="text-sm font-bold text-ink-primary">Overdue Payments</h2>
                </div>
                <Link to="/invoices" className="text-xs font-semibold text-gold-400 hover:underline inline-flex items-center gap-1">
                  Invoices <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-hairline">
                {(widgets.overduePayments || []).length === 0 ? (
                  <div className="p-6 text-center text-xs text-ink-secondary">No overdue invoices recorded.</div>
                ) : (
                  (widgets.overduePayments || []).map((inv) => (
                    <Link key={inv._id} to="/invoices" className="block px-5 py-3 hover:bg-slate-50 transition">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-ink-primary truncate">
                          {inv.client?.companyName || inv.invoiceNumber}
                        </span>
                        <span className="font-semibold text-semantic-danger tabular-nums">{formatINR(inv.outstandingAmount)}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-ink-secondary">
                        <span>{inv.invoiceNumber}</span>
                        <span>Due {formatISTDate(inv.dueDate)}</span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>

            <div className="fb-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-semantic-info" />
                  <h2 className="text-sm font-bold text-ink-primary">Recent System Activities</h2>
                </div>
                <Link to="/audit-logs" className="text-xs font-semibold text-gold-400 hover:underline inline-flex items-center gap-1">
                  Audit Logs <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-hairline">
                {(widgets.recentActivities || []).length === 0 ? (
                  <div className="p-6 text-center text-xs text-ink-secondary">No recent audit activity yet.</div>
                ) : (
                  (widgets.recentActivities || []).map((act) => (
                    <div key={act._id} className="px-5 py-3 text-xs">
                      <div className="font-medium text-ink-primary truncate">{act.summary || act.action}</div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-ink-secondary">
                        <span>{act.actor?.fullName || 'System'} · {act.module}</span>
                        <span>{formatISTDate(act.createdAt, true)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <DashboardCharts charts={charts} showCompanyRevenue />
        </>
      )}
    </FintechPageTransition>
  );
}
