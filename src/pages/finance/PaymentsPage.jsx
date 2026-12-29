import React, { useEffect, useState, useCallback } from 'react';
import { Plus, CheckCircle2, XCircle, Search, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatINR, formatISTDate } from '../../utils/formatters';

export default function PaymentsPage() {
  const { user, hasPermission } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    invoiceId: '',
    amountReceived: '',
    withGst: true,
    gstPercent: 18,
    paymentMode: 'NEFT',
    transactionReference: '',
    notes: '',
    confirmVerification: false,
  });
  const [error, setError] = useState('');

  const canVerify = hasPermission('payments:verify');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/payments', { params: { search } });
      setPayments(res.data.data.items || []);
      setSummary(res.data.data.summary || {});
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
    api.get('/invoices').then((r) => setInvoices((r.data.data || []).filter((i) => i.remainingAmount > 0))).catch(() => {});
  }, [load]);

  const handleRecord = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/payments', {
        ...form,
        withGst: form.withGst,
        gstPercent: form.withGst ? Number(form.gstPercent ?? 18) : 0,
      });
      setOpen(false);
      setForm({ invoiceId: '', amountReceived: '', withGst: true, gstPercent: 18, paymentMode: 'NEFT', transactionReference: '', notes: '', confirmVerification: false });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record payment');
    }
  };

  const handleVerify = async (id, action) => {
    await api.patch(`/payments/${id}/verify`, { action });
    load();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/payments/${deleteTarget._id}`);
    setDeleteTarget(null);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Payment Tracking & Verification</h1>
          <p className="text-sm text-slate-500">
            Track partial and full client payments. Manual entries require finance verification before crediting balances.
          </p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="fb-btn-primary">
          <Plus className="h-4 w-4" /> Record Payment
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="fb-card p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Verified Payments ({summary.scope === 'self' ? 'My Clients' : 'Authorized'})</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(summary.verifiedReceived || 0)}</div>
        </div>
        <div className="fb-card p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Pending Finance Confirmation</div>
          <div className="mt-1 text-2xl font-bold text-amber-700">{formatINR(summary.pendingVerification || 0)}</div>
        </div>
      </div>

      <div className="fb-card p-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search payment ID, invoice, client, UTR..." className="fb-input pl-9 py-1.5" />
        </div>
      </div>

      <div className="fb-card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Payment ID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Client / Invoice</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Received</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Remaining</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Mode / Ref</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Date</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-600">Verification</th>
              {(canVerify || isSuperAdmin) && <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-600">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-500">Loading payments...</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-500">No payments recorded.</td></tr>
            ) : (
              payments.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-navy-800">{p.paymentId}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy-900">{p.clientName}</div>
                    <div className="text-xs text-slate-500">{p.invoiceNumber}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-emerald-700">{formatINR(p.amountReceived)}</div>
                    <div className="text-[11px] text-slate-500">
                      {p.withGst === false ? 'Without GST (0%)' : `With GST (${p.gstPercent ?? 18}% · ${formatINR(p.gstAmount || 0)})`}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">{formatINR(p.remainingAmount)}</td>
                  <td className="px-4 py-3 text-xs">
                    <div>{p.paymentMode}</div>
                    <div className="text-slate-400">{p.transactionReference || '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{formatISTDate(p.paymentDate)}</td>
                  <td className="px-4 py-3"><StatusBadge value={p.verificationStatus} /></td>
                  {(canVerify || isSuperAdmin) && (
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {canVerify && p.verificationStatus === 'pending_verification' && (
                        <>
                          <button type="button" onClick={() => handleVerify(p._id, 'verify')} className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                          </button>
                          <button type="button" onClick={() => handleVerify(p._id, 'reject')} className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1">
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                      {isSuperAdmin && (
                        <button type="button" onClick={() => setDeleteTarget(p)} className="rounded p-1 text-rose-700 hover:bg-rose-50 inline-flex items-center" title="Delete Payment (Super Admin)">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Record Client Payment">
        <form onSubmit={handleRecord} className="space-y-3">
          {error && <div className="rounded bg-rose-50 p-2.5 text-xs text-rose-700">{error}</div>}
          <div>
            <label className="fb-label">Invoice *</label>
            <select required value={form.invoiceId} onChange={(e) => setForm({ ...form, invoiceId: e.target.value })} className="fb-input">
              <option value="">Select Outstanding Invoice</option>
              {invoices.map((inv) => (
                <option key={inv._id} value={inv._id}>
                  {inv.invoiceNumber} — {inv.clientName} (Due: {formatINR(inv.remainingAmount)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="fb-label">Amount Received (INR) *</label>
            <input type="number" step="0.01" required value={form.amountReceived} onChange={(e) => setForm({ ...form, amountReceived: e.target.value })} className="fb-input" />
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="fb-label mb-0">Client Payment GST Type *</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, withGst: true, gstPercent: f.gstPercent || 18 }))}
                  className={`rounded-md px-2.5 py-1 transition ${
                    form.withGst ? 'bg-navy-800 text-white shadow-2xs' : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  With GST
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, withGst: false, gstPercent: 0 }))}
                  className={`rounded-md px-2.5 py-1 transition ${
                    !form.withGst ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  Without GST (0%)
                </button>
              </div>
            </div>
            {form.withGst ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <label className="inline-flex items-center gap-1.5">
                  GST Rate %:
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.gstPercent}
                    onChange={(e) => setForm((f) => ({ ...f, gstPercent: Number(e.target.value || 0) }))}
                    className="fb-input py-0.5 px-2 text-xs w-16 bg-white"
                  />
                </label>
                {Number(form.amountReceived || 0) > 0 && (
                  <span>
                    Excl. GST:{' '}
                    <strong>
                      {formatINR(Number(form.amountReceived) / (1 + Number(form.gstPercent || 0) / 100))}
                    </strong>{' '}
                    · GST:{' '}
                    <strong>
                      {formatINR(
                        Number(form.amountReceived) -
                          Number(form.amountReceived) / (1 + Number(form.gstPercent || 0) / 100)
                      )}
                    </strong>
                  </span>
                )}
              </div>
            ) : (
              <div className="text-[11px] text-amber-800 font-medium">
                Payment will be recorded <strong>Without GST (0%)</strong>.
              </div>
            )}
          </div>
          <div>
            <label className="fb-label">Payment Mode</label>
            <select value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })} className="fb-input">
              {['UPI', 'NEFT', 'RTGS', 'IMPS', 'Bank Transfer', 'Cheque', 'Card', 'Cash'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="fb-label">Transaction Reference / UTR</label>
            <input value={form.transactionReference} onChange={(e) => setForm({ ...form, transactionReference: e.target.value })} className="fb-input" placeholder="UTR / Cheque / Receipt #" />
          </div>
          {canVerify && (
            <label className="flex items-center gap-2 text-xs font-medium text-navy-800 pt-1">
              <input type="checkbox" checked={form.confirmVerification} onChange={(e) => setForm({ ...form, confirmVerification: e.target.checked })} />
              I confirm this payment is verified against bank/gateway statement
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Submit Payment</button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Payment Record"
        message={`Permanently delete ${deleteTarget?.paymentId} (${formatINR(deleteTarget?.amountReceived)})? Invoice and client balances will recalculate automatically.`}
        confirmLabel="Delete Payment"
      />
    </div>
  );
}
