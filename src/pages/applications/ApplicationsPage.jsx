import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Copy, Check, MoreVertical, Eye, Upload, Trash2 } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EnterpriseTableView from '../../components/common/EnterpriseTableView';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SearchableServiceSelect from '../../components/common/SearchableServiceSelect';
import MultiSchemeSelect from '../../components/common/MultiSchemeSelect';
import { FintechPageTransition } from '../../components/common/MotionPrimitives';
import { formatINR, formatISTDate, APPLICATION_STATUSES } from '../../utils/formatters';

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [apps, setApps] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 1 });
  const [perPage, setPerPage] = useState(25);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [verifFilter, setVerifFilter] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [loading, setLoading] = useState(true);

  const [copiedId, setCopiedId] = useState('');
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [open, setOpen] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [form, setForm] = useState({
    clientId: '',
    serviceId: '',
    schemeName: '',
    schemes: [],
    applicationTitle: '',
    applicationDescription: '',
    fundingRequired: 0,
    agreedAmount: '',
    paymentTerm: 'Term 1',
  });

  const load = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await api.get('/applications', {
          params: {
            page,
            limit: perPage,
            search,
            status: statusFilter,
            paymentStatus: paymentFilter,
            verificationStatus: verifFilter,
            sortBy,
            sortOrder,
          },
        });
        setApps(res.data.data.items);
        setPagination(res.data.data.pagination);
      } finally {
        setLoading(false);
      }
    },
    [perPage, search, statusFilter, paymentFilter, verifFilter, sortBy, sortOrder]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  useEffect(() => {
    api.get('/clients', { params: { limit: 100 } }).then((r) => setClients(r.data.data.items || [])).catch(() => {});
    api.get('/services').then((r) => setServices(r.data.data || [])).catch(() => {});
  }, []);

  const handleCopy = (e, text) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(''), 1500);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormErr('');
    try {
      const res = await api.post('/applications', {
        ...form,
        ...(form.agreedAmount ? { agreedAmount: Number(form.agreedAmount) } : {}),
      });
      setOpen(false);
      navigate(`/applications/${res.data.data._id}`);
    } catch (err) {
      setFormErr(err.response?.data?.message || 'Unable to create application');
    }
  };

  const handleDeleteApp = async () => {
    if (!deleteTarget) return;
    await api.delete(`/applications/${deleteTarget._id}`);
    setDeleteTarget(null);
    load(pagination.page);
  };

  const activeFilters = [statusFilter, paymentFilter, verifFilter].filter(Boolean).length;

  const columns = [
    {
      key: 'applicationId',
      label: 'Application #',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-bold text-navy-900">
            {r.applicationId}
          </span>
          <button
            type="button"
            onClick={(e) => handleCopy(e, r.applicationId)}
            className="text-slate-400 hover:text-navy-800"
            title="Copy Application ID"
          >
            {copiedId === r.applicationId ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      ),
    },
    {
      key: 'clientName',
      label: 'Company',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-bold text-navy-900 uppercase text-xs">{r.clientName}</div>
          <div className="text-xs text-slate-500">{r.contactPerson || r.client?.contactPerson || '—'}</div>
        </div>
      ),
    },
    {
      key: 'serviceName',
      label: 'Service',
      render: (r) => (
        <span
          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
          style={{ backgroundColor: r.service?.color || r.serviceColor || '#0F2547' }}
        >
          {r.serviceName}
        </span>
      ),
    },
    {
      key: 'applicationDate',
      label: 'Date of Application',
      sortable: true,
      render: (r) => <span className="text-xs">{formatISTDate(r.applicationDate)}</span>,
    },
    {
      key: 'paymentTerm',
      label: 'Payment Term',
      render: (r) => (
        <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
          {r.paymentTerm || 'Term 1'}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      label: 'Payment',
      render: (r) => <StatusBadge value={r.paymentStatus || 'Pending'} />,
    },
    {
      key: 'verificationStatus',
      label: 'Verification',
      render: (r) => <StatusBadge value={r.verificationStatus || 'Not Submitted'} />,
    },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/applications/${r._id}`)}
            className="rounded p-1.5 text-navy-700 hover:bg-navy-50"
            title="View Application"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/verification-queue?applicationId=${r._id}`)}
            className="rounded p-1.5 text-gold-700 hover:bg-gold-50"
            title="Submit Payment Proof"
          >
            <Upload className="h-4 w-4" />
          </button>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
              className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
              title="Delete Application (Super Admin)"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <FintechPageTransition className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-ink-primary">Applications Directory</h1>
          <span className="rounded-full bg-gold-500/15 border border-gold-500/30 px-2.5 py-0.5 text-xs font-semibold text-gold-400 tabular-nums">
            {pagination.total} records
          </span>
        </div>
        <button type="button" onClick={() => navigate('/applications/create')} className="fb-btn-gold">
          <Plus className="h-4 w-4" /> New Application
        </button>
      </div>

      <EnterpriseTableView
        columns={columns}
        rows={apps}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search application #, company, service..."
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        groupByOptions={[
          { key: 'serviceName', label: 'Service' },
          { key: 'paymentStatus', label: 'Payment Status' },
          { key: 'verificationStatus', label: 'Verification Status' },
          { key: 'currentStatus', label: 'Stage' },
        ]}
        activeFilterCount={activeFilters}
        filterContent={
          <div className="space-y-2.5 text-xs">
            <div>
              <label className="fb-label">Payment Status</label>
              <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className="fb-input py-1 text-xs">
                <option value="">All</option>
                <option value="Pending">Pending</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div>
              <label className="fb-label">Verification Status</label>
              <select value={verifFilter} onChange={(e) => setVerifFilter(e.target.value)} className="fb-input py-1 text-xs">
                <option value="">All</option>
                <option value="Not Submitted">Not Submitted</option>
                <option value="Pending Verification">Pending Verification</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="Additional Proof Required">Additional Proof Required</option>
              </select>
            </div>
            <div>
              <label className="fb-label">Application Stage</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="fb-input py-1 text-xs">
                <option value="">All 15 Stages</option>
                {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {activeFilters > 0 && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('');
                  setPaymentFilter('');
                  setVerifFilter('');
                }}
                className="text-xs font-semibold text-rose-600 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        }
        onExport={() => downloadBlob('/applications/export/excel', 'fundingbridge-applications.xlsx')}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={(key) => {
          if (sortBy === key) setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
          else {
            setSortBy(key);
            setSortOrder('asc');
          }
        }}
        pagination={pagination}
        onPageChange={load}
        perPage={perPage}
        onPerPageChange={(n) => setPerPage(n)}
        onRowClick={(r) => navigate(`/applications/${r._id}`)}
        renderGridCard={(r) => (
          <div
            onClick={() => navigate(`/applications/${r._id}`)}
            className="fb-card p-4 hover:border-gold-500 transition cursor-pointer space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-navy-800">{r.applicationId}</span>
              <StatusBadge value={r.verificationStatus || 'Not Submitted'} />
            </div>
            <div>
              <div className="font-bold text-navy-900">{r.clientName}</div>
              <div className="text-xs text-slate-500">{r.applicationTitle}</div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                style={{ backgroundColor: r.service?.color || r.serviceColor || '#0F2547' }}
              >
                {r.serviceName}
              </span>
              <StatusBadge value={r.paymentStatus || 'Pending'} />
            </div>
          </div>
        )}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Create New Application">
        <form onSubmit={handleCreate} className="space-y-3">
          {formErr && <div className="rounded bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">{formErr}</div>}
          <div>
            <label className="fb-label">Authorized Client *</label>
            <select required value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="fb-input">
              <option value="">Select Client</option>
              {clients.map((c) => <option key={c._id} value={c._id}>{c.clientId} — {c.clientName}</option>)}
            </select>
          </div>
          <div>
            <label className="fb-label">Service *</label>
            <SearchableServiceSelect
              services={services.filter((s) => s.isActive !== false)}
              value={form.serviceId}
              onChange={(sid, svc) =>
                setForm({
                  ...form,
                  serviceId: sid,
                  agreedAmount: svc ? Math.round((svc.sellingPrice ?? svc.basePrice ?? 0) * (1 + (svc.gstPercent || 18) / 100)) : '',
                })
              }
              placeholder="Search & select active service..."
            />
          </div>
          <div><label className="fb-label">Application Title *</label><input required value={form.applicationTitle} onChange={(e) => setForm({ ...form, applicationTitle: e.target.value })} className="fb-input" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="fb-label">Schemes (Select Multiple)</label>
              <MultiSchemeSelect
                services={services}
                value={form.schemes}
                onChange={(arr) => setForm({ ...form, schemes: arr, schemeName: arr.join(', ') })}
              />
            </div>
            <div>
              <label className="fb-label">Payment Term</label>
              <select value={form.paymentTerm} onChange={(e) => setForm({ ...form, paymentTerm: e.target.value })} className="fb-input">
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Full Payment">Full Payment</option>
              </select>
            </div>
            <div><label className="fb-label">Agreed Fee (Incl. GST)</label><input type="number" value={form.agreedAmount} onChange={(e) => setForm({ ...form, agreedAmount: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">Funding Required (INR)</label><input type="number" value={form.fundingRequired} onChange={(e) => setForm({ ...form, fundingRequired: e.target.value })} className="fb-input" /></div>
          </div>
          <div><label className="fb-label">Description</label><textarea rows={2} value={form.applicationDescription} onChange={(e) => setForm({ ...form, applicationDescription: e.target.value })} className="fb-input" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Create Application</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteApp}
        title="Delete Application"
        message={`Permanently delete application ${deleteTarget?.applicationId} (${deleteTarget?.clientName})? Any unpaid linked proforma invoice will also be cleaned up.`}
        confirmLabel="Delete Application"
      />
    </FintechPageTransition>
  );
}
