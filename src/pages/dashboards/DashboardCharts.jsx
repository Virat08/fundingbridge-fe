import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { formatINR } from '../../utils/formatters';
import { useTheme } from '../../context/ThemeContext';

const COLORS = ['#4F8FF7', '#D9AD55', '#159B72', '#3288C7', '#E6A23C', '#818CF8', '#DC5656', '#203F60'];

export function BrandChartTooltip({ active, payload, label, isCurrency = false, unit = '' }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  if (!active || !payload?.length) return null;

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 shadow-2xl text-xs backdrop-blur-md ${
        isDark ? 'border-white/15 bg-[#0D1526]/95 text-slate-100' : 'border-hairline bg-white/95 text-ink-primary'
      }`}
    >
      {label && (
        <div className={`font-bold mb-1.5 pb-1 border-b ${isDark ? 'border-white/10 text-gold-300' : 'border-hairline text-navy-800'}`}>
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className={`flex items-center gap-1.5 ${isDark ? 'text-slate-300' : 'text-ink-secondary'}`}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color || '#D9AD55' }} />
              {entry.name}
            </span>
            <strong className="font-bold tabular-nums">
              {isCurrency ? formatINR(entry.value) : `${entry.value}${unit}`}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DateFilterBar({ datePreset, setDatePreset, startDate, setStartDate, endDate, setEndDate }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const presets = [
    { key: 'all', label: 'All Time' },
    { key: 'today', label: 'Today' },
    { key: 'yesterday', label: 'Yesterday' },
    { key: 'last7', label: '7D' },
    { key: 'last30', label: '30D' },
    { key: 'this_month', label: 'This Month' },
    { key: 'previous_month', label: 'Prev Month' },
    { key: 'custom', label: 'Custom' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        className={`flex flex-wrap gap-1 rounded-xl p-1 border ${
          isDark ? 'bg-[#0D1526] border-white/10' : 'bg-white border-hairline shadow-2xs'
        }`}
      >
        {presets.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setDatePreset(p.key)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              datePreset === p.key
                ? isDark
                  ? 'bg-gradient-to-r from-[#254A75] to-[#1D3B5E] text-gold-300 border border-gold-500/30 shadow-xs'
                  : 'bg-navy-800 text-white shadow-xs'
                : isDark
                  ? 'text-slate-400 hover:bg-white/5 hover:text-white'
                  : 'text-ink-secondary hover:bg-canvas hover:text-navy-800'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      {datePreset === 'custom' && (
        <div className="flex items-center gap-2">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="fb-input py-1 text-xs w-36" />
          <span className="text-xs text-ink-secondary font-medium">to</span>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="fb-input py-1 text-xs w-36" />
        </div>
      )}
    </div>
  );
}

export function ChartCard({ title, subtitle, children }) {
  return (
    <div className="fb-card-interactive p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-bold text-ink-primary">{title}</h3>
          {subtitle && <p className="text-[11px] text-ink-secondary mt-0.5">{subtitle}</p>}
        </div>
        <span className="h-1.5 w-8 rounded-full bg-gradient-to-r from-[#4F8FF7] to-gold-500" />
      </div>
      <div className="h-64 w-full">{children}</div>
    </div>
  );
}

export function DashboardCharts({ charts, showCompanyRevenue = true }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridStroke = isDark ? 'rgba(148, 163, 184, 0.12)' : '#E7ECF2';
  const axisTick = { fontSize: 11, fill: isDark ? '#8EA3BF' : '#6B7788' };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <ChartCard title="1. Monthly Lead Generation" subtitle="Total leads vs converted closures">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={charts.monthlyLeadGeneration || []}>
            <defs>
              <linearGradient id="fbChartNavy" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isDark ? '#4F8FF7' : '#142B45'} stopOpacity={0.95} />
                <stop offset="100%" stopColor={isDark ? '#254A75' : '#203F60'} stopOpacity={0.72} />
              </linearGradient>
              <linearGradient id="fbChartGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D9AD55" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#F3D58B" stopOpacity={0.72} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} />
            <Tooltip content={<BrandChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="leads" name="Total Leads" fill="url(#fbChartNavy)" radius={[5, 5, 0, 0]} />
            <Bar dataKey="converted" name="Converted" fill="url(#fbChartGold)" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="2. Lead Conversion Rate (%)" subtitle="Monthly qualification effectiveness">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={charts.leadConversionRate || []}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis tick={axisTick} unit="%" axisLine={false} tickLine={false} />
            <Tooltip content={<BrandChartTooltip unit="%" />} />
            <Line
              type="monotone"
              dataKey="rate"
              name="Conversion Rate"
              stroke="#D9AD55"
              strokeWidth={3}
              dot={{ r: 4, fill: isDark ? '#0B1120' : '#142B45', stroke: '#D9AD55', strokeWidth: 2 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="3. Employee Performance" subtitle="Assigned leads vs verified conversions">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={charts.employeePerformance || []}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis dataKey="name" tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} />
            <Tooltip content={<BrandChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="leads" name="Assigned Leads" fill="#4F8FF7" radius={[5, 5, 0, 0]} />
            <Bar dataKey="converted" name="Converted" fill="#159B72" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {showCompanyRevenue && (
        <ChartCard title="4. Monthly Revenue (INR)" subtitle="Gross billed and verified inflows">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={charts.monthlyRevenue || []}>
              <defs>
                <linearGradient id="fbRevArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isDark ? '#D9AD55' : '#142B45'} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={isDark ? '#D9AD55' : '#142B45'} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} />
              <Tooltip content={<BrandChartTooltip isCurrency />} />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke={isDark ? '#D9AD55' : '#142B45'}
                fill="url(#fbRevArea)"
                strokeWidth={2.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <ChartCard title="5. Service-wise Revenue" subtitle="Top performing advisory services">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={charts.serviceWiseRevenue || []} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
            <XAxis type="number" tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="service" width={130} tick={{ fontSize: 10, fill: isDark ? '#CBD5E1' : '#172B43' }} axisLine={false} tickLine={false} />
            <Tooltip content={<BrandChartTooltip isCurrency />} />
            <Bar dataKey="revenue" name="Revenue" fill="#D9AD55" radius={[0, 5, 5, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="6. Lead Source Analysis" subtitle="Acquisition channel breakdown">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={charts.leadSourceAnalysis || []}
              dataKey="count"
              nameKey="source"
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={80}
              paddingAngle={2}
              label
            >
              {(charts.leadSourceAnalysis || []).map((_, idx) => (
                <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<BrandChartTooltip />} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="7. Application Status Distribution" subtitle="Active pipeline stages">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={charts.applicationStatusDistribution || []}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis dataKey="status" tick={{ fontSize: 10, fill: isDark ? '#8EA3BF' : '#6B7788' }} axisLine={false} tickLine={false} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} />
            <Tooltip content={<BrandChartTooltip />} />
            <Bar dataKey="count" name="Applications" fill="#4F8FF7" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="8. Payment Collection Trends" subtitle="Verified monthly collections">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={charts.paymentCollectionTrends || []}>
            <defs>
              <linearGradient id="fbCollectArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#159B72" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#159B72" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} />
            <Tooltip content={<BrandChartTooltip isCurrency />} />
            <Area
              type="monotone"
              dataKey="collected"
              name="Collected"
              stroke="#159B72"
              fill="url(#fbCollectArea)"
              strokeWidth={2.5}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
