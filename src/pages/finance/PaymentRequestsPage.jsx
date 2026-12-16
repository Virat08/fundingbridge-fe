import React, { useEffect, useState, useCallback } from 'react';
import { Plus, ExternalLink, Copy, Share2, Check, CheckCircle2, Ban, UserPlus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EnterpriseTableView from '../../components/common/EnterpriseTableView';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SearchableServiceSelect from '../../components/common/SearchableServiceSelect';
import MultiSchemeSelect from '../../components/common/MultiSchemeSelect';
import { formatINR, formatISTDate } from '../../utils/formatters';

const EMPTY_NEW_CLIENT = {
  clientName: '',
  contactPerson: '',
  mobile: '',
  email: '',
  aadhaarNumber: '',
  pan: '',
  gstin: '',
  city: '',
  state: '',
  closedBy: '',
};

export default function PaymentRequestsPage() {
  const { hasPermission } = useAuth();
  const canReconcile = hasPermission('payment_requests:reconcile');

  const [requests, setRequests] = useState([]);
  const [clients, setClients] = useState([]);
  const [apps, setApps] = useState([]);
  const [services, setServices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [loading, setLoading] = useState(true);

  const [copiedId, setCopiedId] = useState('');
  const [open, setOpen] = useState(false);
  const [clientMode, setClientMode] = useState('existing'); // existing | new
  const [newClientForm, setNewClientForm] = useState(EMPTY_NEW_CLIENT);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({
    clientId: '',
    applicationId: '',
    serviceId: '',
    schemes: [],
    schemeName: '',
    description: '',
    baseAmount: '',
    discountAmount: 0,
    gstPercent: 18,
    generateLink: true,
  });

  const [reconcileTarget, setReconcileTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [gatewayPreview, setGatewayPreview] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/payment-requests', { params: { search, status: statusFilter } });
      setRequests(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api.get('/clients', { params: { limit: 100 } }).then((r) => setClients(r.data.data.items || [])).catch(() => {});
    api.get('/applications', { params: { limit: 100 } }).then((r) => setApps(r.data.data.items || [])).catch(() => {});
    api.get('/services').then((r) => setServices(r.data.data || [])).catch(() => {});
    api.get('/employees/options').then((r) => setEmployees(r.data.data || [])).catch(() => {});
  }, []);

  const handleServicePick = (sid) => {
    const svc = services.find((s) => s._id === sid);
    setForm((prev) => ({
      ...prev,
      serviceId: sid,
      description: svc ? `${svc.name} Consultancy Fee` : prev.description,
      baseAmount: svc ? (svc.sellingPrice ?? svc.basePrice ?? prev.baseAmount) : prev.baseAmount,
      gstPercent: svc ? (svc.gstPercent ?? 18) : prev.gstPercent,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setErr('');
    if (clientMode === 'existing' && !form.clientId) {
      setErr('Please select an existing client or switch to "+ Add New Client".');
      return;
    }
    if (clientMode === 'new') {
      if (!newClientForm.clientName.trim() || !newClientForm.contactPerson.trim() || !newClientForm.mobile.trim()) {
        setErr('New Client Name, Contact Person, and Valid Mobile Number are required.');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(newClientForm.mobile.replace(/\D/g, '').slice(-10))) {
        setErr('Please enter a valid 10-digit Indian mobile number.');
        return;
      }
    }
    try {
      await api.post('/payment-requests', {
        ...form,
        clientId: clientMode === 'existing' ? form.clientId : null,
        ...(clientMode === 'new'
          ? {
              newClient: {
                ...newClientForm,
                closedBy: newClientForm.closedBy || null,
              },
            }
          : {}),
        applicationId: form.applicationId || null,
        serviceId: form.serviceId || null,
        schemes: form.schemes,
        schemeName: form.schemes.join(', ') || form.schemeName,
        baseAmount: Number(form.baseAmount),
        discountAmount: Number(form.discountAmount || 0),
        gstPercent: Number(form.gstPercent),
      });
      setOpen(false);
      setClientMode('existing');
      setNewClientForm(EMPTY_NEW_CLIENT);
      setForm({ clientId: '', applicationId: '', serviceId: '', schemes: [], schemeName: '', description: '', baseAmount: '', discountAmount: 0, gstPercent: 18, generateLink: true });
      api.get('/clients', { params: { limit: 100 } }).then((r) => setClients(r.data.data.items || [])).catch(() => {});
      load();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Failed to create payment request');
    }
  };

  const copyLink = (e, pr) => {
    e.stopPropagation();
    if (!pr.paymentLink) return;
    navigator.clipboard?.writeText(pr.paymentLink);
    setCopiedId(pr._id);
    setTimeout(() => setCopiedId(''), 1500);
  };

  const shareLink = (e, pr) => {
    e.stopPropagation();
    if (!pr.paymentLink) return;
    if (navigator.share) {
      navigator.share({ title: `FundingBridge Payment Request ${pr.requestId}`, url: pr.paymentLink }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(`Hello ${pr.clientName}, please complete your FundingBridge payment (${pr.requestId}, ${formatINR(pr.amount)}) via this link: ${pr.paymentLink}`)}`, '_blank');
    }
  };

  const handleReconcile = async () => {
    await api.post(`/payment-requests/${reconcileTarget._id}/reconcile`, {
      notes: 'Verified via Admin payment gateway reconciliation',
    });
    setReconcileTarget(null);
    load();
  };

  const handleCancel = async () => {
    await api.patch(`/payment-requests/${cancelTarget._id}/cancel`, {});
    setCancelTarget(null);
    load();
  };

  const taxable = Math.max(0, Number(form.baseAmount || 0) - Number(form.discountAmount || 0));
  const gstAmt = Math.round(taxable * Number(form.gstPercent || 0)) / 100;
  const totalPreview = taxable + gstAmt;

  const columns = [
    {
      key: 'requestId',
      label: 'Request ID',
      render: (r) => (
        <div>
          <div className="font-mono text-xs font-bold text-navy-900">{r.requestId}</div>
          <div className="text-xs text-slate-500 max-w-xs truncate">{r.description}</div>
        </div>
      ),
    },
    { key: 'clientName', label: 'Client', render: (r) => <span className="font-semibold text-navy-900">{r.clientName}</span> },
    { key: 'amount', label: 'Amount', render: (r) => <span className="font-bold text-navy-900">{formatINR(r.amount)}</span> },
    { key: 'linkStatus', label: 'Payment Link', render: (r) => <StatusBadge value={r.linkStatus || 'Draft'} /> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    { key: 'createdAt', label: 'Created Date', render: (r) => <span className="text-xs">{formatISTDate(r.createdAt)}</span> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {r.paymentLink && (
            <>
              <button type="button" onClick={() => setGatewayPreview(r)} className="rounded p-1.5 text-navy-700 hover:bg-navy-50" title="Open Payment Link">
                <ExternalLink className="h-4 w-4" />
              </button>
              <button type="button" onClick={(e) => copyLink(e, r)} className="rounded p-1.5 text-slate-600 hover:bg-slate-100" title="Copy Payment Link">
                {copiedId === r._id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              </button>
              <button type="button" onClick={(e) => shareLink(e, r)} className="rounded p-1.5 text-emerald-700 hover:bg-emerald-50" title="Share Payment Link">
                <Share2 className="h-4 w-4" />
              </button>
            </>
          )}
          {canReconcile && r.status !== 'Paid' && r.status !== 'Cancelled' && (
            <button type="button" onClick={() => setReconcileTarget(r)} className="rounded p-1.5 text-gold-700 hover:bg-gold-50" title="Admin Reconcile Paid">
              <CheckCircle2 className="h-4 w-4" />
            </button>
          )}
          {r.status !== 'Paid' && r.status !== 'Cancelled' && (
            <button type="button" onClick={() => setCancelTarget(r)} className="rounded p-1.5 text-rose-600 hover:bg-rose-50" title="Cancel Request">
              <Ban className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        Payment Requests <span className="mx-1">&gt;</span> <span className="font-semibold text-navy-800">List</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-navy-900">Payment Requests</h1>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {requests.length} records
          </span>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="fb-btn-primary">
          <Plus className="h-4 w-4" /> New Payment Request
        </button>
      </div>

      <EnterpriseTableView
        columns={columns}
        rows={requests}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search request ID, description, client..."
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        groupByOptions={[
          { key: 'status', label: 'Status' },
          { key: 'clientName', label: 'Client' },
        ]}
        activeFilterCount={statusFilter ? 1 : 0}
        filterContent={
          <div className="space-y-2 text-xs">
            <label className="fb-label">Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="fb-input py-1 text-xs">
              <option value="">All</option>
              {['Draft', 'Created', 'Link Created', 'Paid', 'Expired', 'Failed', 'Cancelled'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        }
        renderGridCard={(r) => (
          <div className="fb-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-navy-800">{r.requestId}</span>
              <StatusBadge value={r.status} />
            </div>
            <div className="font-bold text-navy-900">{r.clientName}</div>
            <div className="text-xs text-slate-500">{r.description}</div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <strong className="text-navy-900">{formatINR(r.amount)}</strong>
              {r.paymentLink && (
                <button type="button" onClick={(e) => copyLink(e, r)} className="text-xs font-semibold text-navy-700 hover:underline">
                  Copy Link
                </button>
              )}
            </div>
          </div>
        )}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Create Payment Request & Gateway Link" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-3">
          {err && <div className="rounded bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">{err}</div>}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="fb-label mb-0">Client Selection *</label>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setClientMode('existing')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    clientMode === 'existing' ? 'bg-navy-800 text-white shadow-2xs' : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  Existing Client
                </button>
                <button
                  type="button"
                  onClick={() => setClientMode('new')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                    clientMode === 'new' ? 'bg-gold-500 text-navy-950 shadow-2xs' : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  <UserPlus className="h-3 w-3" /> Add New Client
                </button>
              </div>
            </div>

            {clientMode === 'existing' ? (
              <select required value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="fb-input">
                <option value="">Select Client</option>
                {clients.map((c) => <option key={c._id} value={c._id}>{c.clientId} — {c.clientName} ({c.mobile})</option>)}
              </select>
            ) : (
              <div className="rounded-xl border border-gold-300 bg-gold-50/30 p-3 space-y-2.5">
                <div className="text-[11px] font-bold uppercase text-navy-900">New Client Onboarding & Link Generation</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="fb-label">Client / Company Name *</label>
                    <input value={newClientForm.clientName} onChange={(e) => setNewClientForm({ ...newClientForm, clientName: e.target.value })} className="fb-input text-xs" placeholder="Apex Agro Pvt Ltd" />
                  </div>
                  <div>
                    <label className="fb-label">Contact Person *</label>
                    <input value={newClientForm.contactPerson} onChange={(e) => setNewClientForm({ ...newClientForm, contactPerson: e.target.value })} className="fb-input text-xs" placeholder="Full Name" />
                  </div>
                  <div>
                    <label className="fb-label">Mobile Number *</label>
                    <input value={newClientForm.mobile} onChange={(e) => setNewClientForm({ ...newClientForm, mobile: e.target.value })} className="fb-input text-xs" placeholder="10-digit mobile" />
                  </div>
                  <div>
                    <label className="fb-label">Email</label>
                    <input type="email" value={newClientForm.email} onChange={(e) => setNewClientForm({ ...newClientForm, email: e.target.value })} className="fb-input text-xs" placeholder="client@company.in" />
                  </div>
                  <div>
                    <label className="fb-label">Aadhaar Card No.</label>
                    <input value={newClientForm.aadhaarNumber} onChange={(e) => setNewClientForm({ ...newClientForm, aadhaarNumber: e.target.value.replace(/[^\d\s-]/g, '').slice(0, 14) })} className="fb-input text-xs font-mono" placeholder="12-digit Aadhaar" />
                  </div>
                  <div>
                    <label className="fb-label">PAN Card No.</label>
                    <input value={newClientForm.pan} onChange={(e) => setNewClientForm({ ...newClientForm, pan: e.target.value.toUpperCase() })} className="fb-input text-xs font-mono uppercase" placeholder="ABCDE1234F" />
                  </div>
                  <div>
                    <label className="fb-label">GSTIN</label>
                    <input value={newClientForm.gstin} onChange={(e) => setNewClientForm({ ...newClientForm, gstin: e.target.value.toUpperCase() })} className="fb-input text-xs font-mono uppercase" placeholder="Optional GSTIN" />
                  </div>
                  <div>
                    <label className="fb-label">City / State</label>
                    <input value={newClientForm.state} onChange={(e) => setNewClientForm({ ...newClientForm, state: e.target.value })} className="fb-input text-xs" placeholder="State" />
                  </div>
                  <div>
                    <label className="fb-label">Deal Closed By</label>
                    <select value={newClientForm.closedBy} onChange={(e) => setNewClientForm({ ...newClientForm, closedBy: e.target.value })} className="fb-input text-xs">
                      <option value="">Self (Logged-in Employee)</option>
                      {employees.map((emp) => <option key={emp._id} value={emp._id}>{emp.fullName} ({emp.employeeId})</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Application (Optional)</label>
              <select value={form.applicationId} onChange={(e) => setForm({ ...form, applicationId: e.target.value })} className="fb-input">
                <option value="">None</option>
                {apps.map((a) => <option key={a._id} value={a._id}>{a.applicationId} — {a.clientName}</option>)}
              </select>
            </div>
            <div>
              <label className="fb-label">Service (Search & Pricing Guard)</label>
              <SearchableServiceSelect
                services={services}
                value={form.serviceId}
                onChange={(sid) => handleServicePick(sid)}
                placeholder="Search & select service..."
              />
            </div>
          </div>

          <div>
            <label className="fb-label">Schemes (Multiple Select)</label>
            <MultiSchemeSelect
              services={services}
              value={form.schemes}
              onChange={(arr) => setForm({ ...form, schemes: arr, schemeName: arr.join(', ') })}
            />
          </div>
          <div><label className="fb-label">Description *</label><input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="fb-input" placeholder="e.g. CGTMSE Advisory Fee - Term 1" /></div>
          <div className="grid grid-cols-3 gap-2">
            <div><label className="fb-label">Base Amount *</label><input type="number" required value={form.baseAmount} onChange={(e) => setForm({ ...form, baseAmount: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">Discount (INR)</label><input type="number" value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">GST %</label><input type="number" value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: e.target.value })} className="fb-input" /></div>
          </div>
          <div className="rounded-lg bg-navy-50 p-3 text-xs flex justify-between items-center">
            <span>Total Payable Link Amount (incl. GST):</span>
            <strong className="text-base text-navy-900">{formatINR(totalPreview)}</strong>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Generate Payment Link</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(gatewayPreview)} onClose={() => setGatewayPreview(null)} title={`Payment Gateway Link — ${gatewayPreview?.requestId}`}>
        {gatewayPreview && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-navy-200 bg-navy-50/50 p-4 space-y-2">
              <div className="text-xs font-bold uppercase text-gold-700">FundingBridge Hosted Checkout Link</div>
              <div className="font-bold text-navy-900 text-lg">{formatINR(gatewayPreview.amount)}</div>
              <div className="text-xs text-slate-600">Client: {gatewayPreview.clientName} · {gatewayPreview.description}</div>
              <div className="text-xs font-mono break-all bg-white p-2 rounded border border-slate-200">{gatewayPreview.paymentLink}</div>
            </div>
            <p className="text-xs text-slate-500">
              Payment status transitions to <strong>Paid</strong> strictly upon signed payment gateway webhook confirmation or authorized Admin reconciliation.
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(reconcileTarget)}
        onClose={() => setReconcileTarget(null)}
        onConfirm={handleReconcile}
        variant="primary"
        title="Admin Reconciliation: Mark Paid"
        message={`Confirm that gateway settlement for ${reconcileTarget?.requestId} (${formatINR(reconcileTarget?.amount)}) has been received? This will issue a verified payment & update the employee scorecard.`}
        confirmLabel="Confirm Settlement"
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel Payment Request"
        message={`Cancel payment request ${cancelTarget?.requestId}? The payment link will be invalidated.`}
        confirmLabel="Cancel Request"
      />
    </div>
  );
}
