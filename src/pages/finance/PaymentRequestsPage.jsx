import React, { useEffect, useState, useCallback } from 'react';
import { Plus, ExternalLink, Copy, Share2, Check, CheckCircle2, Ban, UserPlus, MessageSquare, Mail, Lock, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EnterpriseTableView from '../../components/common/EnterpriseTableView';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SearchableServiceSelect from '../../components/common/SearchableServiceSelect';
import MultiSchemeSelect from '../../components/common/MultiSchemeSelect';
import { formatINR, formatISTDate } from '../../utils/formatters';

const DEFAULT_RAZORPAY_LINK = 'https://razorpay.me/@fundingbridgebusinesssolution';

function normalizePortalPaymentLink(link, fallback = DEFAULT_RAZORPAY_LINK) {
  const raw = String(link || '').trim();
  if (!raw) return fallback;
  if (raw.includes('razorpay.me/@')) {
    return raw.split('?')[0];
  }
  if (/your-frontend-domain\.com|example\.com|your-domain\.com/i.test(raw)) {
    return fallback;
  }
  return raw;
}

function formatClientGreeting(pr, fallbackLink = DEFAULT_RAZORPAY_LINK, senderName = '') {
  if (!pr) return '';
  const link = normalizePortalPaymentLink(pr.paymentLink, fallbackLink || DEFAULT_RAZORPAY_LINK);
  if (pr.greetingMessage && !/your-frontend-domain\.com|example\.com|your-domain\.com/i.test(pr.greetingMessage)) {
    return pr.greetingMessage;
  }
  const addressee = pr.client?.contactPerson || pr.clientName || 'Valued Client';
  return [
    `Dear ${addressee},`,
    '',
    'Greetings from FundingBridge Business Solutions Private Limited!',
    '',
    'Thank you for choosing us as your trusted business funding and advisory partner.',
    '',
    `To proceed with ${pr.description || 'your advisory engagement'} (Ref: ${pr.requestId}), kindly complete your fixed payment of ${formatINR(pr.amount)} (incl. GST) securely via our official payment link below:`,
    '',
    `Pay Now: ${link}`,
    '',
    'Once completed, please share the transaction reference number or payment screenshot so our team can verify it promptly, issue your receipt, and prioritize your application.',
    '',
    'Warm regards,',
    senderName || pr.employee?.fullName || 'FundingBridge Advisory Team',
    'FundingBridge Business Solutions Private Limited',
    'https://fundingbridge.co.in/',
  ].join('\n');
}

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
  const { user, hasPermission } = useAuth();
  const canReconcile = hasPermission('payment_requests:reconcile');
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const [officialPaymentLink, setOfficialPaymentLink] = useState(DEFAULT_RAZORPAY_LINK);
  const [gatewayMode, setGatewayMode] = useState('direct_razorpay_me');
  const [razorpayApiConfigured, setRazorpayApiConfigured] = useState(false);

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
  const [copiedGreetingId, setCopiedGreetingId] = useState('');
  const [customGreetingDraft, setCustomGreetingDraft] = useState('');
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
  const [deleteTarget, setDeleteTarget] = useState(null);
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
    api.get('/settings/public-config').then((r) => {
      const ps = r.data.data?.settings?.paymentSettings;
      if (ps?.razorpayPaymentLink) setOfficialPaymentLink(ps.razorpayPaymentLink.split('?')[0]);
      if (ps?.paymentGatewayMode) setGatewayMode(ps.paymentGatewayMode);
      setRazorpayApiConfigured(Boolean(ps?.razorpayApiConfigured));
    }).catch(() => {});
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
      const createdRes = await api.post('/payment-requests', {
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
      const createdPr = createdRes.data?.data;
      setOpen(false);
      setClientMode('existing');
      setNewClientForm(EMPTY_NEW_CLIENT);
      setForm({ clientId: '', applicationId: '', serviceId: '', schemes: [], schemeName: '', description: '', baseAmount: '', discountAmount: 0, gstPercent: 18, generateLink: true });
      api.get('/clients', { params: { limit: 100 } }).then((r) => setClients(r.data.data.items || [])).catch(() => {});
      load();
      if (createdPr?.paymentLink) {
        setCustomGreetingDraft(formatClientGreeting(createdPr, officialPaymentLink, user?.fullName));
        setGatewayPreview(createdPr);
      }
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Failed to create payment request');
    }
  };

  const copyLink = (e, pr) => {
    e?.stopPropagation?.();
    const link = normalizePortalPaymentLink(pr?.paymentLink, officialPaymentLink);
    if (!link) return;
    navigator.clipboard?.writeText(link);
    setCopiedId(pr._id);
    setTimeout(() => setCopiedId(''), 1500);
  };

  const copyGreeting = (e, pr, overrideText) => {
    e?.stopPropagation?.();
    const text = overrideText || formatClientGreeting(pr, officialPaymentLink, user?.fullName);
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedGreetingId(pr._id);
    setTimeout(() => setCopiedGreetingId(''), 1800);
  };

  const shareLink = (e, pr, overrideText) => {
    e?.stopPropagation?.();
    const link = normalizePortalPaymentLink(pr?.paymentLink, officialPaymentLink);
    const message = overrideText || formatClientGreeting(pr, link, user?.fullName);
    if (!message) return;
    const rawMobile = String(pr?.client?.mobile || '').replace(/\D/g, '').slice(-10);
    const waTarget = rawMobile.length === 10 ? `91${rawMobile}` : '';
    window.open(`https://wa.me/${waTarget}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const openGatewayPreview = (pr) => {
    setCustomGreetingDraft(formatClientGreeting(pr, officialPaymentLink, user?.fullName));
    setGatewayPreview(pr);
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

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/payment-requests/${deleteTarget._id}`);
    setDeleteTarget(null);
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
              <button type="button" onClick={() => openGatewayPreview(r)} className="rounded p-1.5 text-navy-700 hover:bg-navy-50" title="View Payment Link & Client Greeting">
                <MessageSquare className="h-4 w-4" />
              </button>
              <a href={normalizePortalPaymentLink(r.paymentLink, officialPaymentLink)} target="_blank" rel="noreferrer" className="rounded p-1.5 text-sky-700 hover:bg-sky-50" title="Open Payment Link">
                <ExternalLink className="h-4 w-4" />
              </a>
              <button type="button" onClick={(e) => copyLink(e, r)} className="rounded p-1.5 text-slate-600 hover:bg-slate-100" title="Copy Razorpay Link">
                {copiedId === r._id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              </button>
              <button type="button" onClick={(e) => shareLink(e, r)} className="rounded p-1.5 text-emerald-700 hover:bg-emerald-50" title="Send Greeting + Link via WhatsApp">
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
          {isSuperAdmin && (
            <button type="button" onClick={() => setDeleteTarget(r)} className="rounded p-1.5 text-rose-700 hover:bg-rose-50" title="Delete Payment Request (Super Admin)">
              <Trash2 className="h-4 w-4" />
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
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <span className="font-semibold text-navy-900">Client Payment GST Option:</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, gstPercent: prev.gstPercent > 0 ? prev.gstPercent : 18 }))}
                className={`rounded-md px-2.5 py-1 transition ${
                  Number(form.gstPercent) > 0 ? 'bg-navy-800 text-white shadow-2xs' : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                With GST ({Number(form.gstPercent) > 0 ? form.gstPercent : 18}%)
              </button>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, gstPercent: 0 }))}
                className={`rounded-md px-2.5 py-1 transition ${
                  Number(form.gstPercent) === 0 ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Without GST (0%)
              </button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div><label className="fb-label">Base Amount *</label><input type="number" required value={form.baseAmount} onChange={(e) => setForm({ ...form, baseAmount: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">Discount (INR)</label><input type="number" value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: e.target.value })} className="fb-input" /></div>
            <div><label className="fb-label">GST %</label><input type="number" value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: e.target.value })} className="fb-input" /></div>
          </div>
          <div className="rounded-lg bg-navy-50 border border-navy-100 p-3 text-xs space-y-1.5">
            <div className="flex justify-between items-center">
              <span>Total Payable Link Amount (incl. GST):</span>
              <strong className="text-base text-navy-900">{formatINR(totalPreview)}</strong>
            </div>
            <div className="text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-navy-100">
              <span>Includes client details, amount &amp; FundingBridge greeting</span>
              <span className="text-[11px] text-teal-800 font-semibold">
                {razorpayApiConfigured
                  ? 'Direct Razorpay Fixed-Amount Link (rzp.io)'
                  : gatewayMode === 'crm_locked_portal'
                    ? 'FundingBridge Portal + Fixed UPI QR'
                    : officialPaymentLink}
              </span>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Generate Payment Link</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(gatewayPreview)} onClose={() => setGatewayPreview(null)} title={`Razorpay Payment Link & Greeting — ${gatewayPreview?.requestId}`} maxWidth="max-w-2xl">
        {gatewayPreview && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-teal-800">
                  <Lock className="h-3.5 w-3.5" /> Official FundingBridge Payment Link
                </span>
                <span className="font-bold text-navy-900 text-lg">{formatINR(gatewayPreview.amount)}</span>
              </div>
              <div className="text-xs text-slate-600">
                Client: <strong className="text-navy-900">{gatewayPreview.clientName}</strong> · {gatewayPreview.description}
              </div>
              <div className="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-lg border border-slate-200">
                <a
                  href={normalizePortalPaymentLink(gatewayPreview.paymentLink, officialPaymentLink)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono font-semibold text-teal-800 hover:underline break-all flex-1"
                >
                  {normalizePortalPaymentLink(gatewayPreview.paymentLink, officialPaymentLink)}
                </a>
                <button
                  type="button"
                  onClick={(e) => copyLink(e, gatewayPreview)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {copiedId === gatewayPreview._id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === gatewayPreview._id ? 'Copied Link' : 'Copy Link'}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="fb-label mb-0">Professional Client Greeting Message (Ready to Send)</label>
                <span className="text-[11px] text-slate-400">Editable before sending</span>
              </div>
              <textarea
                rows={11}
                value={customGreetingDraft}
                onChange={(e) => setCustomGreetingDraft(e.target.value)}
                className="fb-input text-xs leading-relaxed font-sans"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-slate-500">
                Status becomes <strong>Paid</strong> upon verified Razorpay settlement / Admin reconciliation.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={(e) => copyGreeting(e, gatewayPreview, customGreetingDraft)}
                  className="fb-btn-secondary text-xs"
                >
                  {copiedGreetingId === gatewayPreview._id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  {copiedGreetingId === gatewayPreview._id ? 'Copied Message!' : 'Copy Greeting + Link'}
                </button>
                <a
                  href={`mailto:${encodeURIComponent(gatewayPreview.client?.email || '')}?subject=${encodeURIComponent(`FundingBridge Payment Request — ${gatewayPreview.requestId}`)}&body=${encodeURIComponent(customGreetingDraft)}`}
                  className="fb-btn-secondary text-xs"
                >
                  <Mail className="h-4 w-4" /> Email
                </a>
                <button
                  type="button"
                  onClick={(e) => shareLink(e, gatewayPreview, customGreetingDraft)}
                  className="fb-btn-primary text-xs bg-emerald-700 hover:bg-emerald-800"
                >
                  <Share2 className="h-4 w-4" /> Send on WhatsApp
                </button>
              </div>
            </div>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Payment Request"
        message={`Permanently delete ${deleteTarget?.requestId} (${deleteTarget?.clientName})? This action cannot be undone.`}
        confirmLabel="Delete Record"
      />
    </div>
  );
}
