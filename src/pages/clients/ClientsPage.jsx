import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit3, Eye } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EnterpriseTableView from '../../components/common/EnterpriseTableView';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import AddClientModal from '../../components/modules/AddClientModal';
import { formatISTDate } from '../../utils/formatters';

export default function ClientsPage() {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [clients, setClients] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 1 });
  const [perPage, setPerPage] = useState(25);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [loading, setLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ clientName: '', contactPerson: '', mobile: '', email: '', aadhaarNumber: '', pan: '', gstin: '', closedBy: '' });
  const [error, setError] = useState('');

  const load = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await api.get('/clients', {
          params: { page, limit: perPage, search, status: statusFilter, sortBy, sortOrder },
        });
        setClients(res.data.data.items);
        setPagination(res.data.data.pagination);
      } finally {
        setLoading(false);
      }
    },
    [perPage, search, statusFilter, sortBy, sortOrder]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  useEffect(() => {
    api.get('/employees/options').then((r) => setEmployees(r.data.data || [])).catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/clients', form);
      setAddOpen(false);
      navigate(`/clients/${res.data.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create client');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.patch(`/clients/${editTarget._id}`, {
        clientName: form.clientName,
        contactPerson: form.contactPerson,
        email: form.email,
        aadhaarNumber: form.aadhaarNumber,
        pan: form.pan,
        gstin: form.gstin,
        ...(form.closedBy ? { closedBy: form.closedBy } : {}),
      });
      setEditTarget(null);
      load(pagination.page);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update client');
    }
  };

  const columns = [
    {
      key: 'clientName',
      label: 'Client Name',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-gold-400">
            {(r.clientName || 'C').charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold text-navy-900">{r.clientName}</div>
            <div className="text-[11px] text-slate-400">{r.clientId} · {r.contactPerson}</div>
          </div>
        </div>
      ),
    },
    { key: 'email', label: 'Email', render: (r) => <span className="text-xs">{r.email || '—'}</span> },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge value={r.status === 'active' ? 'active' : r.status} />,
    },
    {
      key: 'lastLoginAt',
      label: 'Last Login',
      render: (r) => <span className="text-xs text-slate-500">{r.lastLoginAt ? formatISTDate(r.lastLoginAt, true) : '—'}</span>,
    },
    {
      key: 'joinedAt',
      label: 'Joined Date',
      sortable: true,
      render: (r) => <span className="text-xs">{formatISTDate(r.joinedAt || r.createdAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/clients/${r._id}`)}
            className="rounded p-1.5 text-navy-700 hover:bg-navy-50"
            title="View Profile"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditTarget(r);
              setForm({
                clientName: r.clientName,
                contactPerson: r.contactPerson,
                mobile: r.mobile,
                email: r.email || '',
                aadhaarNumber: r.aadhaarNumber || r.businessDetails?.aadhaar || '',
                pan: r.businessDetails?.pan || '',
                gstin: r.gstin || '',
                closedBy: r.closedBy?._id || r.closedBy || '',
              });
            }}
            className="rounded p-1.5 text-gold-700 hover:bg-gold-50"
            title="Edit Client"
          >
            <Edit3 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        Clients <span className="mx-1">&gt;</span> <span className="font-semibold text-navy-800">List</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-navy-900">Clients</h1>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {pagination.total} records
          </span>
        </div>
        {hasPermission('clients:create') && (
          <button
            type="button"
            onClick={() => {
              setForm({ clientName: '', contactPerson: '', mobile: '', email: '', gstin: '' });
              setAddOpen(true);
            }}
            className="fb-btn-primary"
          >
            <Plus className="h-4 w-4" /> Add Client
          </button>
        )}
      </div>

      <EnterpriseTableView
        columns={columns}
        rows={clients}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search name, email, mobile, GSTIN..."
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        groupByOptions={[{ key: 'status', label: 'Status' }]}
        activeFilterCount={statusFilter ? 1 : 0}
        filterContent={
          <div className="space-y-2 text-xs">
            <label className="fb-label">Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="fb-input py-1 text-xs">
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        }
        onExport={() => downloadBlob('/clients/export/excel', 'fundingbridge-clients.xlsx')}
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
        onPerPageChange={setPerPage}
        onRowClick={(r) => navigate(`/clients/${r._id}`)}
        renderGridCard={(r) => (
          <div onClick={() => navigate(`/clients/${r._id}`)} className="fb-card p-4 space-y-2 cursor-pointer hover:border-gold-500">
            <div className="flex items-center justify-between">
              <span className="font-bold text-navy-900">{r.clientName}</span>
              <StatusBadge value={r.status} />
            </div>
            <div className="text-xs text-slate-500">{r.contactPerson} · {r.email || r.mobile}</div>
            <div className="text-[11px] text-slate-400">Joined {formatISTDate(r.joinedAt || r.createdAt)}</div>
          </div>
        )}
      />

      <AddClientModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        showSaveAndCreate={false}
        onClientSelected={(created) => {
          setAddOpen(false);
          navigate(`/clients/${created._id}`);
        }}
      />

      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title={`Edit Client — ${editTarget?.clientName}`}>
        <form onSubmit={handleEdit} className="space-y-3">
          {error && <div className="rounded bg-rose-50 p-2.5 text-xs text-rose-700">{error}</div>}
          <div><label className="fb-label">Client Name *</label><input required value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} className="fb-input" /></div>
          <div><label className="fb-label">Contact Person *</label><input required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="fb-input" /></div>
          <div><label className="fb-label">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="fb-input" /></div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div><label className="fb-label">Aadhaar Card</label><input value={form.aadhaarNumber} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value.replace(/[^\d\s-]/g, '').slice(0, 14) })} className="fb-input font-mono" placeholder="12-digit Aadhaar" /></div>
            <div><label className="fb-label">PAN Card</label><input value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} className="fb-input font-mono uppercase" placeholder="ABCDE1234F" /></div>
            <div><label className="fb-label">GSTIN</label><input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} className="fb-input font-mono uppercase" /></div>
          </div>
          <div>
            <label className="fb-label">Deal Closed By (Employee)</label>
            <select value={form.closedBy} onChange={(e) => setForm({ ...form, closedBy: e.target.value })} className="fb-input">
              <option value="">Same as Client Owner</option>
              {employees.map((emp) => <option key={emp._id} value={emp._id}>{emp.fullName} ({emp.employeeId})</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditTarget(null)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Update Client</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
