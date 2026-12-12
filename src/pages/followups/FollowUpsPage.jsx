import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar as CalendarIcon,
  BarChart3,
  ListTodo,
  Download,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  MessageSquarePlus,
  Users,
  Activity,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { FintechPageTransition } from '../../components/common/MotionPrimitives';
import { formatISTDate, SPREADSHEET_LEAD_STATUSES, LEAD_ACTIVITY_TYPES } from '../../utils/formatters';

const DATE_PRESETS = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'last7', label: 'Last 7 Days' },
  { key: 'last30', label: 'Last 30 Days' },
  { key: 'this_month', label: 'This Month' },
  { key: 'custom', label: 'Custom Range' },
];

const ALERT_TABS = [
  { key: 'overdueCallbacks', label: 'Overdue Callbacks', tone: 'text-[#DC5656]' },
  { key: 'newlyAssignedNoContact', label: 'New Assigned (No Contact)', tone: 'text-[#E6A23C]' },
  { key: 'neglectedLeads', label: 'Neglected / Aged', tone: 'text-[#DC5656]' },
  { key: 'repeatedlyRescheduled', label: 'Repeatedly Rescheduled', tone: 'text-[#3288C7]' },
  { key: 'documentsAwaited', label: 'Docs Awaited', tone: 'text-[#159B72]' },
  { key: 'noStatusUpdate', label: 'No Status Update', tone: 'text-ink-secondary' },
];

function getCalendarPillClasses(displayStatus) {
  switch (displayStatus) {
    case 'Overdue':
      return 'bg-rose-500/15 border-rose-500/40 text-[#DC5656]';
    case 'Due Today':
      return 'bg-amber-500/15 border-amber-500/40 text-[#E6A23C]';
    case 'Completed':
      return 'bg-emerald-500/15 border-emerald-500/40 text-[#159B72]';
    case 'Rescheduled':
      return 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400';
    default:
      return 'bg-sky-500/15 border-sky-500/40 text-[#3288C7]';
  }
}

