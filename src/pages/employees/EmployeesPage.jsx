import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, KeyRound, GitBranch } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { ROLE_LABELS } from '../../utils/formatters';

export default function EmployeesPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const canManage = hasPermission('employees:manage') || hasPermission('employees:create');

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [pwdTarget, setPwdTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    role: 'SALES_EXECUTIVE',
    designation: 'Funding Executive',
    department: 'MSME Advisory',
    salary: 35000,
    reportingManager: '',
  });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/employees');
      setEmployees(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/employees', {
        ...form,
        reportingManager: form.reportingManager || null,
      });
      setOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add employee');
    }
  };

  const toggleStatus = async (emp) => {
    const next = emp.status === 'active' ? 'inactive' : 'active';
    await api.patch(`/employees/${emp._id}`, { status: next });
    load();
  };

  const handleResetPwd = async (e) => {
    e.preventDefault();
    await api.post(`/employees/${pwdTarget._id}/reset-password`, { newPassword });
    setPwdTarget(null);
    setNewPassword('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Employee Management</h1>
          <p className="text-sm text-slate-500">Manage team roles, reporting managers, commission structures, and account access.</p>
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => navigate('/hierarchy')} className="fb-btn-secondary">
              <GitBranch className="h-4 w-4" /> Hierarchy & Permissions
            </button>
            <button type="button" onClick={() => setOpen(true)} className="fb-btn-primary">
              <Plus className="h-4 w-4" /> Add Employee
            </button>
          </div>
        )}
      </div>

      <div className="fb-card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Emp ID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Name & Email</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Role</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Designation</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Manager</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Status</th>
              {canManage && <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-600">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="p-8 text-center text-slate-500">Loading employees...</td></tr>
            ) : (
              employees.map((e) => (
                <tr key={e._id} className="hover:bg-slate-50 cursor-pointer" onClick={() => navigate(`/employees/${e._id}`)}>
                  <td className="px-4 py-3 font-semibold text-navy-800">{e.employeeId}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy-900">{e.fullName}</div>
                    <div className="text-xs text-slate-500">{e.email} · {e.mobile}</div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-navy-700">{ROLE_LABELS[e.role] || e.role}</td>
                  <td className="px-4 py-3 text-xs">{e.designation}</td>
                  <td className="px-4 py-3 text-xs">{e.reportingManager?.fullName || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge value={e.status} /></td>
                  {canManage && (
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap" onClick={(ev) => ev.stopPropagation()}>
                      {(isSuperAdmin || e.role === 'SALES_EXECUTIVE') && e._id !== user?._id ? (
                        <>
                          <button type="button" onClick={() => toggleStatus(e)} className="text-xs font-semibold text-navy-700 hover:underline">
                            {e.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                          <button type="button" onClick={() => setPwdTarget(e)} className="text-xs font-semibold text-gold-700 hover:underline inline-flex items-center gap-1">
                            <KeyRound className="h-3.5 w-3.5" /> Reset Pwd
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] text-slate-400">Protected</span>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create New Employee">
        <form onSubmit={handleCreate} className="space-y-3">
          {error && <div className="rounded bg-rose-50 p-2.5 text-xs text-rose-700">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="fb-label">Full Name *</label><input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">Corporate Email *</label><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">Mobile *</label><input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">Initial Password (min 8 chars) *</label><input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="fb-input" /></div>
            <div>
              <label className="fb-label">Role *</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="fb-input">
                <option value="SALES_EXECUTIVE">Sales Executive</option>
                {isSuperAdmin && (
                  <>
                    <option value="SALES_MANAGER">Sales Manager</option>
                    <option value="ADMIN">Admin</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="fb-label">Reporting Manager</label>
              <select value={form.reportingManager} onChange={(e) => setForm({ ...form, reportingManager: e.target.value })} className="fb-input">
                <option value="">None</option>
                {employees.map((m) => <option key={m._id} value={m._id}>{m.fullName} ({m.role})</option>)}
              </select>
            </div>
            <div><label className="fb-label">Designation</label><input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">Monthly Salary (INR)</label><input type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} className="fb-input" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Create Employee</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(pwdTarget)} onClose={() => setPwdTarget(null)} title={`Reset Password — ${pwdTarget?.fullName}`}>
        <form onSubmit={handleResetPwd} className="space-y-3">
          <div>
            <label className="fb-label">New Password (min 8 chars)</label>
            <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="fb-input" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPwdTarget(null)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-gold">Update Password</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
