import React from 'react';
import { Users, CalendarClock, CheckCircle2, Building2, FileCheck2, TrendingUp, UserCog } from 'lucide-react';
import KpiCard from '../../components/common/KpiCard';
import RadialGaugeCard from '../../components/common/RadialGaugeCard';
import { FintechPageTransition, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';
import { KpiSkeletonGrid } from '../../components/common/Skeleton';
import { useDashboardLoader } from './SuperAdminDashboard';
import { DateFilterBar, DashboardCharts } from './DashboardCharts';

export default function SalesManagerDashboard() {
  const { data, loading, datePreset, setDatePreset, startDate, setStartDate, endDate, setEndDate } =
    useDashboardLoader();
  const k = data?.kpis || {};
  const convRate = k.totalLeads > 0 ? Math.round(((k.convertedLeads || 0) / k.totalLeads) * 100) : 0;

  return (
    <FintechPageTransition className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink-primary">Sales Manager Team Dashboard</h1>
          <p className="text-xs text-ink-secondary">Team-level lead pipeline, executive conversions, and follow-up tracking.</p>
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

      {loading && !data ? (
        <KpiSkeletonGrid count={8} />
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <StaggerGrid className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StaggerItem><KpiCard title="Team Leads" value={k.totalLeads ?? 0} subtitle={`${k.todaysLeads ?? 0} today`} icon={Users} accent="sky" /></StaggerItem>
              <StaggerItem><KpiCard title="Converted Leads" value={k.convertedLeads ?? 0} subtitle="Verified closures" icon={CheckCircle2} accent="emerald" /></StaggerItem>
              <StaggerItem><KpiCard title="Follow-ups Due" value={k.followUpsDue ?? 0} subtitle="Scheduled callbacks" icon={CalendarClock} accent="rose" /></StaggerItem>
              <StaggerItem><KpiCard title="Active Applications" value={k.activeApplications ?? 0} subtitle={`${k.totalClients ?? 0} clients`} icon={FileCheck2} accent="gold" /></StaggerItem>
            </StaggerGrid>
            <div className="xl:col-span-4">
              <RadialGaugeCard
                title="Team Conversion Ratio"
                subtitle="Assigned team funnel efficiency"
                centerValue={`${convRate}%`}
                centerLabel="Lead-to-Client Rate"
                progressPercent={convRate || 12}
                leftLabel="Team Clients"
                leftValue={k.totalClients ?? 0}
                rightLabel="Team Executives"
                rightValue={k.employeeCount ?? 0}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <KpiCard title="Today's Leads" value={k.todaysLeads ?? 0} icon={TrendingUp} accent="sky" sparkBars={false} />
            <KpiCard title="Team Clients" value={k.totalClients ?? 0} icon={Building2} accent="navy" sparkBars={false} />
            <KpiCard title="Team Executives" value={k.employeeCount ?? 0} icon={UserCog} accent="gold" sparkBars={false} />
          </div>

          <DashboardCharts charts={data?.charts || {}} showCompanyRevenue={false} />
        </>
      )}
    </FintechPageTransition>
  );
}
