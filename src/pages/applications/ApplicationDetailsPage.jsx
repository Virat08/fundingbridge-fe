import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Send, FileUp, Download, Trash2 } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { FintechPageTransition } from '../../components/common/MotionPrimitives';
import { formatINR, formatISTDate, APPLICATION_STATUSES, DOCUMENT_CATEGORIES } from '../../utils/formatters';

export default function ApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [app, setApp] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [newStatus, setNewStatus] = useState('');
  const [statusRemark, setStatusRemark] = useState('');
  const [portalRef, setPortalRef] = useState('');
  const [verifiedOutcome, setVerifiedOutcome] = useState('');

  const [remarkType, setRemarkType] = useState('internal');
  const [remarkText, setRemarkText] = useState('');
  const [nextActionDate, setNextActionDate] = useState('');
  const [nextActionNote, setNextActionNote] = useState('');

  const [docFile, setDocFile] = useState(null);
  const [docCategory, setDocCategory] = useState('Application Documents');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/applications/${id}`);
      const a = res.data.data.application;
      setApp(a);
      setActivities(res.data.data.activities || []);
      setNewStatus(a.currentStatus);
      setPortalRef(a.portalReferenceNumber || '');
      setVerifiedOutcome(a.verifiedOutcomeAmount || '');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    await api.patch(`/applications/${id}/status`, {
      status: newStatus,
      remark: statusRemark,
      portalReferenceNumber: portalRef,
      ...(verifiedOutcome !== '' ? { verifiedOutcomeAmount: Number(verifiedOutcome) } : {}),
    });
    setStatusRemark('');
    load();
  };

  const handleAddRemark = async (e) => {
    e.preventDefault();
    if (!remarkText.trim()) return;
    await api.post(`/applications/${id}/remarks`, { type: remarkType, text: remarkText });
    setRemarkText('');
    load();
  };

  const handleNextAction = async (e) => {
    e.preventDefault();
    await api.patch(`/applications/${id}`, { nextActionDate, nextActionNote });
    load();
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docFile) return;
    const form = new FormData();
    form.append('file', docFile);
    form.append('title', docFile.name);
    form.append('category', docCategory);
    form.append('applicationId', id);
    await api.post('/documents', form);
    setDocFile(null);
    load();
  };

  const handleDeleteApp = async () => {
    await api.delete(`/applications/${id}`);
    setDeleteOpen(false);
    navigate('/applications');
  };

  if (loading || !app) return <div className="p-8 text-center text-slate-500">Loading application...</div>;

  const currentIdx = APPLICATION_STATUSES.indexOf(app.currentStatus);

  return (
    <FintechPageTransition className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate('/applications')} className="fb-btn-secondary px-3 py-1.5">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-navy-900">{app.applicationTitle}</h1>
              <StatusBadge value={app.currentStatus} />
              <StatusBadge value={app.verificationStatus || 'Not Submitted'} />
            </div>
            <p className="text-xs text-slate-500">
              <span className="font-mono font-semibold text-navy-800">{app.applicationId}</span> · Client: <strong>{app.clientName}</strong> · Service: {app.serviceName}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/verification-queue?applicationId=${app._id}`)}
            className="fb-btn-gold text-xs"
          >
            Submit Payment Proof
          </button>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Application
            </button>
          )}
        </div>
      </div>

      {/* Stage Milestone Strip */}
      <div className="fb-card p-4 overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {APPLICATION_STATUSES.slice(0, 11).map((st, idx) => {
            const done = idx <= currentIdx;
            return (
              <div
                key={st}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  done ? 'bg-navy-800 text-gold-300' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {done && <CheckCircle2 className="h-3 w-3" />}
                {st}
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Cards: Client, Service, Payment Details, Verification */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="fb-card p-4 space-y-1">
          <div className="font-bold uppercase text-slate-400 text-[10px]">Client Information</div>
          <div className="text-sm font-bold text-navy-900">{app.client?.clientName || app.clientName}</div>
          <div className="text-slate-600">{app.client?.contactPerson || app.contactPerson || '—'} · {app.client?.mobile || '—'}</div>
          <div className="text-slate-500">{app.client?.email || '—'}</div>
        </div>
        <div className="fb-card p-4 space-y-1">
          <div className="font-bold uppercase text-slate-400 text-[10px]">Service & Schemes</div>
          {Array.isArray(app.services) && app.services.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {app.services.map((s, idx) => (
                <span key={idx} className="inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: s.serviceColor || '#0F2547' }}>
                  {s.serviceName}
                </span>
              ))}
            </div>
          ) : (
            <div className="text-sm font-bold text-navy-900">{app.serviceName}</div>
          )}
          <div className="text-slate-600">
            Schemes:{' '}
            {Array.isArray(app.schemes) && app.schemes.length > 0
              ? app.schemes.join(', ')
              : app.schemeName || '—'}
          </div>
          <div className="text-slate-500">Service Deduction: {formatINR(app.serviceDeduction || 0)}</div>
        </div>
        <div className="fb-card p-4 space-y-1">
          <div className="font-bold uppercase text-slate-400 text-[10px]">Payment Details</div>
          <div className="text-sm font-bold text-navy-900">{formatINR(app.agreedAmount || 0)}</div>
          <div className="text-slate-600">Term: {app.paymentTerm || 'Term 1'}</div>
          <div className="pt-0.5"><StatusBadge value={app.paymentStatus || 'Pending'} /></div>
        </div>
        <div className="fb-card p-4 space-y-1">
          <div className="font-bold uppercase text-slate-400 text-[10px]">Verification & Outcome</div>
          <div className="pt-0.5"><StatusBadge value={app.verificationStatus || 'Not Submitted'} /></div>
          <div className="text-slate-600 pt-1">Funding Req: {formatINR(app.fundingRequired || 0)}</div>
          <div className="text-emerald-700 font-semibold">Verified Outcome: {formatINR(app.verifiedOutcomeAmount || 0)}</div>
        </div>
      </div>

      {/* Payment Terms Schedule + Employee Ownership + Identification */}
      {(app.paymentTerms?.length > 0 || app.assignedTo || app.closeByEmployee || app.identification?.aadhaar || app.identification?.pan || app.identification?.gstin) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          {app.paymentTerms?.length > 0 && (
            <div className="fb-card p-4 space-y-2">
              <div className="font-bold uppercase text-navy-900">Payment Terms Schedule</div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {app.paymentTerms.map((t, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-2 bg-white">
                    <div>
                      <span className="font-bold text-navy-900">{t.termLabel}</span>
                      {t.serviceName && <span className="ml-2 text-slate-500">({t.serviceName})</span>}
                      {t.dueDate && <div className="text-[11px] text-slate-400">Due: {formatISTDate(t.dueDate)}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-navy-900">{formatINR(t.amount)}</span>
                      <StatusBadge value={t.paymentStatus || 'Pending'} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="fb-card p-4 space-y-3">
            <div>
              <div className="font-bold uppercase text-navy-900 mb-1.5">Employee Ownership & Share</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-lg bg-navy-50/50 border border-navy-100 p-2.5 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Client Owner (Whose Client)</span>
                  <strong className="text-navy-900">
                    {app.assignedTo?.fullName ? `${app.assignedTo.fullName} (${app.assignedTo.employeeId})` : '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Closed By (Employee)</span>
                  <strong className="text-navy-900">
                    {app.closeByEmployee?.fullName
                      ? `${app.closeByEmployee.fullName} (${app.closeByEmployee.employeeId})`
                      : app.assignedTo?.fullName || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Deal Closer Share</span>
                  <strong className="text-emerald-700">
                    {app.shareGivenPercent ? `${app.shareGivenPercent}% (` : ''}
                    {formatINR(app.sharedGiven || 0)}
                    {app.shareGivenPercent ? ')' : ''}
                  </strong>
                </div>
              </div>
            </div>
            <div>
              <div className="font-bold uppercase text-navy-900 mb-1.5">Client & Business Identification</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div><span className="text-slate-400">Aadhaar Card:</span> <strong className="font-mono">{app.identification?.aadhaar || app.client?.aadhaarNumber || '—'}</strong></div>
                <div><span className="text-slate-400">PAN Card:</span> <strong className="font-mono">{app.identification?.pan || app.client?.businessDetails?.pan || '—'}</strong></div>
                <div><span className="text-slate-400">GSTIN:</span> <strong className="font-mono">{app.identification?.gstin || app.client?.gstin || '—'}</strong></div>
                {app.identification?.cin && <div><span className="text-slate-400">CIN:</span> <strong className="font-mono">{app.identification.cin}</strong></div>}
                {app.identification?.udyamNumber && <div><span className="text-slate-400">Udyam:</span> <strong className="font-mono">{app.identification.udyamNumber}</strong></div>}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Status Control */}
          <div className="fb-card p-5 space-y-4">
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">Status Transition & Reference</h2>
            <form onSubmit={handleStatusUpdate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="fb-label">Current Stage</label>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="fb-input">
                  {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="fb-label">Portal Reference Number</label>
                <input value={portalRef} onChange={(e) => setPortalRef(e.target.value)} className="fb-input" placeholder="Official portal ARN / Ref" />
              </div>
              <div>
                <label className="fb-label">Verified Outcome Amount (INR)</label>
                <input type="number" value={verifiedOutcome} onChange={(e) => setVerifiedOutcome(e.target.value)} className="fb-input" />
              </div>
              <div>
                <label className="fb-label">Status Change Remark</label>
                <input value={statusRemark} onChange={(e) => setStatusRemark(e.target.value)} className="fb-input" />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button type="submit" className="fb-btn-primary">Update Status & Log History</button>
              </div>
            </form>
          </div>

          {/* Next Action Date */}
          <div className="fb-card p-5">
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide mb-3">Next Action Date</h2>
            <form onSubmit={handleNextAction} className="flex flex-wrap gap-2">
              <input type="date" value={nextActionDate} onChange={(e) => setNextActionDate(e.target.value)} className="fb-input w-auto" />
              <input value={nextActionNote} onChange={(e) => setNextActionNote(e.target.value)} placeholder="Next action note..." className="fb-input flex-1" />
              <button type="submit" className="fb-btn-secondary">Set Next Action</button>
            </form>
            {app.nextActionDate && (
              <p className="mt-2 text-xs text-navy-700">
                Scheduled: <strong>{formatISTDate(app.nextActionDate)}</strong> — {app.nextActionNote}
              </p>
            )}
          </div>

          {/* Internal & Client Remarks */}
          <div className="fb-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">Internal & Client Remarks</h2>
            <form onSubmit={handleAddRemark} className="flex flex-wrap gap-2">
              <select value={remarkType} onChange={(e) => setRemarkType(e.target.value)} className="fb-input w-auto">
                <option value="internal">Internal Remark</option>
                <option value="client">Client Remark</option>
              </select>
              <input value={remarkText} onChange={(e) => setRemarkText(e.target.value)} placeholder="Add remark..." className="fb-input flex-1" />
              <button type="submit" className="fb-btn-primary"><Send className="h-4 w-4" /> Add</button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">Internal Remarks</div>
                {(app.internalRemarks || []).slice().reverse().map((r, i) => (
                  <div key={i} className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-xs">
                    <p>{r.text}</p>
                    <span className="text-[11px] text-slate-400">{r.addedBy?.fullName} · {formatISTDate(r.addedAt, true)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">Client Remarks</div>
                {(app.clientRemarks || []).slice().reverse().map((r, i) => (
                  <div key={i} className="rounded-lg bg-amber-50/50 border border-amber-200 p-2.5 text-xs">
                    <p>{r.text}</p>
                    <span className="text-[11px] text-slate-400">{r.addedBy?.fullName} · {formatISTDate(r.addedAt, true)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Document Checklist */}
          <div className="fb-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">Document Checklist</h2>
            <form onSubmit={handleUploadDoc} className="flex flex-wrap gap-2">
              <select value={docCategory} onChange={(e) => setDocCategory(e.target.value)} className="fb-input w-auto">
                {DOCUMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="file" onChange={(e) => setDocFile(e.target.files?.[0])} className="fb-input flex-1" />
              <button type="submit" disabled={!docFile} className="fb-btn-secondary"><FileUp className="h-4 w-4" /> Upload</button>
            </form>
            <div className="space-y-2">
              {(app.documents || []).map((d) => (
                <div key={d._id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs">
                  <span><strong>{d.title}</strong> ({d.category})</span>
                  <button
                    type="button"
                    onClick={() => downloadBlob(`/documents/${d._id}/download`, d.title)}
                    className="text-navy-700 font-semibold inline-flex items-center gap-1"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Activity Timeline */}
        <div className="fb-card p-5">
          <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide mb-4">Activity Timeline</h2>
          <div className="space-y-4">
            {activities.map((a) => (
              <div key={a._id} className="relative pl-4 border-l-2 border-gold-500 text-xs">
                <div className="font-semibold text-navy-900">{a.description}</div>
                <div className="mt-0.5 text-slate-500">
                  {a.performedBy?.fullName || 'System'} · {formatISTDate(a.createdAt, true)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteApp}
        title="Delete Application"
        message={`Permanently delete application ${app.applicationId} (${app.clientName})? Any unpaid linked proforma invoice will also be removed cleanly.`}
        confirmLabel="Delete Application"
      />
    </FintechPageTransition>
  );
}
