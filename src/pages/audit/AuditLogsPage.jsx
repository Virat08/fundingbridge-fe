import React, { useEffect, useState, useCallback } from 'react';
import { Search } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';
import { formatISTDate } from '../../utils/formatters';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, pages: 1 });
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/audit-logs', { params: { page, search, module: moduleFilter } });
      setLogs(res.data.data.items);
      setPagination(res.data.data.pagination);
    } finally {
      setLoading(false);
    }
  }, [search, moduleFilter]);

  useEffect(() => {
    load(1);
  }, [load]);

  const columns = [
    { key: 'createdAt', label: 'Timestamp (IST)', render: (r) => <span className="text-xs">{formatISTDate(r.createdAt, true)}</span> },
    {
      key: 'actorEmail',
      label: 'Actor',
      render: (r) => (
        <div className="text-xs">
          <div className="font-semibold text-navy-900">{r.actor?.fullName || r.actorEmail || 'System'}</div>
          <div className="text-slate-400">{r.actorRole}</div>
        </div>
      ),
    },
    { key: 'module', label: 'Module', render: (r) => <span className="font-semibold text-navy-700 text-xs">{r.module}</span> },
    { key: 'action', label: 'Action', render: (r) => <span className="font-mono text-xs">{r.action}</span> },
    { key: 'summary', label: 'Summary', render: (r) => <span className="text-xs whitespace-normal">{r.summary}</span> },
    { key: 'ipAddress', label: 'IP', render: (r) => <span className="text-xs text-slate-400">{r.ipAddress || '—'}</span> },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">System Audit Logs</h1>
        <p className="text-sm text-slate-500">Immutable record of authentication, RBAC, financial, lead, and document operations.</p>
      </div>

      <div className="fb-card p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search actor, action, summary..." className="fb-input pl-9 py-1.5" />
        </div>
        <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="fb-input w-auto py-1.5">
          <option value="">All Modules</option>
          {['Auth', 'Leads', 'Clients', 'Applications', 'Documents', 'Invoices', 'Payments', 'Employees', 'Attendance', 'Commissions', 'Services', 'Settings'].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <DataTable columns={columns} rows={logs} loading={loading} pagination={pagination} onPageChange={load} />
    </div>
  );
}
