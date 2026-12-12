import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Paperclip,
  CreditCard,
  Users,
  IdCard,
  AlignLeft,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../services/api';
import AddClientModal from '../../components/modules/AddClientModal';
import { FintechPageTransition } from '../../components/common/MotionPrimitives';
import { formatINR } from '../../utils/formatters';

function round2(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

export default function CreateApplicationPage() {
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [maxTermsAllowed, setMaxTermsAllowed] = useState(6);

  // General Section
  const [clientId, setClientId] = useState('');
  const [applicationAmount, setApplicationAmount] = useState('');
  const [applicationDate, setApplicationDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Add Client Modal
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [successBanner, setSuccessBanner] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Active Tab: payment_terms | ownership | identification | description
  const [activeTab, setActiveTab] = useState('payment_terms');

  // TAB 1: Payment Terms
  const [gstMode, setGstMode] = useState('inclusive'); // inclusive | exclusive
  const [gstPercent, setGstPercent] = useState(18);
  const [terms, setTerms] = useState([
    {
      termLabel: 'Term 1',
      amount: '',
      serviceId: '',
      dueDate: '',
      paymentStatus: 'Pending',
      proofFile: null,
    },
  ]);

  // TAB 2: Ownership
  const [owners, setOwners] = useState([
    { name: '', designation: 'Director', ownershipPercent: 100, din: '', contact: '' },
  ]);

  // TAB 3: Identification
  const [identification, setIdentification] = useState({
    pan: '',
    gstin: '',
    cin: '',
    udyamNumber: '',
    startupIndiaNumber: '',
    otherRegistrations: '',
  });

  // TAB 4: Description
  const [desc, setDesc] = useState({
    applicationTitle: '',
    applicationDescription: '',
    fundingRequired: '',
    schemeName: '',
    projectDetails: '',
    internalRemarksText: '',
    specialInstructions: '',
  });

  useEffect(() => {
    api.get('/clients', { params: { limit: 200 } }).then((r) => setClients(r.data.data.items || [])).catch(() => {});
    api.get('/services', { params: { activeOnly: 'true' } }).then((r) => setServices(r.data.data || [])).catch(() => {});
    api
      .get('/settings/public-config')
      .then((r) => {
        const ps = r.data.data?.settings?.paymentSettings;
        if (ps?.maxPaymentTermsAllowed) setMaxTermsAllowed(ps.maxPaymentTermsAllowed);
        if (ps?.defaultGstPercent !== undefined) setGstPercent(ps.defaultGstPercent);
      })
      .catch(() => {});
  }, []);

  // Auto-populate identification from selected client if blank
  const handleSelectClient = (cid, clientList = clients) => {
    setClientId(cid);
    const c = clientList.find((x) => x._id === cid);
    if (c) {
      setIdentification((prev) => ({
        ...prev,
        pan: prev.pan || c.businessDetails?.pan || '',
        gstin: prev.gstin || c.gstin || '',
        cin: prev.cin || c.businessDetails?.cin || '',
        udyamNumber: prev.udyamNumber || c.businessDetails?.udyamNumber || '',
      }));
    }
  };

  const handleNewClientSelected = (newClient) => {
    setClients((prev) => {
      const exists = prev.some((c) => c._id === newClient._id);
      return exists ? prev : [newClient, ...prev];
    });
    handleSelectClient(newClient._id, [newClient, ...clients]);
    setClientModalOpen(false);
    setSuccessBanner(`Client ${newClient.clientName} (${newClient.clientId}) selected in application form.`);
    setTimeout(() => setSuccessBanner(''), 5000);
  };

  const addTermRow = () => {
    if (terms.length >= maxTermsAllowed) return;
    setTerms((prev) => [
      ...prev,
      {
        termLabel: `Term ${prev.length + 1}`,
        amount: '',
        serviceId: prev[0]?.serviceId || '',
        dueDate: '',
        paymentStatus: 'Pending',
        proofFile: null,
      },
    ]);
  };

  const updateTerm = (idx, patch) => {
    setTerms((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        if (patch.serviceId !== undefined && patch.serviceId) {
          const svc = services.find((s) => s._id === patch.serviceId);
          if (svc && (next.amount === '' || Number(next.amount) === 0)) {
            const sp = svc.sellingPrice ?? svc.basePrice;
            if (sp) {
              next.amount =
                gstMode === 'inclusive'
                  ? round2(sp * (1 + (svc.gstPercent ?? gstPercent) / 100))
                  : round2(sp);
            }
          }
        }
        return next;
      })
    );
  };

  const removeTerm = (idx) => {
    if (terms.length <= 1) return;
    setTerms((prev) => prev.filter((_, i) => i !== idx));
  };

  const calc = useMemo(() => {
    let totalExclGst = 0;
    let totalGst = 0;
    let totalAllocated = 0;
    let totalDeduction = 0;

    const rows = terms.map((t) => {
      const svc = services.find((s) => s._id === t.serviceId);
      const rate = Number(svc?.gstPercent ?? gstPercent);
      const entered = Number(t.amount || 0);
      let excl = 0;
      let gst = 0;
      let incl = 0;

      if (gstMode === 'inclusive') {
        incl = round2(entered);
        excl = rate > 0 ? round2(incl / (1 + rate / 100)) : incl;
        gst = round2(incl - excl);
      } else {
        excl = round2(entered);
        gst = round2((excl * rate) / 100);
        incl = round2(excl + gst);
      }
      totalExclGst = round2(totalExclGst + excl);
      totalGst = round2(totalGst + gst);
      totalAllocated = round2(totalAllocated + incl);
      if (svc?.serviceDeduction) totalDeduction = round2(totalDeduction + Number(svc.serviceDeduction));
      return { excl, gst, incl, rate, svc };
    });

    const targetTotal = Number(applicationAmount || 0) || totalAllocated;
    const remaining = round2(targetTotal - totalAllocated);

    return {
      rows,
      totalExclGst,
      totalGst,
      paymentTotalInclGst: totalAllocated,
      totalAllocated,
      targetTotal,
      remaining,
      totalDeduction,
    };
  }, [terms, services, gstMode, gstPercent, applicationAmount]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!clientId) {
      setErrorMsg('Please select a Client or click (+) to create a new client.');
      return;
    }
    const missingService = terms.some((t) => !t.serviceId);
    if (missingService) {
      setActiveTab('payment_terms');
      setErrorMsg('Please select a Service for every payment term row.');
      return;
    }
    if (applicationAmount && Math.abs(calc.remaining) > 0.05) {
      setActiveTab('payment_terms');
      setErrorMsg(`Allocated payment terms (${formatINR(calc.totalAllocated)}) must equal Application Amount (${formatINR(calc.targetTotal)}). Remaining: ${formatINR(calc.remaining)}`);
      return;
    }

    setSubmitting(true);
    try {
      const primarySvcId = terms[0]?.serviceId || null;
      const payload = {
        clientId,
        serviceId: primarySvcId,
        applicationDate,
        agreedAmount: calc.targetTotal,
        gstMode,
        gstPercent: Number(gstPercent),
        paymentTerms: terms.map((t, i) => ({
          termLabel: t.termLabel || `Term ${i + 1}`,
          amount: calc.rows[i].incl,
          serviceId: t.serviceId,
          gstPercent: calc.rows[i].rate,
          dueDate: t.dueDate || null,
          paymentStatus: t.paymentStatus,
        })),
        owners: owners.filter((o) => o.name.trim()),
        identification,
        applicationTitle: desc.applicationTitle,
        applicationDescription: desc.applicationDescription,
        fundingRequired: Number(desc.fundingRequired || 0),
        schemeName: desc.schemeName,
        projectDetails: desc.projectDetails,
        internalRemarksText: desc.internalRemarksText,
        specialInstructions: desc.specialInstructions,
      };

      const res = await api.post('/applications', payload);
      const createdApp = res.data.data;

      // Upload any attached payment proof files to Verification Queue
      for (let i = 0; i < terms.length; i += 1) {
        if (terms[i].proofFile) {
          const fd = new FormData();
          fd.append('applicationId', createdApp._id);
          fd.append('amount', String(calc.rows[i].incl || 1));
          fd.append('paymentMode', 'Bank Transfer');
          fd.append('transactionReference', `${terms[i].termLabel}-PROOF`);
          fd.append('employeeNotes', `Uploaded during application creation for ${terms[i].termLabel}`);
          fd.append('file', terms[i].proofFile);
          await api.post('/verification-queue', fd);
        }
      }

      navigate(`/applications/${createdApp._id}`);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to create application');
    } finally {
      setSubmitting(false);
    }
  };

  const tabs = [
    { key: 'payment_terms', label: 'Payment terms', icon: CreditCard, step: 2 },
    { key: 'ownership', label: 'Ownership', icon: Users, step: 3 },
    { key: 'identification', label: 'Identification', icon: IdCard, step: 4 },
    { key: 'description', label: 'Description', icon: AlignLeft, step: 5 },
  ];

  const activeStepNumber = tabs.find((t) => t.key === activeTab)?.step || 2;

  return (
    <FintechPageTransition>
      <form onSubmit={handleSubmit} className="space-y-5 max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-ink-secondary">
              Application <span className="mx-1">&gt;</span> <span className="font-semibold text-navy-800">Create</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-ink-primary tracking-tight">Create Application</h1>
          </div>
          <button type="button" onClick={() => navigate('/applications')} className="fb-btn-secondary text-xs">
            <ArrowLeft className="h-4 w-4" /> Back to Applications
          </button>
        </div>

        {/* 5-Section Progress Indicator */}
        <div className="fb-card px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {[
              { step: 1, title: '1. General', done: Boolean(clientId) },
              { step: 2, title: '2. Payment Terms', done: activeStepNumber > 2, key: 'payment_terms' },
              { step: 3, title: '3. Ownership', done: activeStepNumber > 3, key: 'ownership' },
              { step: 4, title: '4. Identification', done: activeStepNumber > 4, key: 'identification' },
              { step: 5, title: '5. Description', done: false, key: 'description' },
            ].map((item) => {
              const isCurrent = item.key === activeTab || (item.step === 1 && !clientId);
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => item.key && setActiveTab(item.key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    isCurrent
                      ? 'bg-navy-800 text-white shadow-xs'
                      : item.done
                        ? 'bg-emerald-50 text-semantic-success border border-emerald-200'
                        : 'text-ink-secondary hover:bg-canvas'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isCurrent ? 'bg-gold-400' : item.done ? 'bg-semantic-success' : 'bg-slate-300'
                    }`}
                  />
                  {item.title}
                </button>
              );
            })}
          </div>
        </div>

      {successBanner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {successBanner}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {/* GENERAL SECTION */}
      <div className="fb-card p-5 space-y-4">
        <h2 className="text-sm font-bold text-navy-900 border-b border-slate-100 pb-2">General</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="fb-label">Client *</label>
            <div className="flex items-center gap-1.5">
              <select
                value={clientId}
                onChange={(e) => handleSelectClient(e.target.value)}
                className="fb-input flex-1"
              >
                <option value="">Select a client</option>
                {clients.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.clientName} ({c.clientId} · {c.mobile})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setClientModalOpen(true)}
                title="Add New Client"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-navy-200 bg-navy-800 text-gold-400 hover:bg-navy-700 shadow-xs transition"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="fb-label">Application Amount (INR)</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min={0}
                value={applicationAmount}
                onChange={(e) => setApplicationAmount(e.target.value)}
                className="fb-input pl-7"
                placeholder="Enter total application amount"
              />
            </div>
          </div>

          <div>
            <label className="fb-label">Date of Application *</label>
            <input
              type="date"
              required
              value={applicationDate}
              onChange={(e) => setApplicationDate(e.target.value)}
              className="fb-input"
            />
          </div>
        </div>
      </div>

      {/* 4 TABS */}
      <div className="fb-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 pt-2">
          <div className="flex flex-wrap gap-1">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`relative inline-flex items-center gap-2 rounded-t-lg px-4 py-2.5 text-xs font-semibold transition ${
                    active ? 'bg-white text-navy-900 shadow-2xs' : 'text-ink-secondary hover:text-navy-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {t.label}
                  {active && (
                    <motion.span
                      layoutId="createAppActiveTab"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-gold-500"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === 'payment_terms' && (
            <div className="flex items-center gap-3 pb-2 text-xs">
              <label className="flex items-center gap-1.5 font-semibold text-slate-600">
                GST Mode:
                <select
                  value={gstMode}
                  onChange={(e) => setGstMode(e.target.value)}
                  className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-navy-900"
                >
                  <option value="inclusive">GST Inclusive (No double-GST)</option>
                  <option value="exclusive">GST Exclusive (+{gstPercent}% added)</option>
                </select>
              </label>
            </div>
          )}
        </div>

        <div className="p-5">
          {/* TAB 1: PAYMENT TERMS */}
          {activeTab === 'payment_terms' && (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5 text-left">Payment Term</th>
                      <th className="px-3 py-2.5 text-left">Amount ({gstMode === 'inclusive' ? 'Incl. GST' : 'Excl. GST'})</th>
                      <th className="px-3 py-2.5 text-right">Included GST ({gstPercent}%)</th>
                      <th className="px-3 py-2.5 text-left">Services *</th>
                      <th className="px-3 py-2.5 text-left">Due Date</th>
                      <th className="px-3 py-2.5 text-left">Payment Proof</th>
                      <th className="px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {terms.map((term, idx) => {
                      const c = calc.rows[idx];
                      return (
                        <tr key={idx}>
                          <td className="px-3 py-2.5">
                            <select
                              value={term.termLabel}
                              onChange={(e) => updateTerm(idx, { termLabel: e.target.value })}
                              className="fb-input py-1.5 text-xs min-w-[110px]"
                            >
                              {Array.from({ length: maxTermsAllowed }, (_, n) => `Term ${n + 1}`).map((lbl) => (
                                <option key={lbl} value={lbl}>{lbl}</option>
                              ))}
                              <option value="Full Payment">Full Payment</option>
                            </select>
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="number"
                              min={0}
                              value={term.amount}
                              onChange={(e) => updateTerm(idx, { amount: e.target.value })}
                              placeholder="₹0"
                              className="fb-input py-1.5 text-xs w-32"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-navy-900 whitespace-nowrap">
                            {formatINR(c?.gst || 0)}
                          </td>
                          <td className="px-3 py-2.5">
                            <select
                              value={term.serviceId}
                              onChange={(e) => updateTerm(idx, { serviceId: e.target.value })}
                              className="fb-input py-1.5 text-xs min-w-[200px]"
                            >
                              <option value="">Select services</option>
                              {services.map((s) => (
                                <option key={s._id} value={s._id}>
                                  {s.name}
                                  {s.sellingPrice ? ` — ₹${s.sellingPrice}` : ''}
                                  {s.serviceDeduction !== null && s.serviceDeduction !== undefined
                                    ? ` (Ded: ₹${s.serviceDeduction})`
                                    : ''}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="date"
                              value={term.dueDate}
                              onChange={(e) => updateTerm(idx, { dueDate: e.target.value })}
                              className="fb-input py-1.5 text-xs w-36"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-navy-800 hover:bg-slate-100 cursor-pointer">
                              <Paperclip className="h-3.5 w-3.5 text-slate-500" />
                              <span className="max-w-[110px] truncate">
                                {term.proofFile ? term.proofFile.name : 'Add proof'}
                              </span>
                              <input
                                type="file"
                                className="hidden"
                                onChange={(e) => updateTerm(idx, { proofFile: e.target.files?.[0] || null })}
                              />
                            </label>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              disabled={terms.length <= 1}
                              onClick={() => removeTerm(idx)}
                              className="rounded p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-30"
                              title="Delete Term"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <button
                  type="button"
                  disabled={terms.length >= maxTermsAllowed}
                  onClick={addTermRow}
                  className="fb-btn-secondary text-xs py-1.5"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Payment Term ({terms.length}/{maxTermsAllowed})
                </button>

                {/* Live Calculation Summary */}
                <div className="w-full md:w-96 rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Total Amount Excluding GST</span>
                    <strong className="text-navy-900">{formatINR(calc.totalExclGst)}</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>GST Amount ({gstPercent}%)</span>
                    <strong className="text-indigo-700">{formatINR(calc.totalGst)}</strong>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-navy-900 border-t border-slate-200 pt-2">
                    <span>Payment Total Including GST</span>
                    <span>{formatINR(calc.paymentTotalInclGst)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Total Allocated Across Payment Terms</span>
                    <strong className="text-emerald-700">{formatINR(calc.totalAllocated)}</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Remaining Unallocated Amount</span>
                    <strong className={Math.abs(calc.remaining) > 0.05 ? 'text-rose-600' : 'text-emerald-700'}>
                      {formatINR(calc.remaining)}
                    </strong>
                  </div>
                  {calc.totalDeduction > 0 && (
                    <div className="flex justify-between text-slate-500 pt-1 border-t border-slate-200">
                      <span>Applicable Service Deduction</span>
                      <span className="font-semibold text-amber-700">{formatINR(calc.totalDeduction)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: OWNERSHIP */}
          {activeTab === 'ownership' && (
            <div className="space-y-3">
              {owners.map((owner, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-3 rounded-xl border border-slate-200 p-3 bg-slate-50/50">
                  <div>
                    <label className="fb-label">Owner / Director Name</label>
                    <input
                      value={owner.name}
                      onChange={(e) => setOwners((prev) => prev.map((o, i) => (i === idx ? { ...o, name: e.target.value } : o)))}
                      className="fb-input text-xs"
                      placeholder="Full Name"
                    />
                  </div>
                  <div>
                    <label className="fb-label">Designation</label>
                    <input
                      value={owner.designation}
                      onChange={(e) => setOwners((prev) => prev.map((o, i) => (i === idx ? { ...o, designation: e.target.value } : o)))}
                      className="fb-input text-xs"
                      placeholder="Director / Partner"
                    />
                  </div>
                  <div>
                    <label className="fb-label">Ownership %</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={owner.ownershipPercent}
                      onChange={(e) => setOwners((prev) => prev.map((o, i) => (i === idx ? { ...o, ownershipPercent: Number(e.target.value) } : o)))}
                      className="fb-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="fb-label">DIN (if applicable)</label>
                    <input
                      value={owner.din}
                      onChange={(e) => setOwners((prev) => prev.map((o, i) => (i === idx ? { ...o, din: e.target.value } : o)))}
                      className="fb-input text-xs font-mono"
                      placeholder="8-digit DIN"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="fb-label">Contact Info</label>
                      <input
                        value={owner.contact}
                        onChange={(e) => setOwners((prev) => prev.map((o, i) => (i === idx ? { ...o, contact: e.target.value } : o)))}
                        className="fb-input text-xs"
                        placeholder="Mobile / Email"
                      />
                    </div>
                    {owners.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setOwners((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded p-2 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setOwners((prev) => [...prev, { name: '', designation: 'Director', ownershipPercent: 0, din: '', contact: '' }])}
                className="fb-btn-secondary text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add Owner / Director
              </button>
            </div>
          )}

          {/* TAB 3: IDENTIFICATION */}
          {activeTab === 'identification' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="fb-label">PAN Number</label>
                <input value={identification.pan} onChange={(e) => setIdentification({ ...identification, pan: e.target.value.toUpperCase() })} className="fb-input font-mono" />
              </div>
              <div>
                <label className="fb-label">GSTIN</label>
                <input value={identification.gstin} onChange={(e) => setIdentification({ ...identification, gstin: e.target.value.toUpperCase() })} className="fb-input font-mono" />
              </div>
              <div>
                <label className="fb-label">CIN / LLPIN</label>
                <input value={identification.cin} onChange={(e) => setIdentification({ ...identification, cin: e.target.value.toUpperCase() })} className="fb-input font-mono" />
              </div>
              <div>
                <label className="fb-label">Udyam Registration Number</label>
                <input value={identification.udyamNumber} onChange={(e) => setIdentification({ ...identification, udyamNumber: e.target.value.toUpperCase() })} className="fb-input font-mono" placeholder="UDYAM-XX-00-0000000" />
              </div>
              <div>
                <label className="fb-label">Startup India Recognition #</label>
                <input value={identification.startupIndiaNumber} onChange={(e) => setIdentification({ ...identification, startupIndiaNumber: e.target.value.toUpperCase() })} className="fb-input font-mono" placeholder="DIPP00000" />
              </div>
              <div>
                <label className="fb-label">Other Registration Numbers</label>
                <input value={identification.otherRegistrations} onChange={(e) => setIdentification({ ...identification, otherRegistrations: e.target.value })} className="fb-input" placeholder="FSSAI, IEC, ISO, etc." />
              </div>
            </div>
          )}

          {/* TAB 4: DESCRIPTION */}
          {activeTab === 'description' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="fb-label">Application Title</label>
                <input value={desc.applicationTitle} onChange={(e) => setDesc({ ...desc, applicationTitle: e.target.value })} className="fb-input" placeholder="Auto-filled from service if blank" />
              </div>
              <div>
                <label className="fb-label">Funding Requirement (INR)</label>
                <input type="number" value={desc.fundingRequired} onChange={(e) => setDesc({ ...desc, fundingRequired: e.target.value })} className="fb-input" placeholder="0" />
              </div>
              <div>
                <label className="fb-label">Scheme Details</label>
                <input value={desc.schemeName} onChange={(e) => setDesc({ ...desc, schemeName: e.target.value })} className="fb-input" placeholder="CGTMSE / PMEGP / SIDBI / Startup India" />
              </div>
              <div>
                <label className="fb-label">Internal Remarks</label>
                <input value={desc.internalRemarksText} onChange={(e) => setDesc({ ...desc, internalRemarksText: e.target.value })} className="fb-input" />
              </div>
              <div>
                <label className="fb-label">Business Description</label>
                <textarea rows={3} value={desc.applicationDescription} onChange={(e) => setDesc({ ...desc, applicationDescription: e.target.value })} className="fb-input" />
              </div>
              <div>
                <label className="fb-label">Project Details</label>
                <textarea rows={3} value={desc.projectDetails} onChange={(e) => setDesc({ ...desc, projectDetails: e.target.value })} className="fb-input" />
              </div>
              <div className="sm:col-span-2">
                <label className="fb-label">Special Instructions</label>
                <textarea rows={2} value={desc.specialInstructions} onChange={(e) => setDesc({ ...desc, specialInstructions: e.target.value })} className="fb-input" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FINAL BUTTONS */}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={submitting} className="fb-btn-primary px-6 py-2.5">
          {submitting ? 'Creating Application...' : 'Create Application'}
        </button>
        <button type="button" onClick={() => navigate('/applications')} className="fb-btn-secondary px-5 py-2.5">
          Cancel
        </button>
      </div>

      <AddClientModal
        open={clientModalOpen}
        onClose={() => setClientModalOpen(false)}
        onClientSelected={handleNewClientSelected}
      />
    </form>
    </FintechPageTransition>
  );
}
