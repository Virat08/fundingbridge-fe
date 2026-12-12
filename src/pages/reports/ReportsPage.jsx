import React, { useEffect, useState, useCallback } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const REPORT_TYPES = [
  { key: 'daily_leads', label: 'Daily Leads' },
  { key: 'monthly_leads', label: 'Monthly Leads' },
  { key: 'employee_leads', label: 'Employee-wise Leads' },
  { key: 'lead_conversion', label: 'Lead Conversion' },
  { key: 'lost_leads', label: 'Lost Leads' },
  { key: 'service_sales', label: 'Service-wise Sales' },
  { key: 'client_acquisition', label: 'Client Acquisition' },
  { key: 'application_performance', label: 'Application Performance' },
  { key: 'payment_collection', label: 'Payment Collection' },
  { key: 'outstanding_payments', label: 'Outstanding Payments' },
  { key: 'employee_commissions', label: 'Employee Commissions' },
  { key: 'attendance', label: 'Attendance' },
];

export default function ReportsPage() {
  const { hasPermission } = useAuth();
  const canExport = hasPermission('reports:export');

  const [reportType, setReportType] = useState('daily_leads');
  const [datePreset, setDatePreset] = useState('all');
  const [report, setReport] = useState({ title: '', columns: [], rows: [] });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/reports/${reportType}`, { params: { datePreset } });
      setReport(res.data.data || { title: '', columns: [], rows: [] });
    } finally {
      setLoading(false);
    }
  }, [reportType, datePreset]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-500">Permission-scoped operational and financial reports with Excel & PDF export.</p>
        </div>
        {canExport && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadBlob(`/reports/${reportType}/export?format=xlsx&datePreset=${datePreset}`, `${reportType}.xlsx`)}
              className="fb-btn-secondary"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" /> Export Excel
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(`/reports/${reportType}/export?format=pdf&datePreset=${datePreset}`, `${reportType}.pdf`)}
              className="fb-btn-primary"
            >
              <FileText className="h-4 w-4" /> Export PDF
            </button>
          </div>
        )}
      </div>

      <div className="fb-card p-3 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {REPORT_TYPES.map((rt) => (
            <button
              key={rt.key}
              type="button"
              onClick={() => setReportType(rt.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                reportType === rt.key
                  ? 'bg-navy-800 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {rt.label}
            </button>
          ))}
        </div>

        <select value={datePreset} onChange={(e) => setDatePreset(e.target.value)} className="fb-input w-auto py-1.5 ml-auto">
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="last7">Last 7 Days</option>
          <option value="last30">Last 30 Days</option>
          <option value="this_month">This Month</option>
          <option value="previous_month">Previous Month</option>
        </select>
      </div>

      <div className="fb-card overflow-x-auto">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-navy-900">{report.title}</h2>
          <span className="text-xs text-slate-500">{report.rows?.length || 0} records</span>
        </div>
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              {(report.columns || []).map((c) => (
                <th key={c.key} className="px-4 py-2.5 text-left text-xs font-semibold uppercase text-slate-600 whitespace-nowrap">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={report.columns?.length || 1} className="p-8 text-center text-slate-500">Generating report...</td></tr>
            ) : (report.rows || []).length === 0 ? (
              <tr><td colSpan={report.columns?.length || 1} className="p-8 text-center text-slate-500">No data available for selected range.</td></tr>
            ) : (
              report.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  {report.columns.map((c) => (
                    <td key={c.key} className="px-4 py-2.5 text-xs text-slate-700 whitespace-nowrap">
                      {row[c.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
