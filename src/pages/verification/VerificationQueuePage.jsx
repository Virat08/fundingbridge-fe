import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, CheckCircle2, XCircle, AlertCircle, Download, FileText } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EnterpriseTableView from '../../components/common/EnterpriseTableView';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatINR, formatISTDate } from '../../utils/formatters';

export default function VerificationQueuePage() {
  const { hasPermission } = useAuth();
  const [searchParams] = useSearchParams();
  const preselectedAppId = searchParams.get('applicationId') || '';
  const canApprove = hasPermission('verification:approve');

  const [items, setItems] = useState([]);
  const [apps, setApps] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [loading, setLoading] = useState(true);

  const [submitOpen, setSubmitOpen] = useState(Boolean(preselectedAppId));
  const [form, setForm] = useState({
    applicationId: preselectedAppId,
    amount: '',
    paymentMode: 'NEFT',
    transactionReference: '',
    employeeNotes: '',
  });
  const [proofFile, setProofFile] = useState(null);
  const [err, setErr] = useState('');

  const [reviewConfirm, setReviewConfirm] = useState(null);
  const [adminRemarks, setAdminRemarks] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/verification-queue', {
        params: { search, status: statusFilter },
      });
      setItems(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api.get('/applications', { params: { limit: 100 } }).then((r) => setApps(r.data.data.items || [])).catch(() => {});
  }, []);

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const fd = new FormData();
      fd.append('applicationId', form.applicationId);
      fd.append('amount', form.amount);
      fd.append('paymentMode', form.paymentMode);
      fd.append('transactionReference', form.transactionReference);
      fd.append('employeeNotes', form.employeeNotes);
      if (proofFile) fd.append('file', proofFile);
      await api.post('/verification-queue', fd);
      setSubmitOpen(false);
      setProofFile(null);
      setForm({ applicationId: '', amount: '', paymentMode: 'NEFT', transactionReference: '', employeeNotes: '' });
      load();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Failed to submit payment proof');
    }
  };

  const handleReview = async () => {
    if (!reviewConfirm) return;
    await api.patch(`/verification-queue/${reviewConfirm.item._id}/review`, {
      status: reviewConfirm.status,
      adminRemarks,
    });
    setReviewConfirm(null);
    setAdminRemarks('');
    load();
  };

  const columns = [
    {
      key: 'applicationNumber',
      label: 'Application',
      render: (r) => (
        <div>
          <div className="font-mono text-xs font-bold text-navy-900">{r.applicationNumber}</div>
          <div className="text-[11px] text-slate-400">{r.proofCode}</div>
        </div>
      ),
    },
    { key: 'companyName', label: 'Company', render: (r) => <span className="font-semibold text-navy-900">{r.companyName}</span> },
    { key: 'employee', label: 'Employee', render: (r) => r.employee?.fullName || '—' },
    {
      key: 'proof',
      label: 'Payment Proof',
      render: (r) => (
        <div className="text-xs">
          <div className="font-bold text-navy-900">{formatINR(r.amount)} · {r.paymentMode}</div>
          <div className="text-slate-500">Ref: {r.transactionReference || '—'}</div>
          {r.proofDocument && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                downloadBlob(`/documents/${r.proofDocument._id}/download`, r.proofFilename || 'payment-proof.pdf');
              }}
              className="mt-0.5 inline-flex items-center gap-1 font-semibold text-navy-700 hover:text-gold-600"
            >
              <Download className="h-3 w-3" /> {r.proofFilename || 'View Proof'}
            </button>
          )}
        </div>
      ),
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    { key: 'createdAt', label: 'Created Date', render: (r) => <span className="text-xs">{formatISTDate(r.createdAt)}</span> },
    {
      key: 'action',
      label: 'Action',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          {canApprove && r.status !== 'Approved' ? (
            <>
              <button
                type="button"
                onClick={() => setReviewConfirm({ item: r, status: 'Approved' })}
                className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
              </button>
              <button
                type="button"
                onClick={() => setReviewConfirm({ item: r, status: 'Additional Proof Required' })}
                className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <AlertCircle className="h-3.5 w-3.5" /> Need Proof
              </button>
              <button
                type="button"
                onClick={() => setReviewConfirm({ item: r, status: 'Rejected' })}
                className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-3.5 w-3.5" /> Reject
              </button>
            </>
          ) : (
            <span className="text-xs text-slate-500">
              {r.adminRemarks || (r.status === 'Pending Verification' ? 'Awaiting Admin' : r.reviewedBy?.fullName || 'Reviewed')}
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        Verification Queue <span className="mx-1">&gt;</span> <span className="font-semibold text-navy-800">List</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-navy-900">Verification Queue</h1>
            <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {items.length} records
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Payment proofs waiting for administrative verification</p>
        </div>
        <button type="button" onClick={() => setSubmitOpen(true)} className="fb-btn-primary">
          <Plus className="h-4 w-4" /> Submit Payment Proof
        </button>
      </div>

      <EnterpriseTableView
        columns={columns}
        rows={items}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search application, company, UTR..."
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        groupByOptions={[
          { key: 'status', label: 'Status' },
          { key: 'companyName', label: 'Company' },
        ]}
        activeFilterCount={statusFilter ? 1 : 0}
        filterContent={
          <div className="space-y-2 text-xs">
            <label className="fb-label">Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="fb-input py-1 text-xs">
              <option value="">All Statuses</option>
              <option value="Pending Verification">Pending Verification</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Additional Proof Required">Additional Proof Required</option>
            </select>
          </div>
        }
        emptyTitle="No payment proofs are pending verification."
        emptySubtitle="Submit a payment proof from an application to track administrative review here."
        renderGridCard={(r) => (
          <div className="fb-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-navy-800">{r.applicationNumber}</span>
              <StatusBadge value={r.status} />
            </div>
            <div className="font-bold text-navy-900">{r.companyName}</div>
            <div className="text-xs text-slate-600">Amount: <strong>{formatINR(r.amount)}</strong> · {r.paymentMode}</div>
            <div className="text-xs text-slate-400">UTR: {r.transactionReference || '—'}</div>
          </div>
        )}
      />

      <Modal open={submitOpen} onClose={() => setSubmitOpen(false)} title="Submit Payment Proof for Verification">
        <form onSubmit={handleSubmitProof} className="space-y-3">
          {err && <div className="rounded bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">{err}</div>}
          <div>
            <label className="fb-label">Application *</label>
            <select required value={form.applicationId} onChange={(e) => setForm({ ...form, applicationId: e.target.value })} className="fb-input">
              <option value="">Select Application</option>
              {apps.map((a) => (
                <option key={a._id} value={a._id}>{a.applicationId} — {a.clientName} ({a.serviceName})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="fb-label">Amount Paid (INR) *</label><input type="number" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="fb-input" /></div>
            <div>
              <label className="fb-label">Payment Mode</label>
              <select value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })} className="fb-input">
                {['UPI', 'NEFT', 'RTGS', 'IMPS', 'Bank Transfer', 'Cheque', 'Card'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div><label className="fb-label">UTR / Transaction Reference *</label><input required value={form.transactionReference} onChange={(e) => setForm({ ...form, transactionReference: e.target.value })} className="fb-input" placeholder="e.g. HDFCN20261208001" /></div>
          <div><label className="fb-label">Attach Receipt / Screenshot (PDF, JPG, PNG)</label><input type="file" onChange={(e) => setProofFile(e.target.files?.[0])} className="fb-input" /></div>
          <div><label className="fb-label">Employee Notes</label><textarea rows={2} value={form.employeeNotes} onChange={(e) => setForm({ ...form, employeeNotes: e.target.value })} className="fb-input" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSubmitOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary"><FileText className="h-4 w-4" /> Submit Proof</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(reviewConfirm)} onClose={() => setReviewConfirm(null)} title={`Confirm Review: ${reviewConfirm?.status}`} maxWidth="max-w-md">
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Reviewing <strong>{reviewConfirm?.item?.proofCode}</strong> ({reviewConfirm?.item?.companyName} — {formatINR(reviewConfirm?.item?.amount)}).
          </p>
          <div>
            <label className="fb-label">Admin Remarks</label>
            <textarea rows={2} value={adminRemarks} onChange={(e) => setAdminRemarks(e.target.value)} className="fb-input" placeholder="Bank statement match or reason..." />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewConfirm(null)} className="fb-btn-secondary">Cancel</button>
            <button type="button" onClick={handleReview} className="fb-btn-primary">Confirm {reviewConfirm?.status}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
