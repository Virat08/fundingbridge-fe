import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserCheck, CalendarPlus, Send, FileUp, Download, MessageSquarePlus, Clock, ShieldCheck } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { FintechPageTransition } from '../../components/common/MotionPrimitives';
import { formatINR, formatISTDate, SPREADSHEET_LEAD_STATUSES, LEAD_ACTIVITY_TYPES, DOCUMENT_CATEGORIES } from '../../utils/formatters';

export default function LeadDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const isSupervisor = ['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER'].includes(user?.role);

  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [statusConfigs, setStatusConfigs] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [fuStatus, setFuStatus] = useState('');
  const [activityType, setActivityType] = useState('Follow-up Call');
  const [remarks, setRemarks] = useState('');
  const [remarks2, setRemarks2] = useState('');
  const [remarks3, setRemarks3] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [nextFollowUpTime, setNextFollowUpTime] = useState('');
  const [fuDocFile, setFuDocFile] = useState(null);
  const [fuDocCategory, setFuDocCategory] = useState('Other Supporting Documents');
  const [fuError, setFuError] = useState('');
  const [fuSuccess, setFuSuccess] = useState('');
  const [savingFollowUp, setSavingFollowUp] = useState(false);

  const [noteText, setNoteText] = useState('');
  const [mgmtNoteText, setMgmtNoteText] = useState('');
  const [leadFollowUps, setLeadFollowUps] = useState([]);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [fuForm, setFuForm] = useState({ type: 'Callback', title: '', scheduledAt: '', notes: '' });
  const [convertOpen, setConvertOpen] = useState(false);
  const [convertForm, setConvertForm] = useState({ gstin: '', agreedFee: '' });
  const [docFile, setDocFile] = useState(null);
  const [docCategory, setDocCategory] = useState('Other Supporting Documents');

  const activeStatusOptions = useMemo(() => {
    const active = statusConfigs.filter((s) => s.isActive !== false).map((s) => s.name);
    return active.length > 0 ? active : SPREADSHEET_LEAD_STATUSES;
  }, [statusConfigs]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/leads/${id}`);
      const l = res.data.data.lead;
      setLead(l);
      setActivities(res.data.data.activities || []);
      setLeadFollowUps(res.data.data.followUps || []);
      setFuStatus(l.status || '');
      setRemarks(l.remarks || '');
      setRemarks2(l.remarks2 || '');
      setRemarks3(l.remarks3 || '');
      setNextFollowUpTime(l.nextFollowUpTime || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load lead');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    api.get('/leads/statuses').then((r) => setStatusConfigs(r.data.data || [])).catch(() => {});
    if (hasPermission('leads:assign')) {
      api.get('/employees').then((r) => setEmployees(r.data.data || [])).catch(() => {});
    }
  }, [load, hasPermission]);

  const handleFollowUpSubmit = async (e) => {
    e.preventDefault();
    if (savingFollowUp) return;
    setFuError('');
    setFuSuccess('');

    if (!fuStatus) {
      setFuError('Please select a lead status.');
      return;
    }
    const isNoContact = activityType === 'No-Contact Attempt' || fuStatus === 'Not Answered';
    if (!isNoContact && !String(remarks || '').trim() && !String(remarks2 || '').trim() && !String(remarks3 || '').trim()) {
      setFuError('Enter at least one remark (or choose "No-Contact Attempt" / "Not Answered").');
      return;
    }
    if ((fuStatus === 'Call Back' || activityType === 'Callback Scheduled') && (!nextFollowUpDate || !nextFollowUpTime)) {
      setFuError('Next Follow-up Date and Time are mandatory for Call Back.');
      return;
    }

    setSavingFollowUp(true);
    try {
      await api.post(`/leads/${id}/followup`, {
        activityType,
        status: fuStatus,
        remarks,
        remarks2,
        remarks3,
        nextFollowUpDate: nextFollowUpDate || undefined,
        nextFollowUpTime: nextFollowUpTime || undefined,
      });

      if (fuDocFile) {
        const fd = new FormData();
        fd.append('file', fuDocFile);
        fd.append('title', fuDocFile.name);
        fd.append('category', fuDocCategory);
        fd.append('leadId', id);
        await api.post('/documents', fd);
      }

      setNextFollowUpDate('');
      setFuDocFile(null);
      setFuSuccess('Follow-up logged to permanent lead activity history.');
      load();
    } catch (err) {
      setFuError(err.response?.data?.message || 'Unable to log follow-up');
    } finally {
      setSavingFollowUp(false);
    }
  };

  const handleAddManagementNote = async (e) => {
    e.preventDefault();
    if (!mgmtNoteText.trim()) return;
    await api.post(`/leads/${id}/management-note`, { text: mgmtNoteText });
    setMgmtNoteText('');
    load();
  };

  const handleAssign = async (assignedTo) => {
    if (!assignedTo) return;
    await api.patch(`/leads/${id}/assign`, { assignedTo });
    load();
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    await api.post(`/leads/${id}/notes`, { text: noteText });
    setNoteText('');
    load();
  };

  const handleScheduleFollowUp = async (e) => {
    e.preventDefault();
    await api.post('/follow-ups', { leadId: id, ...fuForm });
    setFollowUpOpen(false);
    setFuForm({ type: 'Callback', title: '', scheduledAt: '', notes: '' });
    load();
  };

  const handleConvert = async (e) => {
    e.preventDefault();
    const res = await api.post(`/clients/convert/${id}`, {
      gstin: convertForm.gstin,
      ...(convertForm.agreedFee ? { agreedFee: Number(convertForm.agreedFee) } : {}),
    });
    setConvertOpen(false);
    navigate(`/clients/${res.data.data.client._id}`);
  };

  const handleDocUpload = async (e) => {
    e.preventDefault();
    if (!docFile) return;
    const form = new FormData();
    form.append('file', docFile);
    form.append('title', docFile.name);
    form.append('category', docCategory);
    form.append('leadId', id);
    await api.post('/documents', form);
    setDocFile(null);
    load();
  };

  if (loading) return <div className="p-8 text-center text-ink-secondary">Loading lead details...</div>;
  if (error || !lead) return <div className="p-8 text-center text-semantic-danger">{error || 'Lead not found'}</div>;

  return (
    <FintechPageTransition className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate('/leads')} className="fb-btn-secondary px-3 py-1.5">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-ink-primary">{lead.clientName || lead.contactPerson || lead.businessName}</h1>
              <StatusBadge value={lead.status} />
              {lead.ageing && <StatusBadge value={lead.ageing.category} />}
              {lead.followUpStatus && lead.followUpStatus !== 'None' && <StatusBadge value={lead.followUpStatus} />}
            </div>
            <p className="text-xs text-ink-secondary">
              {lead.leadId} · {lead.mobile} {lead.companyName ? `· ${lead.companyName}` : ''} · Activities: {lead.activityCount || 0}
              {lead.ageing ? ` · ${lead.ageing.days}d since update` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setFollowUpOpen(true)} className="fb-btn-secondary text-xs">
            <CalendarPlus className="h-4 w-4" /> Schedule Follow-up
          </button>
          {lead.convertedClient ? (
            <button
              type="button"
              onClick={() => navigate(`/clients/${lead.convertedClient._id}`)}
              className="fb-btn-gold text-xs"
            >
              View Client ({lead.convertedClient.clientId})
            </button>
          ) : (
            <button type="button" onClick={() => setConvertOpen(true)} className="fb-btn-gold text-xs">
              <UserCheck className="h-4 w-4" /> Convert to Client
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Exact 11-Column Structured Record */}
          <div className="fb-card p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wide">Lead Record Details</h2>
              {hasPermission('leads:assign') && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase text-ink-secondary">Alloted To:</span>
                  <select
                    value={lead.assignedTo?._id || ''}
                    onChange={(e) => handleAssign(e.target.value)}
                    className="fb-input py-1 text-xs w-48"
                  >
                    <option value="">Unassigned</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>{emp.fullName}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">1. Date</div>
                <div className="font-semibold text-ink-primary mt-0.5">{formatISTDate(lead.leadCreationDate || lead.createdAt)}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">2. Client Name</div>
                <div className="font-semibold text-ink-primary mt-0.5">{lead.clientName || lead.contactPerson || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">3. Contact No.</div>
                <div className="font-semibold font-mono text-ink-primary mt-0.5">{lead.mobile}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">4. Email</div>
                <div className="font-semibold text-ink-primary mt-0.5 break-all">{lead.email || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">5. Company Name</div>
                <div className="font-semibold text-ink-primary mt-0.5">{lead.companyName || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">6. Address</div>
                <div className="font-semibold text-ink-primary mt-0.5">{lead.address || [lead.city, lead.state].filter(Boolean).join(', ') || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">7. Alloted To</div>
                <div className="font-semibold text-gold-400 mt-0.5">{lead.assignedTo?.fullName || lead.allottedToName || 'Unassigned'}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">Service / Funding</div>
                <div className="font-semibold text-ink-primary mt-0.5">
                  {lead.interestedService?.name || lead.interestedServiceName || '—'} {lead.requiredFundingAmount > 0 ? `(${formatINR(lead.requiredFundingAmount, true)})` : ''}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">Next Follow-up</div>
                <div className="font-semibold text-ink-primary mt-0.5">
                  {lead.nextFollowUpDate
                    ? `${formatISTDate(lead.nextFollowUpDate)}${lead.nextFollowUpTime ? ` (${lead.nextFollowUpTime} IST)` : ''}`
                    : 'Not scheduled'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">First / Last Contact</div>
                <div className="font-semibold text-ink-primary mt-0.5 text-xs">
                  {lead.lastContactDate ? formatISTDate(lead.lastContactDate, true) : 'No contact recorded'}
                </div>
              </div>
            </div>
          </div>

          {/* Update Status & 3 Remarks Card (Permanently logs LeadActivity) */}
          <div className="fb-card p-5 space-y-4">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wide flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-gold-400" />
              Update Follow-up Status & Remarks (I / II / III)
            </h2>

            {fuError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 font-medium">{fuError}</div>
            )}
            {fuSuccess && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-700 font-medium">{fuSuccess}</div>
            )}

            <form onSubmit={handleFollowUpSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="fb-label">Activity Type *</label>
                  <select value={activityType} onChange={(e) => setActivityType(e.target.value)} className="fb-input">
                    {LEAD_ACTIVITY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="fb-label">8. Status *</label>
                  <select
                    value={fuStatus}
                    onChange={(e) => {
                      const next = e.target.value;
                      setFuStatus(next);
                      if (next === 'Call Back') setActivityType('Callback Scheduled');
                      else if (next === 'Docs Recieve') setActivityType('Document Received');
                      else if (next === 'Not Answered') setActivityType('No-Contact Attempt');
                    }}
                    className="fb-input"
                  >
                    <option value="">Select Status...</option>
                    {activeStatusOptions.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                className={`rounded-xl border p-3 ${
                  fuStatus === 'Call Back' || activityType === 'Callback Scheduled'
                    ? 'border-gold-500/40 bg-gold-50/40'
                    : 'border-hairline bg-slate-50/40'
                }`}
              >
                <div className="text-[11px] font-bold uppercase text-ink-secondary mb-2">
                  {fuStatus === 'Call Back' || activityType === 'Callback Scheduled'
                    ? 'Callback Schedule (Date & Time Mandatory)'
                    : 'Next Follow-up Schedule (Optional)'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="fb-label">Next Follow-up Date {fuStatus === 'Call Back' ? '*' : ''}</label>
                    <input
                      type="date"
                      required={fuStatus === 'Call Back'}
                      value={nextFollowUpDate}
                      onChange={(e) => setNextFollowUpDate(e.target.value)}
                      className="fb-input"
                    />
                  </div>
                  <div>
                    <label className="fb-label">Next Follow-up Time {fuStatus === 'Call Back' ? '*' : ''}</label>
                    <input
                      type="time"
                      required={fuStatus === 'Call Back'}
                      value={nextFollowUpTime}
                      onChange={(e) => setNextFollowUpTime(e.target.value)}
                      className="fb-input"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="fb-label">
                  9. Remarks {activityType === 'No-Contact Attempt' || fuStatus === 'Not Answered' ? '(Optional)' : '*'}
                </label>
                <textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} className="fb-input" placeholder="Initial call feedback / requirement..." />
              </div>
              <div>
                <label className="fb-label">10. Remarks II</label>
                <textarea rows={2} value={remarks2} onChange={(e) => setRemarks2(e.target.value)} className="fb-input" placeholder="Second follow-up notes..." />
              </div>
              <div>
                <label className="fb-label">11. Remarks III</label>
                <textarea rows={2} value={remarks3} onChange={(e) => setRemarks3(e.target.value)} className="fb-input" placeholder="Third follow-up / final disposition..." />
              </div>

              {(fuStatus === 'Docs Recieve' || activityType === 'Document Received') && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
                  <div className="text-[11px] font-bold uppercase text-semantic-success">
                    Optional Document Receipt Attachment
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select value={fuDocCategory} onChange={(e) => setFuDocCategory(e.target.value)} className="fb-input text-xs">
                      {DOCUMENT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <input type="file" onChange={(e) => setFuDocFile(e.target.files?.[0] || null)} className="fb-input text-xs" />
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button type="submit" disabled={savingFollowUp} className="fb-btn-gold">
                  {savingFollowUp ? 'Saving Follow-up...' : 'Save Status & Log History'}
                </button>
              </div>
            </form>
          </div>

          {/* Management Supervision Notes (Admin / Super Admin / Manager ONLY) */}
          {isSupervisor && (
            <div className="fb-card p-5 space-y-3 border-gold-500/30">
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wide flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gold-400" />
                Management Supervision Notes (Hidden from Sales Executives)
              </h2>
              <form onSubmit={handleAddManagementNote} className="flex gap-2">
                <input
                  type="text"
                  value={mgmtNoteText}
                  onChange={(e) => setMgmtNoteText(e.target.value)}
                  placeholder="Add supervisor instruction or accountability note..."
                  className="fb-input flex-1"
                />
                <button type="submit" className="fb-btn-gold text-xs">
                  Add Supervision Note
                </button>
              </form>
              <div className="space-y-2">
                {(lead.managementNotes || []).slice().reverse().map((mn, i) => (
                  <div key={i} className="rounded-lg bg-gold-500/10 border border-gold-500/25 p-3 text-xs">
                    <p className="text-ink-primary font-medium">{mn.text}</p>
                    <p className="mt-1 text-[11px] text-ink-secondary">
                      {mn.addedByName || mn.addedBy?.fullName || 'Supervisor'} · {formatISTDate(mn.addedAt, true)}
                    </p>
                  </div>
                ))}
                {(!lead.managementNotes || lead.managementNotes.length === 0) && (
                  <p className="text-xs text-ink-secondary">No management supervision notes yet.</p>
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="fb-card p-5 space-y-4">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wide">Quick Notes</h2>
            <form onSubmit={handleAddNote} className="flex gap-2">
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add timestamped discussion note..."
                className="fb-input flex-1"
              />
              <button type="submit" className="fb-btn-primary">
                <Send className="h-4 w-4" /> Add
              </button>
            </form>
            <div className="space-y-2.5">
              {(lead.notes || []).slice().reverse().map((n, i) => (
                <div key={i} className="rounded-lg bg-slate-50 border border-hairline p-3 text-sm">
                  <p className="text-ink-primary">{n.text}</p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {n.addedBy?.fullName || 'Team'} · {formatISTDate(n.addedAt, true)}
                  </p>
                </div>
              ))}
              {(!lead.notes || lead.notes.length === 0) && <p className="text-xs text-ink-secondary">No additional discussion notes.</p>}
            </div>
          </div>

          {/* Documents */}
          <div className="fb-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wide">Lead Documents</h2>
            <form onSubmit={handleDocUpload} className="flex flex-wrap items-center gap-2">
              <select value={docCategory} onChange={(e) => setDocCategory(e.target.value)} className="fb-input w-auto">
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input type="file" onChange={(e) => setDocFile(e.target.files?.[0])} className="fb-input flex-1" />
              <button type="submit" disabled={!docFile} className="fb-btn-secondary">
                <FileUp className="h-4 w-4" /> Upload
              </button>
            </form>
            <div className="space-y-2">
              {(lead.documents || []).map((d) => (
                <div key={d._id} className="flex items-center justify-between rounded-lg border border-hairline px-3 py-2 text-xs">
                  <div>
                    <span className="font-semibold text-ink-primary">{d.title}</span>
                    <span className="ml-2 text-ink-secondary">({d.category})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(`/documents/${d._id}/download`, d.title)}
                    className="text-gold-400 hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Permanent Lead Activity History */}
        <div className="space-y-5">
          {leadFollowUps.length > 0 && (
            <div className="fb-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wide flex items-center gap-2">
                <CalendarPlus className="h-4 w-4 text-gold-400" /> Scheduled Callbacks
              </h2>
              <div className="space-y-2">
                {leadFollowUps.slice(0, 5).map((fu) => (
                  <div key={fu._id} className="rounded-lg border border-hairline p-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink-primary">{fu.title}</span>
                      <StatusBadge value={fu.displayStatus || fu.status} />
                    </div>
                    <div className="text-[11px] text-ink-secondary">
                      {formatISTDate(fu.scheduledAt)} {fu.followUpTime ? `· ${fu.followUpTime} IST` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="fb-card p-5">
            <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wide mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4 text-gold-400" /> Permanent Activity History ({activities.length})
            </h2>
            <div className="space-y-4">
              {activities.map((a) => (
                <div key={a._id} className="relative pl-4 border-l-2 border-gold-400 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="inline-block rounded bg-navy-800/50 border border-hairline px-1.5 py-0.5 text-[10px] font-semibold text-gold-400">
                      {a.activityType || a.actionType}
                    </span>
                    <span className="text-[10px] font-mono text-ink-secondary">{a.leadCode || lead.leadId}</span>
                  </div>
                  <div className="font-semibold text-ink-primary">{a.description}</div>
                  {(a.previousStatus !== undefined && a.updatedStatus !== undefined && (a.previousStatus || a.updatedStatus)) && (
                    <div className="text-[11px] text-ink-secondary">
                      Status: <span className="font-medium">{a.previousStatus || 'Blank'}</span> →{' '}
                      <strong className="text-gold-400">{a.updatedStatus || 'Blank'}</strong>
                    </div>
                  )}
                  {(a.remarksEntered || a.remarks2Entered || a.remarks3Entered) && (
                    <div className="rounded bg-slate-50 border border-hairline px-2 py-1 text-[11px] text-ink-primary space-y-0.5">
                      {a.remarksEntered && <div>{a.remarksEntered}</div>}
                      {a.remarks2Entered && <div className="text-ink-secondary">R2: {a.remarks2Entered}</div>}
                      {a.remarks3Entered && <div className="text-ink-secondary">R3: {a.remarks3Entered}</div>}
                    </div>
                  )}
                  {a.nextFollowUpDate && (
                    <div className="text-[11px] text-semantic-info">
                      Next Follow-up: {formatISTDate(a.nextFollowUpDate)}{a.followUpTime ? ` at ${a.followUpTime} IST` : ''}
                    </div>
                  )}
                  <div className="text-[11px] text-ink-secondary">
                    {a.employeeName || a.performedBy?.fullName || 'System'}
                    {a.employeeCode ? ` (${a.employeeCode})` : ''} · {formatISTDate(a.createdAt, true)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Follow-up Modal */}
      <Modal open={followUpOpen} onClose={() => setFollowUpOpen(false)} title="Schedule Follow-up">
        <form onSubmit={handleScheduleFollowUp} className="space-y-3">
          <div>
            <label className="fb-label">Type</label>
            <select value={fuForm.type} onChange={(e) => setFuForm({ ...fuForm, type: e.target.value })} className="fb-input">
              <option value="Callback">Callback</option>
              <option value="Meeting">Meeting</option>
              <option value="Document Follow-up">Document Follow-up</option>
              <option value="Proposal Follow-up">Proposal Follow-up</option>
            </select>
          </div>
          <div>
            <label className="fb-label">Title *</label>
            <input required value={fuForm.title} onChange={(e) => setFuForm({ ...fuForm, title: e.target.value })} className="fb-input" placeholder="Call to collect financial statements" />
          </div>
          <div>
            <label className="fb-label">Scheduled Date & Time *</label>
            <input type="datetime-local" required value={fuForm.scheduledAt} onChange={(e) => setFuForm({ ...fuForm, scheduledAt: e.target.value })} className="fb-input" />
          </div>
          <div>
            <label className="fb-label">Notes</label>
            <textarea value={fuForm.notes} onChange={(e) => setFuForm({ ...fuForm, notes: e.target.value })} rows={2} className="fb-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFollowUpOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Save Reminder</button>
          </div>
        </form>
      </Modal>

      {/* Convert Modal */}
      <Modal open={convertOpen} onClose={() => setConvertOpen(false)} title="Convert Lead to Client">
        <form onSubmit={handleConvert} className="space-y-3">
          <p className="text-xs text-ink-secondary">
            Converting <strong>{lead.clientName || lead.businessName}</strong> will create or link an existing client profile without duplication.
          </p>
          <div>
            <label className="fb-label">Client GSTIN (Optional)</label>
            <input value={convertForm.gstin} onChange={(e) => setConvertForm({ ...convertForm, gstin: e.target.value })} className="fb-input" placeholder="09AAACF0000A1Z5" />
          </div>
          <div>
            <label className="fb-label">Agreed Fee (Base INR, Optional)</label>
            <input type="number" value={convertForm.agreedFee} onChange={(e) => setConvertForm({ ...convertForm, agreedFee: e.target.value })} className="fb-input" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setConvertOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-gold">Confirm Conversion</button>
          </div>
        </form>
      </Modal>
    </FintechPageTransition>
  );
}
