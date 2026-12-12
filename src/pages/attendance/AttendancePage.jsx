import React, { useEffect, useState, useCallback } from 'react';
import { LogIn, LogOut, Clock, CheckCircle2, XCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { formatISTDate } from '../../utils/formatters';

export default function AttendancePage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('attendance:manage');

  const [records, setRecords] = useState([]);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [istNow, setIstNow] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [corrTarget, setCorrTarget] = useState(null);
  const [corrForm, setCorrForm] = useState({ requestedStatus: 'Present', reason: '' });

  useEffect(() => {
    const tick = () => {
      setIstNow(
        new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          dateStyle: 'medium',
          timeStyle: 'medium',
          hour12: true,
        }).format(new Date())
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    const res = await api.get('/attendance', { params: { month } });
    setRecords(res.data.data || []);
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCheckIn = async () => {
    setErr('');
    setMsg('');
    try {
      await api.post('/attendance/check-in', {});
      setMsg('Checked in successfully (IST recorded).');
      load();
    } catch (e) {
      setErr(e.response?.data?.message || 'Check-in failed');
    }
  };

  const handleCheckOut = async () => {
    setErr('');
    setMsg('');
    try {
      await api.post('/attendance/check-out', {});
      setMsg('Checked out successfully.');
      load();
    } catch (e) {
      setErr(e.response?.data?.message || 'Check-out failed');
    }
  };

  const handleCorrection = async (e) => {
    e.preventDefault();
    await api.post(`/attendance/${corrTarget._id}/correction`, corrForm);
    setCorrTarget(null);
    load();
  };

  const handleReview = async (id, decision) => {
    await api.patch(`/attendance/${id}/correction-review`, { decision });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Attendance Management (IST)</h1>
          <p className="text-sm text-slate-500 flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-gold-600" /> Indian Standard Time: <strong>{istNow}</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleCheckIn} className="fb-btn-primary">
            <LogIn className="h-4 w-4" /> Check In
          </button>
          <button type="button" onClick={handleCheckOut} className="fb-btn-gold">
            <LogOut className="h-4 w-4" /> Check Out
          </button>
        </div>
      </div>

      {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">{msg}</div>}
      {err && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{err}</div>}

      <div className="fb-card p-3 flex items-center gap-3">
        <label className="text-xs font-semibold text-slate-600">Month:</label>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="fb-input w-auto py-1.5" />
      </div>

      <div className="fb-card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Date (IST)</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Employee</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Check In</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Check Out</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Hours</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Correction</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-600">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.length === 0 ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-500">No attendance records for {month}.</td></tr>
            ) : (
              records.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-navy-800">{r.dateKey}</td>
                  <td className="px-4 py-3">{r.employee?.fullName} <span className="text-xs text-slate-400">({r.employee?.employeeId})</span></td>
                  <td className="px-4 py-3 text-xs">
                    {formatISTDate(r.checkInTime, true)}
                    {r.isLate && <span className="ml-1.5 text-rose-600 font-semibold">(Late {r.lateByMinutes}m)</span>}
                  </td>
                  <td className="px-4 py-3 text-xs">{formatISTDate(r.checkOutTime, true)}</td>
                  <td className="px-4 py-3 text-xs">{r.workMinutes ? `${(r.workMinutes / 60).toFixed(1)}h` : '—'}</td>
                  <td className="px-4 py-3"><StatusBadge value={r.status} /></td>
                  <td className="px-4 py-3 text-xs">
                    {r.correctionRequest?.requested ? (
                      <span className="font-semibold text-amber-700">{r.correctionRequest.reviewStatus}</span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button type="button" onClick={() => setCorrTarget(r)} className="text-xs font-semibold text-navy-700 hover:underline">
                      Request Correction
                    </button>
                    {canManage && r.correctionRequest?.reviewStatus === 'pending' && (
                      <>
                        <button type="button" onClick={() => handleReview(r._id, 'approve')} className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-0.5">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button type="button" onClick={() => handleReview(r._id, 'reject')} className="text-xs font-semibold text-rose-600 inline-flex items-center gap-0.5">
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(corrTarget)} onClose={() => setCorrTarget(null)} title={`Request Attendance Correction (${corrTarget?.dateKey})`}>
        <form onSubmit={handleCorrection} className="space-y-3">
          <div>
            <label className="fb-label">Requested Status</label>
            <select value={corrForm.requestedStatus} onChange={(e) => setCorrForm({ ...corrForm, requestedStatus: e.target.value })} className="fb-input">
              <option value="Present">Present</option>
              <option value="Half Day">Half Day</option>
              <option value="Leave">Leave</option>
            </select>
          </div>
          <div>
            <label className="fb-label">Reason *</label>
            <textarea required rows={2} value={corrForm.reason} onChange={(e) => setCorrForm({ ...corrForm, reason: e.target.value })} className="fb-input" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCorrTarget(null)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
