import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import { formatINR, formatISTDate, ROLE_LABELS } from '../../utils/formatters';

export default function EmployeeProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/employees/${id}`)
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="p-8 text-center text-slate-500">Loading employee profile...</div>;
  if (!data) return <div className="p-8 text-center text-rose-600">Employee profile unavailable.</div>;

  const { employee, stats, leads, commissions, attendance } = data;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => navigate(-1)} className="fb-btn-secondary px-3 py-1.5">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-navy-900">{employee.fullName}</h1>
            <StatusBadge value={employee.status} />
          </div>
          <p className="text-xs text-slate-500">
            {employee.employeeId} · {ROLE_LABELS[employee.role]} · {employee.designation} · {employee.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fb-card p-4"><div className="text-xs text-slate-500 uppercase font-semibold">Assigned Leads</div><div className="text-2xl font-bold text-navy-900 mt-1">{stats.totalLeads}</div></div>
        <div className="fb-card p-4"><div className="text-xs text-slate-500 uppercase font-semibold">Conversions</div><div className="text-2xl font-bold text-emerald-700 mt-1">{stats.convertedLeads} ({stats.conversionRate}%)</div></div>
        <div className="fb-card p-4"><div className="text-xs text-slate-500 uppercase font-semibold">Managed Clients</div><div className="text-2xl font-bold text-navy-900 mt-1">{stats.clientsCount}</div></div>
        <div className="fb-card p-4"><div className="text-xs text-slate-500 uppercase font-semibold">Earned Commissions</div><div className="text-2xl font-bold text-gold-700 mt-1">{formatINR(stats.totalCommissions)}</div></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="fb-card p-4 space-y-3">
          <h2 className="text-sm font-bold text-navy-900">Recent Assigned Leads</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
            {leads.map((l) => (
              <div key={l._id} className="flex items-center justify-between rounded border border-slate-200 p-2.5">
                <div><strong>{l.businessName}</strong> ({l.leadId})</div>
                <StatusBadge value={l.status} />
              </div>
            ))}
            {leads.length === 0 && <p className="text-slate-400">No leads assigned.</p>}
          </div>
        </div>

        <div className="fb-card p-4 space-y-3">
          <h2 className="text-sm font-bold text-navy-900">Commission Ledger & Attendance</h2>
          <div className="space-y-2 max-h-36 overflow-y-auto text-xs">
            {commissions.map((c) => (
              <div key={c._id} className="flex items-center justify-between rounded border border-slate-200 p-2">
                <span>{c.commissionId} · {formatINR(c.amount)}</span>
                <StatusBadge value={c.status} />
              </div>
            ))}
            {commissions.length === 0 && <p className="text-slate-400">No commissions recorded.</p>}
          </div>
          <h3 className="text-xs font-bold uppercase text-slate-500 pt-2">Recent Attendance (IST)</h3>
          <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
            {attendance.map((a) => (
              <div key={a._id} className="flex items-center justify-between rounded border border-slate-100 p-2">
                <span>{a.dateKey} · In: {formatISTDate(a.checkInTime, true)}</span>
                <StatusBadge value={a.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
