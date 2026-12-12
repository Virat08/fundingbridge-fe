import React from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  FileCheck2,
  CalendarClock,
  CheckCircle2,
  IndianRupee,
  Wallet,
  FileWarning,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import KpiCard from '../../components/common/KpiCard';
import RadialGaugeCard from '../../components/common/RadialGaugeCard';
import StatusBadge from '../../components/common/StatusBadge';
import { FintechPageTransition, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';
import { KpiSkeletonGrid } from '../../components/common/Skeleton';
import { formatINR, formatISTDate } from '../../utils/formatters';
import { useDashboardLoader } from './SuperAdminDashboard';
import { DateFilterBar, DashboardCharts, BrandChartTooltip } from './DashboardCharts';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export default function AdminDashboard() {
  const { hasPermission } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { data, loading, datePreset, setDatePreset, startDate, setStartDate, endDate, setEndDate } =
    useDashboardLoader();
  const k = data?.kpis || {};
  const charts = data?.charts || {};
  const widgets = data?.widgets || {};
  const canSeeCompanyRevenue = hasPermission('finance:company_summary');
  const billedBase = (k.totalPaymentsReceived || 0) + (k.pendingPayments || 0);
  const collectionPct = billedBase > 0 ? Math.round(((k.totalPaymentsReceived || 0) / billedBase) * 100) : 0;

  return (
    <FintechPageTransition className="space-y-5">
      {loading && !data ? (
        <KpiSkeletonGrid count={8} />
      ) : (
        <>
          {/* TOP BENTO ROW */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <StaggerGrid className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StaggerItem>
                <KpiCard
                  title="Team Leads"
                  value={k.totalLeads ?? 0}
                  subtitle={`${k.convertedLeads ?? 0} converted in scope`}
                  icon={Users}
                  accent="sky"
                  progressLabel="Team Pipeline"
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  title="Assigned Executives"
                  value={k.totalSalesExecutives ?? k.employeeCount ?? 0}
                  subtitle={`${k.followUpsDue ?? 0} follow-ups due`}
                  icon={Users}
                  accent="navy"
                  progressLabel="Active Team"
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  title="Active Applications"
                  value={k.activeApplications ?? 0}
                  subtitle={`${k.pendingDocumentsCount ?? 0} pending docs`}
                  icon={FileCheck2}
                  accent="gold"
                  progressLabel="In Review"
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  title="Team Conversions"
                  value={k.convertedLeads ?? 0}
                  subtitle={`${k.totalClients ?? 0} active clients`}
                  icon={CheckCircle2}
                  accent="emerald"
                  progressLabel="Closures"
                />
              </StaggerItem>
            </StaggerGrid>

            <div className="xl:col-span-4">
              <RadialGaugeCard
                title="Team Financial Progress"
                subtitle="Authorized scope collections"
                centerValue={formatINR(k.totalPaymentsReceived, true)}
                centerLabel={`${collectionPct}% collected`}
                progressPercent={collectionPct || 15}
                leftLabel="Pending Documents"
                leftValue={k.pendingDocumentsCount ?? 0}
                rightLabel="Outstanding Balance"
                rightValue={formatINR(k.pendingPayments, true)}
              />
            </div>
          </div>

          {/* MIDDLE BENTO ROW */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-8 fb-card p-5 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-sm font-bold text-ink-primary">Team Lead & Conversion Analytics</h2>
                  <p className="text-xs text-ink-secondary">Scoped team progression across months</p>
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
                      <linearGradient id="adminLeadArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F8FF7" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#4F8FF7" stopOpacity={0.01} />
                      </linearGradient>
                      <linearGradient id="adminConvArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D9AD55" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#D9AD55" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(148,163,184,0.12)' : '#E7ECF2'} vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: isDark ? '#8EA3BF' : '#6B7788' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: isDark ? '#8EA3BF' : '#6B7788' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<BrandChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Area type="monotone" dataKey="leads" name="Team Leads" stroke="#4F8FF7" strokeWidth={2.5} fill="url(#adminLeadArea)" />
                    <Area type="monotone" dataKey="converted" name="Converted" stroke="#D9AD55" strokeWidth={2.5} fill="url(#adminConvArea)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="xl:col-span-4 fb-card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-sm font-bold text-ink-primary">Assigned Sales Team</h2>
                    <p className="text-xs text-ink-secondary">Performance within your Admin scope</p>
                  </div>
                  <Link to="/employees" className="text-xs font-semibold text-gold-400 hover:underline">
                    Manage
                  </Link>
                </div>

                <div className="space-y-3">
                  {(charts.employeePerformance || []).length === 0 ? (
                    <div className="py-10 text-center text-xs text-ink-secondary">No assigned executives yet.</div>
                  ) : (
                    (charts.employeePerformance || []).slice(0, 5).map((emp, idx) => (
                      <div key={emp.name || idx} className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-slate-50/60 px-3.5 py-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-navy-700 to-navy-900 border border-gold-500/35 text-xs font-bold text-gold-300">
                            {String(emp.name || 'E').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-ink-primary truncate">{emp.name}</div>
                            <div className="text-[11px] text-ink-secondary tabular-nums">{emp.leads || 0} leads</div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-semantic-success tabular-nums">
                          {emp.converted || 0} Closed
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <Link to="/verification-queue" className="fb-btn-secondary w-full mt-4 text-xs py-2">
                Review Verification Queue <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard title="Follow-ups Due" value={k.followUpsDue ?? 0} icon={CalendarClock} accent="rose" sparkBars={false} />
            <KpiCard title="Pending Documents" value={k.pendingDocumentsCount ?? 0} icon={FileWarning} accent="gold" sparkBars={false} />
            <KpiCard title="Authorized Payments" value={formatINR(k.totalPaymentsReceived, true)} icon={IndianRupee} accent="emerald" sparkBars={false} />
            <KpiCard title="Outstanding Balance" value={formatINR(k.pendingPayments, true)} icon={Wallet} accent="rose" sparkBars={false} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="fb-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-gold-400" />
                  <h2 className="text-sm font-bold text-ink-primary">
                    Pending Verifications ({k.pendingApprovalsCount ?? 0})
                  </h2>
                </div>
                <Link to="/verification-queue" className="text-xs font-semibold text-gold-400 hover:underline inline-flex items-center gap-1">
                  Open Queue <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-hairline">
                {(widgets.pendingApprovals || []).length === 0 ? (
                  <div className="p-6 text-center text-xs text-ink-secondary">No pending verification items in your scope.</div>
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
                  <Building2 className="h-4 w-4 text-semantic-danger" />
                  <h2 className="text-sm font-bold text-ink-primary">Overdue Invoices (Team Scope)</h2>
                </div>
                <Link to="/invoices" className="text-xs font-semibold text-gold-400 hover:underline inline-flex items-center gap-1">
                  View Invoices <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-hairline">
                {(widgets.overduePayments || []).length === 0 ? (
                  <div className="p-6 text-center text-xs text-ink-secondary">No overdue payments in your scope.</div>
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
          </div>

          <DashboardCharts charts={charts} showCompanyRevenue={canSeeCompanyRevenue} />
        </>
      )}
    </FintechPageTransition>
  );
}
