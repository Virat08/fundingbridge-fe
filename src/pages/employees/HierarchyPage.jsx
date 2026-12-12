import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  ShieldCheck,
  Users,
  GitBranch,
  History,
  Sliders,
  Lock,
  CheckCircle2,
  XCircle,
  UserCog,
  Crown,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import AnimatedBrandBackdrop from '../../components/common/AnimatedBrandBackdrop';
import { ROLE_LABELS, formatISTDate } from '../../utils/formatters';

export default function HierarchyPage() {
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  const [data, setData] = useState({ users: [], roles: [], permissions: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('tree');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Reassign modal
  const [editUser, setEditUser] = useState(null);
  const [reassignForm, setReassignForm] = useState({ reportingManager: '', role: '', status: 'active' });
  const [savingReassign, setSavingReassign] = useState(false);

  // User permissions modal
  const [permUser, setPermUser] = useState(null);
  const [customPerms, setCustomPerms] = useState([]);
  const [deniedPerms, setDeniedPerms] = useState([]);
  const [savingUserPerms, setSavingUserPerms] = useState(false);

  // Login history modal
  const [historyUser, setHistoryUser] = useState(null);

  // Role permissions saving
  const [savingRoleId, setSavingRoleId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/hierarchy');
      setData(res.data.data || { users: [], roles: [], permissions: [] });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load hierarchy data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const users = data.users || [];
  const roles = data.roles || [];
  const permissions = data.permissions || [];

  const superAdmins = useMemo(() => users.filter((u) => u.role === 'SUPER_ADMIN'), [users]);
  const admins = useMemo(() => users.filter((u) => u.role === 'ADMIN'), [users]);
  const executives = useMemo(
    () => users.filter((u) => u.role === 'SALES_EXECUTIVE' || u.role === 'SALES_MANAGER'),
    [users]
  );

  const groupedPermissions = useMemo(() => {
    const groups = {};
    permissions.forEach((p) => {
      const mod = p.module || 'General';
      if (!groups[mod]) groups[mod] = [];
      groups[mod].push(p);
    });
    return Object.entries(groups);
  }, [permissions]);

  const openReassign = (u) => {
    setEditUser(u);
    setReassignForm({
      reportingManager: u.reportingManager?._id || u.reportingManager || '',
      role: u.role,
      status: u.status || 'active',
    });
  };

  const handleSaveReassign = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    setSavingReassign(true);
    setError('');
    try {
      await api.patch('/hierarchy/reassign', {
        userId: editUser._id,
        reportingManager: reassignForm.reportingManager || null,
        role: reassignForm.role,
        status: reassignForm.status,
      });
      setNotice(`Updated hierarchy and status for ${editUser.fullName}`);
      setEditUser(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update hierarchy');
    } finally {
      setSavingReassign(false);
    }
  };

  const openUserPermissions = (u) => {
    setPermUser(u);
    setCustomPerms(u.customPermissions || []);
    setDeniedPerms(u.deniedPermissions || []);
  };

  const toggleCustomPerm = (key) => {
    setDeniedPerms((prev) => prev.filter((k) => k !== key));
    setCustomPerms((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const toggleDeniedPerm = (key) => {
    setCustomPerms((prev) => prev.filter((k) => k !== key));
    setDeniedPerms((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleSaveUserPerms = async () => {
    if (!permUser) return;
    setSavingUserPerms(true);
    setError('');
    try {
      await api.patch(`/hierarchy/user-permissions/${permUser._id}`, {
        customPermissions: customPerms,
        deniedPermissions: deniedPerms,
      });
      setNotice(`Updated granular permissions for ${permUser.fullName}`);
      setPermUser(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user permissions');
    } finally {
      setSavingUserPerms(false);
    }
  };

  const toggleRolePermission = async (roleObj, permKey) => {
    if (!isSuperAdmin || roleObj.name === 'SUPER_ADMIN') return;
    const current = roleObj.permissions || [];
    const next = current.includes(permKey)
      ? current.filter((p) => p !== permKey)
      : [...current, permKey];
    setSavingRoleId(roleObj._id);
    setError('');
    try {
      await api.patch(`/settings/roles/${roleObj._id}`, { permissions: next });
      setData((prev) => ({
        ...prev,
        roles: prev.roles.map((r) => (r._id === roleObj._id ? { ...r, permissions: next } : r)),
      }));
      setNotice(`Updated ${ROLE_LABELS[roleObj.name] || roleObj.name} permission matrix`);
    } catch (err) {
      setError(err.response?.data?.message || 'Permission change rejected');
    } finally {
      setSavingRoleId('');
    }
  };

  const renderUserCard = (u, tierBadge) => {
    const isRoot = u.role === 'SUPER_ADMIN';
    return (
      <div
        key={u._id}
        className="fb-card p-4 flex flex-col justify-between gap-3 border-slate-200/90 hover:border-navy-300 transition"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-navy-900 text-sm">{u.fullName}</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-navy-50 text-navy-700 border border-navy-200">
                {u.employeeId}
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{u.email}</div>
            <div className="text-xs text-slate-500">{u.designation || ROLE_LABELS[u.role]}</div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <StatusBadge value={u.status || 'active'} />
            {tierBadge}
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 flex items-center justify-between gap-2">
          <span>
            Reports to:{' '}
            <strong className="text-navy-800">
              {u.reportingManager?.fullName || (isRoot ? 'Root Authority' : 'Unassigned')}
            </strong>
          </span>
          <span className="text-[11px] text-slate-500">
            {(u.effectivePermissions || []).length} perms
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setHistoryUser(u)}
            className="text-xs font-medium text-navy-700 hover:text-navy-900 inline-flex items-center gap-1"
          >
            <History className="h-3.5 w-3.5" /> Login History ({(u.loginHistory || []).length})
          </button>

          {isSuperAdmin && !isRoot && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openUserPermissions(u)}
                className="text-xs font-semibold text-gold-700 hover:underline inline-flex items-center gap-1"
              >
                <Sliders className="h-3.5 w-3.5" /> Permissions
              </button>
              <button
                type="button"
                onClick={() => openReassign(u)}
                className="text-xs font-semibold text-navy-700 hover:underline inline-flex items-center gap-1"
              >
                <UserCog className="h-3.5 w-3.5" /> Reassign
              </button>
            </div>
          )}

          {isRoot && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-700">
              <Lock className="h-3 w-3" /> Protected Root
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 fb-animate-enter">
      {/* Animated Hero Banner */}
      <div className="fb-card relative overflow-hidden p-5 sm:p-6 bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900 text-white border-none shadow-md">
        <AnimatedBrandBackdrop variant="hero" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-gold-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Organizational Governance
            </div>
            <h1 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight">
              Role Hierarchy & Permission Engine
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-navy-200 max-w-2xl">
              Strict 3-tier access model: Super Admin (Root Authority) → Admin (Operational Scope) → Sales Executive (Ownership-Filtered).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('tree')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                tab === 'tree'
                  ? 'bg-gold-500 text-navy-950 shadow-sm'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <GitBranch className="h-4 w-4" /> Organization Hierarchy
            </button>
            <button
              type="button"
              onClick={() => setTab('matrix')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                tab === 'matrix'
                  ? 'bg-gold-500 text-navy-950 shadow-sm'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Sliders className="h-4 w-4" /> Role Permission Matrix
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Tier Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="fb-card p-4 border-l-4 border-l-gold-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Level 1 · Super Admin
            </span>
            <Crown className="h-4 w-4 text-gold-600" />
          </div>
          <div className="mt-1 text-2xl font-bold text-navy-900">{superAdmins.length}</div>
          <div className="text-xs text-slate-500 mt-0.5">Unrestricted root authority</div>
        </div>
        <div className="fb-card p-4 border-l-4 border-l-navy-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Level 2 · Admins
            </span>
            <ShieldCheck className="h-4 w-4 text-navy-700" />
          </div>
          <div className="mt-1 text-2xl font-bold text-navy-900">{admins.length}</div>
          <div className="text-xs text-slate-500 mt-0.5">Operational managers under Super Admin</div>
        </div>
        <div className="fb-card p-4 border-l-4 border-l-sky-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Level 3 · Sales Executives
            </span>
            <Users className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-1 text-2xl font-bold text-navy-900">{executives.length}</div>
          <div className="text-xs text-slate-500 mt-0.5">Ownership-restricted field workspace</div>
        </div>
      </div>

      {loading ? (
        <div className="fb-card p-10 text-center text-slate-500">Loading hierarchy and permissions...</div>
      ) : tab === 'tree' ? (
        <div className="space-y-6">
          {/* Level 1 */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-navy-800 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-gold-500" /> Level 1 — Super Admin (Root Authority)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {superAdmins.map((u) =>
                renderUserCard(
                  u,
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gold-100 text-gold-800">
                    LEVEL 1
                  </span>
                )
              )}
            </div>
          </section>

          {/* Level 2 */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-navy-800 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-navy-700" /> Level 2 — Admins (Delegated Operational Teams)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {admins.length === 0 ? (
                <div className="fb-card p-6 text-sm text-slate-500 col-span-full">No Admin accounts configured yet.</div>
              ) : (
                admins.map((u) => {
                  const teamCount = executives.filter(
                    (e) => String(e.reportingManager?._id || e.reportingManager) === String(u._id)
                  ).length;
                  return renderUserCard(
                    u,
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-navy-100 text-navy-800">
                      LEVEL 2 · {teamCount} team
                    </span>
                  );
                })
              )}
            </div>
          </section>

          {/* Level 3 */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-navy-800 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Level 3 — Sales Executives
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {executives.map((u) =>
                renderUserCard(
                  u,
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                    {ROLE_LABELS[u.role] || u.role}
                  </span>
                )
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="fb-card overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
            <div>
              <h2 className="text-sm font-bold text-navy-900">Hierarchical Role Permission Matrix</h2>
              <p className="text-xs text-slate-500">
                {isSuperAdmin
                  ? 'Toggle delegated capabilities for Admin and Sales Executive roles. Super Admin root permissions are locked.'
                  : 'Read-only view. Only Super Admin can modify role permission templates.'}
              </p>
            </div>
            {savingRoleId && <span className="text-xs font-semibold text-gold-700">Saving change...</span>}
          </div>

          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Module / Permission</th>
                {roles.map((r) => (
                  <th key={r._id} className="px-4 py-3 text-center text-xs font-semibold uppercase text-slate-600">
                    {ROLE_LABELS[r.name] || r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groupedPermissions.map(([mod, perms]) => (
                <React.Fragment key={mod}>
                  <tr className="bg-navy-50/40">
                    <td colSpan={roles.length + 1} className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-navy-800">
                      {mod}
                    </td>
                  </tr>
                  {perms.map((p) => (
                    <tr key={p.key} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-navy-900 text-xs">{p.label || p.key}</div>
                        <div className="text-[11px] font-mono text-slate-400">{p.key}</div>
                      </td>
                      {roles.map((r) => {
                        const enabled = (r.permissions || []).includes(p.key);
                        const locked = !isSuperAdmin || r.name === 'SUPER_ADMIN';
                        return (
                          <td key={`${r._id}-${p.key}`} className="px-4 py-2.5 text-center">
                            <button
                              type="button"
                              disabled={locked || savingRoleId === r._id}
                              onClick={() => toggleRolePermission(r, p.key)}
                              className={`inline-flex items-center justify-center h-7 w-12 rounded-full text-xs font-semibold transition ${
                                enabled
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              } ${locked ? 'opacity-70 cursor-not-allowed' : 'hover:scale-105 cursor-pointer'}`}
                              title={locked ? 'Protected / Read-only' : 'Toggle permission'}
                            >
                              {enabled ? 'ON' : 'OFF'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reassign Hierarchy & Status Modal */}
      <Modal
        open={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        title={`Manage Hierarchy — ${editUser?.fullName || ''}`}
      >
        <form onSubmit={handleSaveReassign} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Role</label>
              <select
                value={reassignForm.role}
                onChange={(e) => setReassignForm({ ...reassignForm, role: e.target.value })}
                className="fb-input"
              >
                <option value="ADMIN">Admin (Level 2)</option>
                <option value="SALES_EXECUTIVE">Sales Executive (Level 3)</option>
                <option value="SALES_MANAGER">Sales Manager</option>
              </select>
            </div>
            <div>
              <label className="fb-label">Account Status</label>
              <select
                value={reassignForm.status}
                onChange={(e) => setReassignForm({ ...reassignForm, status: e.target.value })}
                className="fb-input"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div>
            <label className="fb-label">Reporting Manager (Parent Authority)</label>
            <select
              value={reassignForm.reportingManager}
              onChange={(e) => setReassignForm({ ...reassignForm, reportingManager: e.target.value })}
              className="fb-input"
            >
              <option value="">Super Admin / Top-level</option>
              {users
                .filter((candidate) => candidate._id !== editUser?._id && candidate.role !== 'SALES_EXECUTIVE')
                .map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.fullName} ({ROLE_LABELS[m.role] || m.role})
                  </option>
                ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditUser(null)} className="fb-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingReassign} className="fb-btn-primary">
              {savingReassign ? 'Saving...' : 'Save Hierarchy'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Granular User Permissions Modal */}
      <Modal
        open={Boolean(permUser)}
        onClose={() => setPermUser(null)}
        title={`Employee Permission Overrides — ${permUser?.fullName || ''}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Grant extra delegated permissions or explicitly revoke inherited role permissions for{' '}
            <strong>{permUser?.fullName}</strong> ({ROLE_LABELS[permUser?.role] || permUser?.role}). Role ceilings are automatically enforced by the backend.
          </p>

          <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
            {permissions.map((p) => {
              const isCustom = customPerms.includes(p.key);
              const isDenied = deniedPerms.includes(p.key);
              const isEffective = (permUser?.effectivePermissions || []).includes(p.key);
              return (
                <div key={p.key} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-navy-900">{p.label || p.key}</div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {p.module} · {p.key}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        isEffective ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      Currently {isEffective ? 'Allowed' : 'Restricted'}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleCustomPerm(p.key)}
                      className={`px-2.5 py-1 rounded-md border font-semibold ${
                        isCustom
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      + Allow
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleDeniedPerm(p.key)}
                      className={`px-2.5 py-1 rounded-md border font-semibold ${
                        isDenied
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      - Deny
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPermUser(null)} className="fb-btn-secondary">
              Cancel
            </button>
            <button type="button" disabled={savingUserPerms} onClick={handleSaveUserPerms} className="fb-btn-primary">
              {savingUserPerms ? 'Saving...' : 'Save Overrides'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Login History Modal */}
      <Modal
        open={Boolean(historyUser)}
        onClose={() => setHistoryUser(null)}
        title={`Login History — ${historyUser?.fullName || ''}`}
      >
        <div className="space-y-3">
          {(historyUser?.loginHistory || []).length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No recent login sessions recorded for this account yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {(historyUser?.loginHistory || []).map((item, idx) => (
                <div key={idx} className="px-4 py-3 flex items-start justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    {item.success ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <div className="font-semibold text-navy-900">
                        {item.success ? 'Successful Login' : 'Failed Login Attempt'}
                      </div>
                      <div className="text-slate-500 mt-0.5 break-all">
                        IP: {item.ipAddress || 'unknown'} · {item.userAgent || 'Browser session'}
                      </div>
                    </div>
                  </div>
                  <span className="text-slate-500 whitespace-nowrap">{formatISTDate(item.loginAt, true)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
