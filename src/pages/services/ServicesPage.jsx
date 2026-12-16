import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Plus, Edit3, Eye, Upload, Download, CheckCircle2, AlertCircle, Search, X } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EnterpriseTableView from '../../components/common/EnterpriseTableView';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { formatINR } from '../../utils/formatters';

const CATEGORIES = [
  'Business Registration',
  'Government Registrations',
  'Funding and Government Schemes',
  'Digital Services',
  'Consultancy & Advisory',
  'Certifications & Compliance',
];

export default function ServicesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('services:manage');

  const [services, setServices] = useState([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [loading, setLoading] = useState(true);

  const [viewTarget, setViewTarget] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    category: 'Consultancy & Advisory',
    description: '',
    sellingPrice: '',
    gstPercent: 18,
    serviceDeduction: '',
    maxDiscountPercent: 15,
    color: '#0F2547',
    eligibilityInfo: '',
    commissionType: 'percentage',
    commissionValue: 8,
    isActive: true,
  });

  // CSV Import state
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvResult, setCsvResult] = useState(null);
  const [csvErr, setCsvErr] = useState('');
  const [importing, setImporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/services', { params: canManage ? {} : { activeOnly: 'true' } });
      setServices(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return services.filter((s) => {
      if (catFilter && s.category !== catFilter) return false;
      if (statusFilter === 'active' && !s.isActive) return false;
      if (statusFilter === 'inactive' && s.isActive) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!s.name.toLowerCase().includes(q) && !s.code.toLowerCase().includes(q) && !(s.category || '').toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [services, catFilter, statusFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      code: '',
      name: '',
      category: 'Consultancy & Advisory',
      description: '',
      sellingPrice: '',
      gstPercent: 18,
      serviceDeduction: '',
      maxDiscountPercent: 15,
      color: '#0F2547',
      eligibilityInfo: '',
      commissionType: 'percentage',
      commissionValue: 8,
      isActive: true,
    });
    setEditOpen(true);
  };

  const openEdit = (svc) => {
    setEditing(svc);
    setForm({
      code: svc.code,
      name: svc.name,
      category: svc.category || 'Consultancy & Advisory',
      description: svc.description || '',
      sellingPrice: svc.sellingPrice !== null && svc.sellingPrice !== undefined ? String(svc.sellingPrice) : '',
      gstPercent: svc.gstPercent ?? 18,
      serviceDeduction: svc.serviceDeduction !== null && svc.serviceDeduction !== undefined ? String(svc.serviceDeduction) : '',
      maxDiscountPercent: svc.maxDiscountPercent ?? 15,
      color: svc.color || '#0F2547',
      eligibilityInfo: svc.eligibilityInfo || '',
      commissionType: svc.commissionRule?.type || 'percentage',
      commissionValue: svc.commissionRule?.value ?? 5,
      isActive: svc.isActive,
    });
    setEditOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      code: form.code,
      name: form.name,
      category: form.category,
      description: form.description,
      sellingPrice: form.sellingPrice === '' ? null : Number(form.sellingPrice),
      basePrice: form.sellingPrice === '' ? null : Number(form.sellingPrice),
      gstPercent: Number(form.gstPercent),
      serviceDeduction: form.serviceDeduction === '' ? null : Number(form.serviceDeduction),
      maxDiscountPercent: Number(form.maxDiscountPercent),
      color: form.color,
      eligibilityInfo: form.eligibilityInfo,
      commissionRule: { type: form.commissionType, value: Number(form.commissionValue) },
      isActive: form.isActive,
    };
    if (editing) await api.patch(`/services/${editing._id}`, payload);
    else await api.post('/services', payload);
    setEditOpen(false);
    load();
  };

  const handleCsvImport = async (e) => {
    e.preventDefault();
    if (!csvFile) return;
    setCsvErr('');
    setCsvResult(null);
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append('file', csvFile);
      const res = await api.post('/services/import/csv', fd);
      setCsvResult(res.data.data);
      load();
    } catch (err) {
      setCsvErr(err.response?.data?.message || 'CSV import failed');
    } finally {
      setImporting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Service Name',
      sortable: true,
      render: (r) => (
        <span
          className="inline-flex items-center rounded-full px-3 py-1 text-xs font-bold text-white shadow-2xs"
          style={{ backgroundColor: r.color || '#0F2547' }}
        >
          {r.name}
        </span>
      ),
    },
    {
      key: 'sellingPrice',
      label: 'Selling Price',
      sortable: true,
      render: (r) =>
        r.sellingPrice !== null && r.sellingPrice !== undefined ? (
          <span className="font-bold text-navy-900">{formatINR(r.sellingPrice)}</span>
        ) : (
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
            Not configured
          </span>
        ),
    },
    {
      key: 'serviceDeduction',
      label: 'Deduction',
      sortable: true,
      render: (r) =>
        r.serviceDeduction !== null && r.serviceDeduction !== undefined ? (
          <span className="font-semibold text-navy-900">{formatINR(r.serviceDeduction)}</span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      key: 'gstPercent',
      label: 'GST',
      render: (r) => <span className="text-xs font-semibold text-slate-700">{r.gstPercent ?? 18}%</span>,
    },
    {
      key: 'color',
      label: 'Colour',
      render: (r) => (
        <div className="flex items-center gap-2">
          <span className="h-5 w-5 rounded border border-slate-200 shadow-2xs" style={{ backgroundColor: r.color || '#0F2547' }} />
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">{r.color || '#0F2547'}</span>
        </div>
      ),
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (r) => <StatusBadge value={r.isActive ? 'active' : 'Rejected'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => setViewTarget(r)} className="rounded p-1.5 text-navy-700 hover:bg-navy-50" title="View Details">
            <Eye className="h-4 w-4" />
          </button>
          {canManage && (
            <button type="button" onClick={() => openEdit(r)} className="rounded p-1.5 text-gold-700 hover:bg-gold-50" title="Edit Pricing / Deduction">
              <Edit3 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        Services <span className="mx-1">&gt;</span> <span className="font-semibold text-navy-800">List</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-navy-900">Services</h1>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {filtered.length} records
          </span>
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => { setCsvResult(null); setCsvErr(''); setCsvOpen(true); }} className="fb-btn-secondary text-xs">
              <Upload className="h-3.5 w-3.5" /> Import CSV
            </button>
            <button type="button" onClick={() => downloadBlob('/services/export/csv', 'fundingbridge-services.csv')} className="fb-btn-secondary text-xs">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
            <button type="button" onClick={openCreate} className="fb-btn-primary text-xs">
              <Plus className="h-4 w-4" /> Add Service
            </button>
          </div>
        )}
      </div>

      {/* Prominent Service Search Bar & Category Quick Filter */}
      <div className="fb-card p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services by name, scheme, code, or category..."
            className="fb-input pl-9 pr-8 py-2 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              title="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="fb-input w-full sm:w-64 py-2 text-xs"
        >
          <option value="">All Service Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <EnterpriseTableView
        columns={columns}
        rows={filtered}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search service name, code, category..."
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        groupByOptions={[
          { key: 'category', label: 'Category' },
          { key: 'status', label: 'Status', getValue: (r) => (r.isActive ? 'Active' : 'Inactive') },
        ]}
        activeFilterCount={[catFilter, statusFilter].filter(Boolean).length}
        filterContent={
          <div className="space-y-2.5 text-xs">
            <div>
              <label className="fb-label">Category</label>
              <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="fb-input py-1 text-xs">
                <option value="">All Categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="fb-label">Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="fb-input py-1 text-xs">
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        }
        onRowClick={(r) => setViewTarget(r)}
        renderGridCard={(r) => (
          <div onClick={() => setViewTarget(r)} className="fb-card p-4 space-y-2.5 cursor-pointer hover:border-gold-500">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white truncate" style={{ backgroundColor: r.color || '#0F2547' }}>
                {r.name}
              </span>
              <StatusBadge value={r.isActive ? 'active' : 'Rejected'} />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span>Price: <strong>{r.sellingPrice !== null && r.sellingPrice !== undefined ? formatINR(r.sellingPrice) : 'Not configured'}</strong></span>
              <span>Ded: <strong>{r.serviceDeduction !== null && r.serviceDeduction !== undefined ? formatINR(r.serviceDeduction) : '—'}</strong></span>
            </div>
          </div>
        )}
      />

      {/* View Service Details Modal */}
      <Modal open={Boolean(viewTarget)} onClose={() => setViewTarget(null)} title={viewTarget?.name || 'Service Details'}>
        {viewTarget && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="rounded-full px-3 py-1 text-xs font-bold text-white" style={{ backgroundColor: viewTarget.color || '#0F2547' }}>
                {viewTarget.category}
              </span>
              <span className="font-mono text-xs text-slate-500">{viewTarget.code}</span>
            </div>
            {viewTarget.description && <p className="text-xs text-slate-600 leading-relaxed">{viewTarget.description}</p>}
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 border border-slate-200 text-xs">
              <div>
                <div className="text-slate-400">Selling Price</div>
                <div className="font-bold text-navy-900 text-base">
                  {viewTarget.sellingPrice !== null && viewTarget.sellingPrice !== undefined
                    ? formatINR(viewTarget.sellingPrice)
                    : 'Not configured'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Applicable GST</div>
                <div className="font-bold text-navy-900 text-base">{viewTarget.gstPercent ?? 18}%</div>
              </div>
              <div>
                <div className="text-slate-400">Deduction Amount</div>
                <div className="font-bold text-rose-700">
                  {viewTarget.serviceDeduction !== null && viewTarget.serviceDeduction !== undefined
                    ? formatINR(viewTarget.serviceDeduction)
                    : 'Not specified'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Max Executive Discount</div>
                <div className="font-bold text-gold-700">{viewTarget.maxDiscountPercent ?? 15}%</div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Admin Edit / Create Service Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title={editing ? `Configure ${editing.name}` : 'Add Service'} maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="fb-label">Service Code *</label><input required disabled={Boolean(editing)} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="fb-input" /></div>
            <div>
              <label className="fb-label">Category *</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="fb-input">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2"><label className="fb-label">Service Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">Selling Price (INR, blank = not configured)</label><input type="number" min={0} value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} className="fb-input" placeholder="Leave blank if unconfigured" /></div>
            <div><label className="fb-label">Deduction Amount (INR, blank = null)</label><input type="number" min={0} value={form.serviceDeduction} onChange={(e) => setForm({ ...form, serviceDeduction: e.target.value })} className="fb-input" placeholder="Leave blank or 0" /></div>
            <div><label className="fb-label">GST Rate % *</label><input type="number" min={0} max={100} required value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">Badge Colour</label><input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="fb-input h-10 p-1" /></div>
          </div>
          <div><label className="fb-label">Description</label><textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="fb-input" /></div>
          <label className="flex items-center gap-2 text-xs font-semibold text-navy-900">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Service Active
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Save Service</button>
          </div>
        </form>
      </Modal>

      {/* Bulk CSV Import Modal */}
      <Modal open={csvOpen} onClose={() => setCsvOpen(false)} title="Bulk Import Services from CSV">
        <form onSubmit={handleCsvImport} className="space-y-4">
          <p className="text-xs text-slate-600">
            Upload a CSV with columns: <code>Name, Deduction, Color, Status</code>. Existing services are never duplicated, and blank deductions remain unset.
          </p>
          {csvErr && <div className="rounded bg-rose-50 p-2.5 text-xs text-rose-700 flex items-center gap-2"><AlertCircle className="h-4 w-4" />{csvErr}</div>}
          <input type="file" accept=".csv" required onChange={(e) => setCsvFile(e.target.files?.[0] || null)} className="fb-input" />
          {csvResult && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" /> Import Summary</div>
              <div>Total records in CSV: <strong>{csvResult.totalInCsv}</strong></div>
              <div>Successfully imported: <strong>{csvResult.importedCount}</strong></div>
              <div>Skipped: <strong>{csvResult.skippedCount}</strong> · Duplicates: <strong>{csvResult.duplicateCount}</strong> · Errors: <strong>{csvResult.errorCount}</strong></div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCsvOpen(false)} className="fb-btn-secondary">Close</button>
            <button type="submit" disabled={importing} className="fb-btn-primary">{importing ? 'Importing...' : 'Import CSV'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
