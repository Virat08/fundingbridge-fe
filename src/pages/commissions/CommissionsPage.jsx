import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, Wallet } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import { formatINR, formatISTDate } from '../../utils/formatters';

export default function CommissionsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('commissions:manage');

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({});
  const [statusFilter, setStatusFilter] = useState('');

  const load = useCallback(async () => {
    const res = await api.get('/commissions', { params: { status: statusFilter } });
    setItems(res.data.data.items || []);
    setSummary(res.data.data.summary || {});
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id, status) => {
    await api.patch(`/commissions/${id}/status`, { status });
    load();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Commission Ledger</h1>
        <p className="text-sm text-slate-500">Auditable, non-duplicated employee commission tracking linked to verified client payments.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="fb-card p-4"><div className="text-xs font-semibold uppercase text-slate-500">Total Earned</div><div className="mt-1 text-xl font-bold text-navy-900">{formatINR(summary.total)}</div></div>
        <div className="fb-card p-4"><div className="text-xs font-semibold uppercase text-slate-500">Pending Approval</div><div className="mt-1 text-xl font-bold text-amber-700">{formatINR(summary.pending)}</div></div>
        <div className="fb-card p-4"><div className="text-xs font-semibold uppercase text-slate-500">Approved</div><div className="mt-1 text-xl font-bold text-blue-700">{formatINR(summary.approved)}</div></div>
        <div className="fb-card p-4"><div className="text-xs font-semibold uppercase text-slate-500">Paid Out</div><div className="mt-1 text-xl font-bold text-emerald-700">{formatINR(summary.paid)}</div></div>
      </div>

      <div className="fb-card p-3 flex items-center gap-3">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="fb-input w-auto py-1.5">
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      <div className="fb-card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Commission ID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Employee</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Client / Service</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Eligible Rev</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Commission</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Status</th>
              {canManage && <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-600">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-slate-500">No commissions recorded yet.</td></tr>
            ) : (
              items.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-navy-800">{c.commissionId}</td>
                  <td className="px-4 py-3">{c.employee?.fullName} <span className="text-xs text-slate-400">({c.employee?.employeeId})</span></td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold text-navy-900">{c.client?.clientName}</div>
                    <div className="text-slate-500">{c.serviceName} · {formatISTDate(c.createdAt)}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{formatINR(c.eligibleRevenue)}</td>
                  <td className="px-4 py-3 font-bold text-gold-700">{formatINR(c.amount)}</td>
                  <td className="px-4 py-3"><StatusBadge value={c.status} /></td>
                  {canManage && (
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {c.status === 'Pending' && (
                        <button type="button" onClick={() => updateStatus(c._id, 'Approved')} className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {c.status === 'Approved' && (
                        <button type="button" onClick={() => updateStatus(c._id, 'Paid')} className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
                          <Wallet className="h-3.5 w-3.5" /> Mark Paid
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
