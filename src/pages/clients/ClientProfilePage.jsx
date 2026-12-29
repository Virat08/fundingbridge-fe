import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Download, Send, FileUp, Edit3, Trash2 } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EditClientModal from '../../components/modules/EditClientModal';
import SearchableServiceSelect from '../../components/common/SearchableServiceSelect';
import MultiSchemeSelect from '../../components/common/MultiSchemeSelect';
import { formatINR, formatISTDate, DOCUMENT_CATEGORIES } from '../../utils/formatters';

export default function ClientProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const canEditClient = hasPermission('clients:update');
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [tab, setTab] = useState('overview');
  const [profile, setProfile] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  const [appOpen, setAppOpen] = useState(false);
  const [appForm, setAppForm] = useState({ serviceId: '', schemeName: '', schemes: [], applicationTitle: '', fundingRequired: '' });
  const [commSummary, setCommSummary] = useState('');
  const [commChannel, setCommChannel] = useState('Call');
  const [docFile, setDocFile] = useState(null);
  const [docCategory, setDocCategory] = useState('PAN');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/clients/${id}`);
      setProfile(res.data.data);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    api.get('/services').then((r) => setServices(r.data.data || [])).catch(() => {});
  }, [load]);

  const handleCreateApp = async (e) => {
    e.preventDefault();
    const res = await api.post('/applications', { clientId: id, ...appForm });
    setAppOpen(false);
    navigate(`/applications/${res.data.data._id}`);
  };

  const handleAddComm = async (e) => {
    e.preventDefault();
    if (!commSummary.trim()) return;
    await api.post(`/clients/${id}/communications`, { channel: commChannel, summary: commSummary });
    setCommSummary('');
    load();
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docFile) return;
    const form = new FormData();
    form.append('file', docFile);
    form.append('title', docFile.name);
    form.append('category', docCategory);
    form.append('clientId', id);
    await api.post('/documents', form);
    setDocFile(null);
    load();
  };

  if (loading || !profile) return <div className="p-8 text-center text-slate-500">Loading client profile...</div>;
  const { client, applications, payments, invoices, documents } = profile;

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'applications', label: `Applications (${applications.length})` },
    { key: 'payments', label: `Payments & Invoices (${payments.length})` },
    { key: 'documents', label: `Documents (${documents.length})` },
    { key: 'communication', label: 'Communication History' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate('/clients')} className="fb-btn-secondary px-3 py-1.5">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-navy-900">{client.clientName}</h1>
            <p className="text-xs text-slate-500">
              {client.clientId} · {client.contactPerson} · {client.mobile} {client.gstin ? `· GSTIN: ${client.gstin}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEditClient && (
            <button type="button" onClick={() => setEditOpen(true)} className="fb-btn-secondary">
              <Edit3 className="h-4 w-4" /> Edit Client
            </button>
          )}
          <button type="button" onClick={() => setAppOpen(true)} className="fb-btn-primary">
            <Plus className="h-4 w-4" /> New Application
          </button>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Client
            </button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          await api.delete(`/clients/${id}`);
          setDeleteOpen(false);
          navigate('/clients');
        }}
        title="Delete Client Record"
        message={`Permanently delete ${client.clientId} (${client.clientName}) and all linked applications, invoices, payments, and requests?`}
        confirmLabel="Delete Client"
      />

      <EditClientModal
        open={editOpen}
        client={client}
        onClose={() => setEditOpen(false)}
        onUpdated={() => load()}
      />

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="fb-card p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Total Agreed Fees</div>
          <div className="mt-1 text-xl font-bold text-navy-900">{formatINR(client.totalAgreedFees)}</div>
        </div>
        <div className="fb-card p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Total Amount Paid</div>
          <div className="mt-1 text-xl font-bold text-emerald-700">{formatINR(client.totalAmountPaid)}</div>
        </div>
        <div className="fb-card p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Outstanding Amount</div>
          <div className="mt-1 text-xl font-bold text-rose-700">{formatINR(client.outstandingAmount)}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.key ? 'bg-navy-800 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="fb-card p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div><div className="text-xs text-slate-400">Contact Person</div><div className="font-semibold">{client.contactPerson}</div></div>
          <div><div className="text-xs text-slate-400">Mobile</div><div className="font-semibold">{client.mobile}</div></div>
          <div><div className="text-xs text-slate-400">Email</div><div className="font-semibold">{client.email || '—'}</div></div>
          <div><div className="text-xs text-slate-400">Business Type</div><div className="font-semibold">{client.businessDetails?.businessType || '—'}</div></div>
          <div><div className="text-xs text-slate-400">Client Owner (Assigned To)</div><div className="font-semibold text-navy-900">{client.assignedTo?.fullName ? `${client.assignedTo.fullName} (${client.assignedTo.employeeId})` : '—'}</div></div>
          <div><div className="text-xs text-slate-400">Deal Closed By</div><div className="font-semibold text-navy-900">{client.closedBy?.fullName ? `${client.closedBy.fullName} (${client.closedBy.employeeId})` : client.assignedTo?.fullName || '—'}</div></div>
          <div className="md:col-span-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div><div className="text-[11px] font-semibold uppercase text-slate-400">Aadhaar Card No.</div><div className="font-mono font-bold text-navy-900 mt-0.5">{client.aadhaarNumber || client.businessDetails?.aadhaar || '—'}</div></div>
            <div><div className="text-[11px] font-semibold uppercase text-slate-400">PAN Card No.</div><div className="font-mono font-bold text-navy-900 mt-0.5">{client.businessDetails?.pan || '—'}</div></div>
            <div><div className="text-[11px] font-semibold uppercase text-slate-400">GSTIN</div><div className="font-mono font-bold text-navy-900 mt-0.5">{client.gstin || '—'}</div></div>
          </div>
          <div className="md:col-span-3">
            <div className="text-xs text-slate-400 mb-1">Services Purchased</div>
            <div className="flex flex-wrap gap-2">
              {(client.servicesPurchased || []).map((s, idx) => (
                <span key={idx} className="rounded-lg border border-navy-200 bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800">
                  {s.serviceName} ({formatINR(s.agreedFee)})
                </span>
              ))}
              {(!client.servicesPurchased || client.servicesPurchased.length === 0) && <span className="text-slate-400">No services recorded yet</span>}
            </div>
          </div>
        </div>
      )}

      {tab === 'applications' && (
        <div className="space-y-3">
          {applications.map((a) => (
            <div
              key={a._id}
              onClick={() => navigate(`/applications/${a._id}`)}
              className="fb-card p-4 flex items-center justify-between cursor-pointer hover:border-gold-500 transition"
            >
              <div>
                <div className="text-xs font-semibold text-navy-700">{a.applicationId} · {a.serviceName}</div>
                <div className="font-bold text-navy-900">{a.applicationTitle}</div>
                <div className="text-xs text-slate-500">Assigned: {a.assignedTo?.fullName} · {formatISTDate(a.applicationDate)}</div>
              </div>
              <StatusBadge value={a.currentStatus} />
            </div>
          ))}
          {applications.length === 0 && <div className="fb-card p-8 text-center text-slate-500 text-sm">No applications created yet.</div>}
        </div>
      )}

      {tab === 'payments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="fb-card p-4 space-y-3">
            <h3 className="text-sm font-bold text-navy-900">Invoices</h3>
            {invoices.map((inv) => (
              <div key={inv._id} className={`rounded-lg border p-3 flex items-center justify-between text-xs ${inv.supersededByTaxInvoice ? 'border-slate-200 bg-slate-50/70 opacity-75' : 'border-slate-200 bg-white'}`}>
                <div>
                  <div className="font-bold text-navy-900">
                    {inv.invoiceNumber}{' '}
                    <span className="text-[10px] font-semibold text-gold-700 uppercase ml-1">({inv.invoiceType || 'Proforma'})</span>
                  </div>
                  <div className="text-slate-500">
                    {inv.supersededByTaxInvoice
                      ? `Converted to Tax Invoice · Value: ${formatINR(inv.totalAmount)} (not double-counted)`
                      : `Total: ${formatINR(inv.totalAmount)} · Paid: ${formatINR(inv.paidAmount)} · Due: ${formatINR(inv.remainingAmount)}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={inv.supersededByTaxInvoice ? 'Converted' : inv.status} />
                  <button
                    type="button"
                    onClick={() => downloadBlob(`/invoices/${inv._id}/pdf`, `${inv.invoiceNumber.replace(/[\\/]+/g, '-')}.pdf`)}
                    className="fb-btn-secondary px-2.5 py-1 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> PDF
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="fb-card p-4 space-y-3">
            <h3 className="text-sm font-bold text-navy-900">Payment History</h3>
            {payments.map((p) => (
              <div key={p._id} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-navy-900">{p.paymentId} · {formatINR(p.amountReceived)}</div>
                  <div className="text-slate-500">{p.paymentMode} · {p.transactionReference || 'No Ref'} · {formatISTDate(p.paymentDate)}</div>
                </div>
                <StatusBadge value={p.verificationStatus} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <div className="fb-card p-4 space-y-4">
          <form onSubmit={handleUploadDoc} className="flex flex-wrap gap-2">
            <select value={docCategory} onChange={(e) => setDocCategory(e.target.value)} className="fb-input w-auto">
              {DOCUMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="file" onChange={(e) => setDocFile(e.target.files?.[0])} className="fb-input flex-1" />
            <button type="submit" disabled={!docFile} className="fb-btn-primary">
              <FileUp className="h-4 w-4" /> Upload to Vault
            </button>
          </form>
          <div className="space-y-2">
            {documents.map((d) => (
              <div key={d._id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold text-navy-900">{d.title}</span>
                  <span className="ml-2 text-slate-500">{d.category} · v{d.currentVersion}</span>
                </div>
                <button
                  type="button"
                  onClick={() => downloadBlob(`/documents/${d._id}/download`, d.title)}
                  className="text-navy-700 hover:text-gold-600 font-semibold inline-flex items-center gap-1"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'communication' && (
        <div className="fb-card p-4 space-y-4">
          <form onSubmit={handleAddComm} className="flex flex-wrap gap-2">
            <select value={commChannel} onChange={(e) => setCommChannel(e.target.value)} className="fb-input w-auto">
              <option value="Call">Call</option>
              <option value="Email">Email</option>
              <option value="Meeting">Meeting</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Note">Note</option>
            </select>
            <input
              value={commSummary}
              onChange={(e) => setCommSummary(e.target.value)}
              placeholder="Log client interaction summary..."
              className="fb-input flex-1"
            />
            <button type="submit" className="fb-btn-primary"><Send className="h-4 w-4" /> Log</button>
          </form>
          <div className="space-y-2">
            {(client.communicationHistory || []).slice().reverse().map((c, i) => (
              <div key={i} className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs">
                <span className="font-bold text-navy-800">[{c.channel}]</span> {c.summary}
                <div className="mt-1 text-slate-400">{c.loggedBy?.fullName || 'Team'} · {formatISTDate(c.loggedAt, true)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={appOpen} onClose={() => setAppOpen(false)} title="Create Client Application">
        <form onSubmit={handleCreateApp} className="space-y-3">
          <div>
            <label className="fb-label">Service *</label>
            <SearchableServiceSelect
              services={services}
              value={appForm.serviceId}
              onChange={(sid) => setAppForm({ ...appForm, serviceId: sid })}
              placeholder="Search & select service..."
            />
          </div>
          <div>
            <label className="fb-label">Application Title *</label>
            <input required value={appForm.applicationTitle} onChange={(e) => setAppForm({ ...appForm, applicationTitle: e.target.value })} className="fb-input" placeholder="e.g. MSME Term Loan + CGTMSE Facility" />
          </div>
          <div>
            <label className="fb-label">Schemes (Select Multiple)</label>
            <MultiSchemeSelect
              services={services}
              value={appForm.schemes}
              onChange={(arr) => setAppForm({ ...appForm, schemes: arr, schemeName: arr.join(', ') })}
            />
          </div>
          <div>
            <label className="fb-label">Funding Required (INR)</label>
            <input type="number" value={appForm.fundingRequired} onChange={(e) => setAppForm({ ...appForm, fundingRequired: e.target.value })} className="fb-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAppOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Create Application</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