export default function FollowUpsPage() {
  const { user, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isSupervisor = ['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER'].includes(user?.role);

  const initialBucket = searchParams.get('bucket') || 'today';
  const [activeTab, setActiveTab] = useState('queue'); // queue | calendar | performance
  const [bucket, setBucket] = useState(initialBucket); // today | overdue | upcoming | completed | all
  const [alertTab, setAlertTab] = useState('overdueCallbacks');

  // Filters
  const [datePreset, setDatePreset] = useState('last30');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');

  // Data state
  const [dashboard, setDashboard] = useState(null);
  const [items, setItems] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [leads, setLeads] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [statusOptions, setStatusOptions] = useState(SPREADSHEET_LEAD_STATUSES);
  const [loading, setLoading] = useState(true);

  // Calendar Navigation
  const [calendarMode, setCalendarMode] = useState('monthly'); // daily | weekly | monthly
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Modals: Create / Complete / Reschedule / Quick Lead Follow-up Update
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    leadId: '',
    type: 'Callback',
    title: '',
    scheduledAt: '',
    followUpTime: '11:00',
    notes: '',
  });

  const [completeTarget, setCompleteTarget] = useState(null);
  const [completeForm, setCompleteForm] = useState({ outcome: '', leadStatus: '', remarks: '' });

  const [reschedTarget, setReschedTarget] = useState(null);
  const [reschedForm, setReschedForm] = useState({ scheduledDate: '', followUpTime: '11:00', notes: '' });

  const [leadUpdateTarget, setLeadUpdateTarget] = useState(null);
  const [leadUpdateForm, setLeadUpdateForm] = useState({
    activityType: 'Follow-up Call',
    status: '',
    remarks: '',
    nextFollowUpDate: '',
    nextFollowUpTime: '',
  });
  const [modalError, setModalError] = useState('');

  const filterParams = useMemo(() => {
    const p = {};
    if (datePreset !== 'all') p.datePreset = datePreset;
    if (datePreset === 'custom') {
      if (startDate) p.startDate = startDate;
      if (endDate) p.endDate = endDate;
    }
    if (employeeFilter && isSupervisor) p.employeeId = employeeFilter;
    return p;
  }, [datePreset, startDate, endDate, employeeFilter, isSupervisor]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const queueParams = bucket === 'all' ? {} : { bucket };
      const [dashRes, queueRes, calRes] = await Promise.all([
        api.get('/follow-ups/dashboard', { params: filterParams }),
        api.get('/follow-ups', { params: queueParams }),
        api.get('/follow-ups/calendar', { params: filterParams }),
      ]);
      setDashboard(dashRes.data.data);
      setItems(queueRes.data.data || []);
      setCalendarEvents(calRes.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [bucket, filterParams]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    api.get('/leads', { params: { limit: 100 } }).then((r) => setLeads(r.data.data.items || [])).catch(() => {});
    api.get('/leads/statuses').then((r) => {
      const active = (r.data.data || []).filter((s) => s.isActive !== false).map((s) => s.name);
      if (active.length > 0) setStatusOptions(active);
    }).catch(() => {});
    if (isSupervisor) {
      api.get('/employees').then((r) => setEmployees(r.data.data || [])).catch(() => {});
    }
  }, [isSupervisor]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const combinedAt = createForm.scheduledAt.includes('T')
      ? createForm.scheduledAt
      : `${createForm.scheduledAt}T${createForm.followUpTime || '11:00'}:00+05:30`;
    await api.post('/follow-ups', {
      ...createForm,
      scheduledAt: combinedAt,
      leadId: createForm.leadId || null,
    });
    setCreateOpen(false);
    setCreateForm({ leadId: '', type: 'Callback', title: '', scheduledAt: '', followUpTime: '11:00', notes: '' });
    loadAll();
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    await api.patch(`/follow-ups/${completeTarget._id}`, {
      status: 'Completed',
      outcome: completeForm.outcome,
      leadStatus: completeForm.leadStatus || undefined,
      remarks: completeForm.remarks || undefined,
    });
    setCompleteTarget(null);
    setCompleteForm({ outcome: '', leadStatus: '', remarks: '' });
    setSelectedEvent(null);
    loadAll();
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!reschedForm.scheduledDate || !reschedForm.followUpTime) return;
    await api.patch(`/follow-ups/${reschedTarget._id}`, {
      status: 'Rescheduled',
      scheduledAt: `${reschedForm.scheduledDate}T${reschedForm.followUpTime}:00+05:30`,
      followUpTime: reschedForm.followUpTime,
      notes: reschedForm.notes,
    });
    setReschedTarget(null);
    setReschedForm({ scheduledDate: '', followUpTime: '11:00', notes: '' });
    setSelectedEvent(null);
    loadAll();
  };

  const openLeadUpdate = (leadObj) => {
    if (!leadObj?._id) return;
    setModalError('');
    setLeadUpdateTarget(leadObj);
    setLeadUpdateForm({
      activityType: leadObj.status === 'Call Back' ? 'Callback Scheduled' : 'Follow-up Call',
      status: leadObj.status || '',
      remarks: leadObj.remarks || '',
      nextFollowUpDate: '',
      nextFollowUpTime: '11:00',
    });
  };

  const handleLeadUpdateSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    if (!leadUpdateForm.status) {
      setModalError('Status is required');
      return;
    }
    const isNoContact =
      leadUpdateForm.activityType === 'No-Contact Attempt' || leadUpdateForm.status === 'Not Answered';
    if (!isNoContact && !String(leadUpdateForm.remarks || '').trim()) {
      setModalError('Please enter follow-up remarks (or choose No-Contact Attempt).');
      return;
    }
    if (
      (leadUpdateForm.status === 'Call Back' || leadUpdateForm.activityType === 'Callback Scheduled') &&
      (!leadUpdateForm.nextFollowUpDate || !leadUpdateForm.nextFollowUpTime)
    ) {
      setModalError('Date and Time are mandatory for Call Back.');
      return;
    }
    try {
      await api.post(`/leads/${leadUpdateTarget._id}/followup`, leadUpdateForm);
      setLeadUpdateTarget(null);
      setSelectedEvent(null);
      loadAll();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to update lead');
    }
  };

  const handleExportReport = () => {
    const qs = new URLSearchParams(filterParams).toString();
    downloadBlob(`/follow-ups/report/export${qs ? `?${qs}` : ''}`, 'fundingbridge-followup-report.xlsx');
  };

  // Calendar grid helpers
  const anchorKey = anchorDate.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const ev of calendarEvents) {
      const k = ev.dateKey;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(ev);
    }
    return map;
  }, [calendarEvents]);

  const monthCells = useMemo(() => {
    const y = anchorDate.getFullYear();
    const m = anchorDate.getMonth();
    const first = new Date(y, m, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dt = new Date(y, m, d);
      const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, key, date: dt, events: eventsByDate.get(key) || [] });
    }
    return cells;
  }, [anchorDate, eventsByDate]);

  const weekDays = useMemo(() => {
    const start = new Date(anchorDate);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      return {
        key,
        label: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
        events: eventsByDate.get(key) || [],
      };
    });
  }, [anchorDate, eventsByDate]);

  const stepCalendar = (dir) => {
    const next = new Date(anchorDate);
    if (calendarMode === 'monthly') next.setMonth(next.getMonth() + dir);
    else if (calendarMode === 'weekly') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setAnchorDate(next);
  };

  const s = dashboard?.summary || {};
  const alerts = dashboard?.alerts || {};
  const currentAlerts = alerts[alertTab] || [];

  const summaryCards = isSupervisor
    ? [
        { label: 'Total Assigned Leads', value: s.totalAssignedLeads ?? 0, tone: 'text-ink-primary' },
        { label: 'Contacted Leads', value: s.leadsContacted ?? 0, tone: 'text-gold-400' },
        { label: "Today's Follow-ups", value: s.todaysFollowUps ?? 0, tone: 'text-semantic-info' },
        { label: 'Overdue Follow-ups', value: s.overdueFollowUps ?? 0, tone: 'text-semantic-danger' },
        { label: 'Callbacks Scheduled', value: s.callbacksScheduled ?? 0, tone: 'text-semantic-warning' },
        { label: 'Docs Awaited', value: s.documentsAwaited ?? 0, tone: 'text-semantic-success' },
        { label: 'Completion Rate', value: `${s.followUpCompletionRate ?? 0}%`, tone: 'text-semantic-success' },
        { label: 'Conversion Rate', value: `${s.leadConversionRate ?? 0}%`, tone: 'text-gold-400' },
      ]
    : [
        { label: 'Assigned Leads', value: s.totalAssignedLeads ?? 0, tone: 'text-ink-primary' },
        { label: 'Contacted Leads', value: s.leadsContacted ?? 0, tone: 'text-gold-400' },
        { label: "Today's Follow-ups", value: s.todaysFollowUps ?? 0, tone: 'text-semantic-info' },
        { label: 'Upcoming Follow-ups', value: s.upcomingFollowUps ?? 0, tone: 'text-[#3288C7]' },
        { label: 'Overdue Follow-ups', value: s.overdueFollowUps ?? 0, tone: 'text-semantic-danger' },
        { label: 'Callbacks Scheduled', value: s.callbacksScheduled ?? 0, tone: 'text-semantic-warning' },
        { label: 'Documents Awaited', value: s.documentsAwaited ?? 0, tone: 'text-semantic-success' },
        { label: 'Neglected / No Activity', value: s.leadsWithoutRecentActivity ?? 0, tone: 'text-semantic-danger' },
      ];

  const buckets = [
    { key: 'today', label: "Today's Follow-ups", icon: Clock },
    { key: 'overdue', label: 'Overdue Callbacks', icon: AlertTriangle },
    { key: 'upcoming', label: 'Upcoming', icon: CalendarIcon },
    { key: 'completed', label: 'Completed', icon: CheckCircle2 },
    { key: 'all', label: 'All History', icon: ListTodo },
  ];

  return (
    <FintechPageTransition className="space-y-5">
      {/* Header & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink-primary">
            Follow-up Accountability, Calendar & Performance
          </h1>
          <p className="text-xs text-ink-secondary">
            Track scheduled callbacks, overdue reminders, lead ageing alerts, and verified team outcomes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSupervisor && hasPermission('reports:read') && (
            <button type="button" onClick={handleExportReport} className="fb-btn-secondary text-xs">
              <Download className="h-4 w-4" /> Export Excel Report
            </button>
          )}
          <button type="button" onClick={loadAll} className="fb-btn-secondary text-xs">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button type="button" onClick={() => setCreateOpen(true)} className="fb-btn-gold text-xs">
            <Plus className="h-4 w-4" /> Schedule Follow-up
          </button>
        </div>
      </div>

      {/* Filters & Sub-Navigation Bar */}
      <div className="fb-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'queue', label: 'Follow-up Queue', icon: ListTodo },
            { key: 'calendar', label: 'Follow-up Calendar', icon: CalendarIcon },
            { key: 'performance', label: isSupervisor ? 'Team Performance & Supervision' : 'My Performance', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === tab.key
                    ? 'bg-gold-500 text-navy-950 shadow-sm'
                    : 'bg-slate-50/70 text-ink-secondary hover:text-ink-primary border border-hairline'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value)}
            className="fb-input w-auto py-1.5 text-xs"
          >
            {DATE_PRESETS.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>

          {datePreset === 'custom' && (
            <>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="fb-input w-auto py-1.5 text-xs" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="fb-input w-auto py-1.5 text-xs" />
            </>
          )}

          {isSupervisor && employees.length > 0 && (
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="fb-input w-auto py-1.5 text-xs"
            >
              <option value="">All Employees</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>{emp.fullName}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Follow-up Dashboard KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {summaryCards.map((c) => (
          <div key={c.label} className="fb-card p-3.5">
            <div className="text-[11px] font-semibold text-ink-secondary truncate" title={c.label}>
              {c.label}
            </div>
            <div className={`mt-1 text-xl font-extrabold tabular-nums ${c.tone}`}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Neglected Lead & Accountability Alerts Bar */}
      <div className="fb-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-ink-primary flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-gold-400" /> Lead Ageing & Accountability Alerts
          </h2>
          {dashboard?.thresholds && (
            <span className="text-[11px] text-ink-secondary">
              Ageing Rules: Fresh 0–{dashboard.thresholds.freshMaxDays}d · Follow-up ≤{dashboard.thresholds.followUpMaxDays}d · Attention ≤{dashboard.thresholds.attentionMaxDays}d · Overdue &gt;{dashboard.thresholds.attentionMaxDays}d
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALERT_TABS.map((at) => {
            const cnt = (alerts[at.key] || []).length;
            return (
              <button
                key={at.key}
                type="button"
                onClick={() => setAlertTab(at.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  alertTab === at.key
                    ? 'border-gold-500/50 bg-gold-500/15 text-ink-primary'
                    : 'border-hairline text-ink-secondary hover:text-ink-primary'
                }`}
              >
                <span>{at.label}</span>
                <span className={`font-extrabold ${cnt > 0 ? at.tone : 'text-ink-secondary'}`}>({cnt})</span>
              </button>
            );
          })}
        </div>

        {currentAlerts.length === 0 ? (
          <div className="text-xs text-ink-secondary py-2">No leads currently flagged under this alert category.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {currentAlerts.map((item) => {
              const targetLead = alertTab === 'overdueCallbacks' ? item.lead : item;
              const leadId = targetLead?._id || item.lead?._id;
              return (
                <div
                  key={item._id}
                  onClick={() => leadId && navigate(`/leads/${leadId}`)}
                  className="rounded-xl border border-hairline bg-slate-50/50 p-3 text-xs flex items-center justify-between gap-2 cursor-pointer hover:border-gold-500/40 transition"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-ink-primary truncate">
                      {targetLead?.clientName || targetLead?.businessName || item.title}
                    </div>
                    <div className="text-[11px] text-ink-secondary truncate">
                      {targetLead?.leadId || ''} · {targetLead?.mobile || ''} ·{' '}
                      {alertTab === 'overdueCallbacks'
                        ? `Due ${formatISTDate(item.scheduledAt)}`
                        : item.ageing
                          ? `${item.ageing.days}d (${item.ageing.category})`
                          : item.status || 'Blank Status'}
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-gold-400 shrink-0" />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* TAB 1: FOLLOW-UPS QUEUE */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {buckets.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setBucket(t.key)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold border transition ${
                    bucket === t.key
                      ? 'bg-navy-800 text-white border-gold-500/40 shadow-sm'
                      : 'bg-slate-50/60 text-ink-secondary border-hairline hover:text-ink-primary'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="fb-card p-8 text-center text-ink-secondary text-sm">Loading follow-ups...</div>
            ) : items.length === 0 ? (
              <div className="fb-card p-8 text-center text-ink-secondary text-sm">No follow-ups in this bucket.</div>
            ) : (
              items.map((f) => {
                const displaySt = f.displayStatus || f.status;
                const isActive = !['Completed', 'Cancelled'].includes(f.status);
                return (
                  <div
                    key={f._id}
                    className="fb-card p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-ink-primary text-sm">{f.title}</span>
                        <StatusBadge value={displaySt} />
                        <span className="rounded bg-navy-800/40 border border-hairline px-2 py-0.5 text-[11px] font-semibold text-gold-400">
                          {f.type}
                        </span>
                        {f.rescheduleCount > 0 && (
                          <span className="text-[11px] font-semibold text-[#E6A23C]">
                            Rescheduled {f.rescheduleCount}x
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-ink-secondary">
                        {f.lead ? (
                          <>
                            Lead:{' '}
                            <button
                              type="button"
                              onClick={() => navigate(`/leads/${f.lead._id}`)}
                              className="text-gold-400 font-semibold hover:underline"
                            >
                              {f.lead.clientName || f.lead.businessName} ({f.lead.mobile})
                            </button>
                          </>
                        ) : f.client ? (
                          `Client: ${f.client.clientName}`
                        ) : (
                          'General Reminder'
                        )}{' '}
                        · Scheduled: <strong className="text-ink-primary">{formatISTDate(f.scheduledAt)}</strong>
                        {f.followUpTime ? <strong className="text-gold-400"> at {f.followUpTime} IST</strong> : null} ·
                        Assigned: <strong className="text-ink-primary">{f.assignedTo?.fullName}</strong>
                      </div>
                      {f.notes && <p className="text-xs text-ink-secondary">{f.notes}</p>}
                      {f.outcome && <p className="text-xs text-semantic-success font-medium">Outcome: {f.outcome}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {f.lead?._id && (
                        <>
                          <button
                            type="button"
                            onClick={() => navigate(`/leads/${f.lead._id}`)}
                            className="fb-btn-secondary text-xs py-1.5 px-2.5"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> Open Lead
                          </button>
                          <button
                            type="button"
                            onClick={() => openLeadUpdate(f.lead)}
                            className="fb-btn-secondary text-xs py-1.5 px-2.5"
                          >
                            <MessageSquarePlus className="h-3.5 w-3.5" /> Update Status
                          </button>
                        </>
                      )}
                      {isActive && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setReschedTarget(f);
                              setReschedForm({
                                scheduledDate: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
                                followUpTime: f.followUpTime || '11:00',
                                notes: '',
                              });
                            }}
                            className="fb-btn-secondary text-xs py-1.5 px-2.5"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCompleteTarget(f);
                              setCompleteForm({ outcome: '', leadStatus: f.lead?.status || '', remarks: '' });
                            }}
                            className="fb-btn-gold text-xs py-1.5 px-3"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE FOLLOW-UP CALENDAR */}
      {activeTab === 'calendar' && (
        <div className="fb-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => stepCalendar(-1)} className="fb-btn-secondary p-1.5">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setAnchorDate(new Date())} className="fb-btn-secondary text-xs py-1.5 px-3">
                Today
              </button>
              <button type="button" onClick={() => stepCalendar(1)} className="fb-btn-secondary p-1.5">
                <ChevronRight className="h-4 w-4" />
              </button>
              <h2 className="ml-2 text-sm font-bold text-ink-primary">
                {calendarMode === 'monthly'
                  ? anchorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
                  : calendarMode === 'weekly'
                    ? `Week of ${weekDays[0]?.label}`
                    : anchorDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-hairline p-0.5 bg-slate-50/60">
              {[
                { k: 'daily', l: 'Daily' },
                { k: 'weekly', l: 'Weekly' },
                { k: 'monthly', l: 'Monthly' },
              ].map((m) => (
                <button
                  key={m.k}
                  type="button"
                  onClick={() => setCalendarMode(m.k)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    calendarMode === m.k ? 'bg-navy-800 text-white' : 'text-ink-secondary'
                  }`}
                >
                  {m.l}
                </button>
              ))}
            </div>
          </div>

          {calendarMode === 'monthly' && (
            <div className="grid grid-cols-7 gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="text-center text-[11px] font-bold uppercase text-ink-secondary py-1">
                  {d}
                </div>
              ))}
              {monthCells.map((cell, idx) =>
                cell ? (
                  <div
                    key={cell.key}
                    className={`min-h-[104px] rounded-xl border p-2 space-y-1 ${
                      cell.key === anchorKey ? 'border-gold-500/60 bg-gold-500/5' : 'border-hairline bg-slate-50/30'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-ink-secondary">{cell.day}</div>
                    <div className="space-y-1 max-h-20 overflow-y-auto">
                      {cell.events.map((ev) => (
                        <button
                          key={ev._id}
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          className={`w-full text-left rounded border px-1.5 py-0.5 text-[10px] font-semibold truncate block ${getCalendarPillClasses(ev.displayStatus)}`}
                          title={`${ev.clientName} · ${ev.followUpTime || ''} · ${ev.displayStatus}`}
                        >
                          {ev.followUpTime ? `${ev.followUpTime} ` : ''}{ev.clientName}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div key={`empty-${idx}`} className="min-h-[104px] rounded-xl border border-dashed border-hairline/40 opacity-30" />
                )
              )}
            </div>
          )}

          {calendarMode === 'weekly' && (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
              {weekDays.map((wd) => (
                <div key={wd.key} className="rounded-xl border border-hairline p-2.5 space-y-2 min-h-[220px]">
                  <div className="text-xs font-bold text-ink-primary border-b border-hairline pb-1.5">{wd.label}</div>
                  {wd.events.length === 0 ? (
                    <div className="text-[11px] text-ink-secondary/60">No callbacks</div>
                  ) : (
                    wd.events.map((ev) => (
                      <button
                        key={ev._id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className={`w-full text-left rounded-lg border p-2 text-[11px] space-y-0.5 ${getCalendarPillClasses(ev.displayStatus)}`}
                      >
                        <div className="font-bold truncate">{ev.clientName}</div>
                        <div className="opacity-85">{ev.followUpTime || '—'} · {ev.contactNumber}</div>
                        <div className="opacity-75 truncate">{ev.assignedEmployeeName}</div>
                      </button>
                    ))
                  )}
                </div>
              ))}
            </div>
          )}

          {calendarMode === 'daily' && (
            <div className="space-y-2.5">
              {(eventsByDate.get(anchorKey) || []).length === 0 ? (
                <div className="text-center text-xs text-ink-secondary py-8">
                  No follow-ups scheduled for this date ({anchorKey}).
                </div>
              ) : (
                (eventsByDate.get(anchorKey) || []).map((ev) => (
                  <div
                    key={ev._id}
                    onClick={() => setSelectedEvent(ev)}
                    className="rounded-xl border border-hairline p-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:border-gold-500/40 transition"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink-primary">{ev.followUpTime || 'Anytime'}</span>
                        <span className="font-semibold text-gold-400">{ev.clientName}</span>
                        <span className="font-mono text-ink-secondary">{ev.contactNumber}</span>
                        <StatusBadge value={ev.displayStatus} />
                      </div>
                      <div className="text-ink-secondary">
                        Assigned: <strong>{ev.assignedEmployeeName}</strong> · Lead Status: <strong>{ev.leadStatus || 'Blank'}</strong>
                        {ev.notes ? ` · ${ev.notes}` : ''}
                      </div>
                    </div>
                    <button type="button" className="fb-btn-secondary text-xs py-1 px-2.5">Manage</button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EMPLOYEE PERFORMANCE & ADMIN SUPERVISION */}
      {activeTab === 'performance' && (
        <div className="space-y-5">
          <div className="fb-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wide flex items-center gap-2">
                <Users className="h-4 w-4 text-gold-400" />
                {isSupervisor ? 'Employee Performance Comparison (Meaningful Work & Verified Outcomes)' : 'My Performance Metrics'}
              </h2>
            </div>

            {(dashboard?.employeeComparison || []).length > 0 && (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard.employeeComparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                    <XAxis dataKey="fullName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="leadsContacted" name="Contacted" fill="#D9AD55" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="followUpsCompleted" name="Completed Follow-ups" fill="#159B72" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="overdueFollowUps" name="Overdue" fill="#DC5656" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="convertedLeads" name="Converted" fill="#3288C7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-hairline text-xs">
                <thead className="bg-slate-50/70">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold text-ink-secondary">Employee</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Assigned</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Contacted</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Completed</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Pending</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Overdue</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Docs Recv</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Converted</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Lost</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Avg 1st Contact</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Conv. Rate</th>
                    <th className="px-3 py-2 text-right font-bold text-ink-secondary">Activity Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {(dashboard?.employeeComparison || []).map((row) => (
                    <tr key={row._id} className="hover:bg-slate-50/40">
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-ink-primary">{row.fullName}</div>
                        <div className="text-[10px] font-mono text-ink-secondary">{row.employeeId}</div>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{row.totalAssignedLeads}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.leadsContacted}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-semantic-success font-semibold">{row.followUpsCompleted}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-semantic-warning">{row.followUpsPending}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-semantic-danger font-bold">{row.overdueFollowUps}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.documentsReceived}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-gold-400 font-bold">{row.convertedLeads}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.lostLeads}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.avgFirstContactHours}h</td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{row.leadConversionRate}%</td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{row.activityCompletionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Admin Supervision Team Activity Feed */}
          {(dashboard?.recentTeamActivities || []).length > 0 && (
            <div className="fb-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wide flex items-center gap-2">
                <Activity className="h-4 w-4 text-gold-400" /> Recent Follow-up Activity Log
              </h2>
              <div className="divide-y divide-hairline">
                {dashboard.recentTeamActivities.slice(0, 15).map((act) => (
                  <div key={act._id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-gold-400">{act.activityType || act.actionType}</span> ·{' '}
                      <span className="font-semibold text-ink-primary">{act.clientName || act.lead?.clientName}</span> —{' '}
                      <span className="text-ink-secondary">{act.description}</span>
                    </div>
                    <div className="text-[11px] text-ink-secondary">
                      {act.employeeName || act.performedBy?.fullName} · {formatISTDate(act.createdAt, true)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Calendar Event Action Modal */}
      <Modal
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={`Callback Details — ${selectedEvent?.clientName || ''}`}
      >
        {selectedEvent && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-hairline bg-slate-50/50 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-ink-primary text-sm">{selectedEvent.title}</span>
                <StatusBadge value={selectedEvent.displayStatus} />
              </div>
              <div className="text-ink-secondary">
                Client: <strong className="text-ink-primary">{selectedEvent.clientName}</strong> ({selectedEvent.contactNumber})
              </div>
              <div className="text-ink-secondary">
                Scheduled: <strong className="text-ink-primary">{formatISTDate(selectedEvent.scheduledAt)}</strong> at{' '}
                <strong className="text-gold-400">{selectedEvent.followUpTime || '—'} IST</strong>
              </div>
              <div className="text-ink-secondary">
                Employee: <strong>{selectedEvent.assignedEmployeeName}</strong> · Lead Status:{' '}
                <strong>{selectedEvent.leadStatus || 'Blank'}</strong>
              </div>
              {selectedEvent.notes && <div className="text-ink-primary pt-1">Notes: {selectedEvent.notes}</div>}
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              {selectedEvent.lead?._id && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(`/leads/${selectedEvent.lead._id}`)}
                    className="fb-btn-secondary text-xs"
                  >
                    Open Lead
                  </button>
                  <button
                    type="button"
                    onClick={() => openLeadUpdate(selectedEvent.lead)}
                    className="fb-btn-secondary text-xs"
                  >
                    Update Status & Remarks
                  </button>
                </>
              )}
              {!['Completed', 'Cancelled'].includes(selectedEvent.status) && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setReschedTarget(selectedEvent);
                      setReschedForm({
                        scheduledDate: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
                        followUpTime: selectedEvent.followUpTime || '11:00',
                        notes: '',
                      });
                    }}
                    className="fb-btn-secondary text-xs"
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCompleteTarget(selectedEvent);
                      setCompleteForm({ outcome: '', leadStatus: selectedEvent.lead?.status || '', remarks: '' });
                    }}
                    className="fb-btn-gold text-xs"
                  >
                    Complete Follow-up
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Schedule Follow-up Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Schedule Follow-up / Callback">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="fb-label">Linked Lead (Optional)</label>
            <select value={createForm.leadId} onChange={(e) => setCreateForm({ ...createForm, leadId: e.target.value })} className="fb-input">
              <option value="">None / General</option>
              {leads.map((l) => (
                <option key={l._id} value={l._id}>{l.leadId} — {l.clientName || l.businessName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="fb-label">Reminder Type</label>
            <select value={createForm.type} onChange={(e) => setCreateForm({ ...createForm, type: e.target.value })} className="fb-input">
              <option value="Callback">Callback</option>
              <option value="Meeting">Meeting</option>
              <option value="Document Follow-up">Document Follow-up</option>
              <option value="Proposal Follow-up">Proposal Follow-up</option>
              <option value="Payment Reminder">Payment Reminder</option>
            </select>
          </div>
          <div>
            <label className="fb-label">Title *</label>
            <input required value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} className="fb-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Date *</label>
              <input type="date" required value={createForm.scheduledAt} onChange={(e) => setCreateForm({ ...createForm, scheduledAt: e.target.value })} className="fb-input" />
            </div>
            <div>
              <label className="fb-label">Time (IST) *</label>
              <input type="time" required value={createForm.followUpTime} onChange={(e) => setCreateForm({ ...createForm, followUpTime: e.target.value })} className="fb-input" />
            </div>
          </div>
          <div>
            <label className="fb-label">Notes</label>
            <textarea rows={2} value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} className="fb-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-gold">Save Reminder</button>
          </div>
        </form>
      </Modal>

      {/* Complete Follow-up Modal */}
      <Modal open={Boolean(completeTarget)} onClose={() => setCompleteTarget(null)} title="Complete Follow-up">
        <form onSubmit={handleCompleteSubmit} className="space-y-3">
          <p className="text-xs text-ink-secondary">Record outcome for <strong>{completeTarget?.title}</strong></p>
          <div>
            <label className="fb-label">Outcome *</label>
            <textarea
              required
              rows={2}
              value={completeForm.outcome}
              onChange={(e) => setCompleteForm({ ...completeForm, outcome: e.target.value })}
              placeholder="Client confirmed documents will be shared tomorrow..."
              className="fb-input"
            />
          </div>
          {completeTarget?.lead && (
            <>
              <div>
                <label className="fb-label">Update Lead Status (Optional)</label>
                <select
                  value={completeForm.leadStatus}
                  onChange={(e) => setCompleteForm({ ...completeForm, leadStatus: e.target.value })}
                  className="fb-input"
                >
                  <option value="">Keep current</option>
                  {statusOptions.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="fb-label">Lead Remark (Optional)</label>
                <input
                  value={completeForm.remarks}
                  onChange={(e) => setCompleteForm({ ...completeForm, remarks: e.target.value })}
                  className="fb-input"
                  placeholder="Update primary remark..."
                />
              </div>
            </>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCompleteTarget(null)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-gold">Complete & Log History</button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Callback Modal */}
      <Modal open={Boolean(reschedTarget)} onClose={() => setReschedTarget(null)} title="Reschedule Callback">
        <form onSubmit={handleRescheduleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="fb-label">New Date *</label>
              <input
                type="date"
                required
                value={reschedForm.scheduledDate}
                onChange={(e) => setReschedForm({ ...reschedForm, scheduledDate: e.target.value })}
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">New Time (IST) *</label>
              <input
                type="time"
                required
                value={reschedForm.followUpTime}
                onChange={(e) => setReschedForm({ ...reschedForm, followUpTime: e.target.value })}
                className="fb-input"
              />
            </div>
          </div>
          <div>
            <label className="fb-label">Reschedule Reason / Notes</label>
            <textarea
              rows={2}
              value={reschedForm.notes}
              onChange={(e) => setReschedForm({ ...reschedForm, notes: e.target.value })}
              className="fb-input"
              placeholder="Client requested call back at new time..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReschedTarget(null)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-gold">Save Reschedule</button>
          </div>
        </form>
      </Modal>

      {/* Direct Lead Status & Remarks Update Modal from Follow-up Queue / Calendar */}
      <Modal
        open={Boolean(leadUpdateTarget)}
        onClose={() => setLeadUpdateTarget(null)}
        title={`Update Lead — ${leadUpdateTarget?.clientName || leadUpdateTarget?.businessName || ''}`}
      >
        <form onSubmit={handleLeadUpdateSubmit} className="space-y-3">
          {modalError && <div className="rounded-lg bg-rose-50 border border-rose-200 p-2 text-xs text-rose-700">{modalError}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Activity Type *</label>
              <select
                value={leadUpdateForm.activityType}
                onChange={(e) => setLeadUpdateForm({ ...leadUpdateForm, activityType: e.target.value })}
                className="fb-input"
              >
                {LEAD_ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fb-label">Status *</label>
              <select
                value={leadUpdateForm.status}
                onChange={(e) => setLeadUpdateForm({ ...leadUpdateForm, status: e.target.value })}
                className="fb-input"
              >
                <option value="">Select Status...</option>
                {statusOptions.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>
          {leadUpdateForm.status === 'Call Back' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="fb-label">Callback Date *</label>
                <input
                  type="date"
                  required
                  value={leadUpdateForm.nextFollowUpDate}
                  onChange={(e) => setLeadUpdateForm({ ...leadUpdateForm, nextFollowUpDate: e.target.value })}
                  className="fb-input"
                />
              </div>
              <div>
                <label className="fb-label">Callback Time *</label>
                <input
                  type="time"
                  required
                  value={leadUpdateForm.nextFollowUpTime}
                  onChange={(e) => setLeadUpdateForm({ ...leadUpdateForm, nextFollowUpTime: e.target.value })}
                  className="fb-input"
                />
              </div>
            </div>
          )}
          <div>
            <label className="fb-label">Remarks</label>
            <textarea
              rows={2}
              value={leadUpdateForm.remarks}
              onChange={(e) => setLeadUpdateForm({ ...leadUpdateForm, remarks: e.target.value })}
              className="fb-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLeadUpdateTarget(null)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-gold">Save Update</button>
          </div>
        </form>
      </Modal>
    </FintechPageTransition>
  );
}
