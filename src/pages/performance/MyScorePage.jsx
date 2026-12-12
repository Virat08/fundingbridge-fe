import React, { useEffect, useState, useCallback } from 'react';
import { Trophy, IndianRupee, Receipt, Layers, FileCheck2, Eye, Download } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import EnterpriseTableView from '../../components/common/EnterpriseTableView';
import Modal from '../../components/common/Modal';
import KpiCard from '../../components/common/KpiCard';
import { FintechPageTransition, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';
import { formatINR, formatISTDate } from '../../utils/formatters';

export default function MyScorePage() {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [datePreset, setDatePreset] = useState('all');
  const [groupBy, setGroupBy] = useState('');
  const [loading, setLoading] = useState(true);
  const [traceEntry, setTraceEntry] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/sales-exec/my-score', {
        params: { search, datePreset },
      });
      setData(res.data.data);
    } finally {
      setLoading(false);
    }
  }, [search, datePreset]);

  useEffect(() => {
    load();
  }, [load]);

  const k = data?.kpis || {};
  const entries = data?.entries || [];

  const columns = [
    {
      key: 'entryDate',
      label: 'Date',
      render: (r) => (
        <div>
          <div className="font-semibold text-navy-900 text-xs">{formatISTDate(r.entryDate)}</div>
          <div className="text-[11px] text-slate-400">Booking: {formatISTDate(r.bookingDate)}</div>
        </div>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (r) => (
        <div className="space-y-1">
          <div className="font-mono text-xs font-bold text-navy-900">{r.applicationNumber || r.description}</div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="rounded px-2 py-0.5 text-[10px] font-bold text-white"
              style={{ backgroundColor: r.serviceColor || '#0F2547' }}
            >
              {r.serviceName}
            </span>
            <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              {r.roleTag || 'Assigned'}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'grossCredit',
      label: 'Credits (+)',
      render: (r) => <span className="font-bold text-emerald-700">+{formatINR(r.grossCredit)}</span>,
    },
    {
      key: 'totalDebit',
      label: 'Debits (-)',
      render: (r) => <span className="font-bold text-rose-600">-{formatINR(r.totalDebit)}</span>,
    },
    {
      key: 'runningBalance',
      label: 'Balance',
      render: (r) => <span className="font-extrabold text-navy-900">{formatINR(r.runningBalance)}</span>,
    },
    {
      key: 'action',
      label: 'Action',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setTraceEntry(r);
          }}
          className="rounded p-1.5 text-navy-700 hover:bg-navy-50"
          title="Inspect Source Breakdown"
        >
          <Eye className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <FintechPageTransition className="space-y-5">
      {/* Hero Banner */}
      <div className="fb-card p-5 bg-gradient-to-r from-navy-950 via-navy-800 to-navy-900 text-white border border-gold-500/25 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500 text-navy-950 shadow">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">My Scorecard</h1>
            <p className="text-xs text-navy-200">{k.entriesCount || 0} balance entries · Net Score = Credits - GST - Service Deduction - Shared Given</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => downloadBlob(`/sales-exec/my-score/export?datePreset=${datePreset}`, 'my-scorecard.xlsx')}
          className="fb-btn-gold text-xs"
        >
          <Download className="h-4 w-4" /> Download Personal Scorecard
        </button>
      </div>

      {/* 5 Scorecard KPI Cards */}
      <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StaggerItem>
          <KpiCard
            title="Total Score"
            value={formatINR(k.totalScore || 0)}
            subtitle={`From ${k.applications || 0} applications`}
            icon={Trophy}
            accent="emerald"
            progressLabel="Net Score"
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            title="Payments"
            value={formatINR(k.payments || 0)}
            subtitle="Verified eligible credits"
            icon={IndianRupee}
            accent="sky"
            progressLabel="Credits (+)"
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            title="GST"
            value={formatINR(k.gst || 0)}
            subtitle="Statutory GST deducted"
            icon={Receipt}
            accent="gold"
            progressLabel="Tax (-)"
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            title="Service Deduction"
            value={formatINR(k.serviceDeduction || 0)}
            subtitle={`Shared Given: ${formatINR(k.sharedGiven || 0)}`}
            icon={Layers}
            accent="rose"
            progressLabel="Debits (-)"
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            title="Applications"
            value={k.applications || 0}
            subtitle="Counted in ledger"
            icon={FileCheck2}
            accent="navy"
            progressLabel="Counted"
          />
        </StaggerItem>
      </StaggerGrid>

      {/* Balance Sheet */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-navy-900">Balance Sheet</h2>
            <p className="text-xs text-slate-500">Payment, deductions and running balance</p>
          </div>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {entries.length} entries
          </span>
        </div>

        <EnterpriseTableView
          columns={columns}
          rows={entries}
          loading={loading}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search application #, service..."
          groupBy={groupBy}
          onGroupByChange={setGroupBy}
          groupByOptions={[
            { key: 'serviceName', label: 'Service' },
            { key: 'roleTag', label: 'Term / Role' },
          ]}
          activeFilterCount={datePreset !== 'all' ? 1 : 0}
          filterContent={
            <div className="space-y-2 text-xs">
              <label className="fb-label">Period</label>
              <select value={datePreset} onChange={(e) => setDatePreset(e.target.value)} className="fb-input py-1 text-xs">
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="last7">Last 7 Days</option>
                <option value="last30">Last 30 Days</option>
                <option value="this_month">This Month</option>
                <option value="previous_month">Previous Month</option>
              </select>
            </div>
          }
          onRowClick={(r) => setTraceEntry(r)}
          renderGridCard={(r) => (
            <div onClick={() => setTraceEntry(r)} className="fb-card p-4 space-y-2 cursor-pointer hover:border-gold-500">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-navy-900">{r.applicationNumber || r.entryCode}</span>
                <span className="text-slate-400">{formatISTDate(r.entryDate)}</span>
              </div>
              <div className="text-xs font-semibold text-navy-800">{r.serviceName}</div>
              <div className="flex justify-between text-xs pt-2 border-t border-slate-100">
                <span className="text-emerald-700 font-bold">+{formatINR(r.grossCredit)}</span>
                <span className="text-rose-600 font-bold">-{formatINR(r.totalDebit)}</span>
                <span className="text-navy-900 font-extrabold">Bal: {formatINR(r.runningBalance)}</span>
              </div>
            </div>
          )}
        />
      </div>

      {/* Traceability Modal */}
      <Modal open={Boolean(traceEntry)} onClose={() => setTraceEntry(null)} title={`Ledger Traceability — ${traceEntry?.entryCode}`}>
        {traceEntry && (
          <div className="space-y-3 text-xs">
            <div className="rounded-lg bg-navy-50 p-3 space-y-1">
              <div><strong>Application:</strong> {traceEntry.applicationNumber || '—'} ({traceEntry.application?.clientName || 'Client'})</div>
              <div><strong>Payment ID:</strong> {traceEntry.payment?.paymentId || '—'} ({traceEntry.payment?.paymentMode || '—'} · Ref: {traceEntry.payment?.transactionReference || '—'})</div>
              <div><strong>Service:</strong> {traceEntry.serviceName}</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 space-y-1.5">
              <div className="flex justify-between"><span>Eligible Gross Credit (+):</span><strong className="text-emerald-700">+{formatINR(traceEntry.grossCredit)}</strong></div>
              <div className="flex justify-between"><span>GST Deduction (-):</span><span className="text-rose-600">-{formatINR(traceEntry.gstDeduction)}</span></div>
              <div className="flex justify-between"><span>Service Deduction (-):</span><span className="text-rose-600">-{formatINR(traceEntry.serviceDeduction)}</span></div>
              <div className="flex justify-between"><span>Shared Given (-):</span><span className="text-rose-600">-{formatINR(traceEntry.sharedGiven)}</span></div>
              <div className="flex justify-between"><span>Other Authorized Debits (-):</span><span className="text-rose-600">-{formatINR(traceEntry.otherDebit)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-sm text-navy-900">
                <span>Net Score Impact:</span>
                <span>{formatINR(traceEntry.netScoreImpact)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </FintechPageTransition>
  );
}
