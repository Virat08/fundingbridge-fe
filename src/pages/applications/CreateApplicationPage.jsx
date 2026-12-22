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
import { useAuth } from '../../context/AuthContext';
import AddClientModal from '../../components/modules/AddClientModal';
import SearchableServiceSelect from '../../components/common/SearchableServiceSelect';
import MultiSchemeSelect from '../../components/common/MultiSchemeSelect';
import { FintechPageTransition } from '../../components/common/MotionPrimitives';
import { formatINR } from '../../utils/formatters';

function round2(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

export default function CreateApplicationPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [maxTermsAllowed, setMaxTermsAllowed] = useState(6);

  // General Section
  const [clientId, setClientId] = useState('');
  const [applicationAmount, setApplicationAmount] = useState('');
  const [applicationDate, setApplicationDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [initialPaymentReceived, setInitialPaymentReceived] = useState('');
  const [selectedSchemes, setSelectedSchemes] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [servicePickerId, setServicePickerId] = useState('');

  // Employee Ownership
  const [clientOwnerId, setClientOwnerId] = useState(user?._id || '');
  const [closeByEmployeeId, setCloseByEmployeeId] = useState(user?._id || '');
  const [shareGivenPercent, setShareGivenPercent] = useState('');
  const [sharedGivenManual, setSharedGivenManual] = useState('');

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

  // TAB 3: Identification
  const [identification, setIdentification] = useState({
    aadhaar: '',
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
    api.get('/employees/options').then((r) => setEmployees(r.data.data || [])).catch(() => {});
    api
      .get('/settings/public-config')
      .then((r) => {
        const ps = r.data.data?.settings?.paymentSettings;
        if (ps?.maxPaymentTermsAllowed) setMaxTermsAllowed(ps.maxPaymentTermsAllowed);
        if (ps?.defaultGstPercent !== undefined) setGstPercent(ps.defaultGstPercent);
      })
      .catch(() => {});
  }, []);

  // Auto-populate identification & employee ownership from selected client
  const handleSelectClient = (cid, clientList = clients) => {
    setClientId(cid);
    const c = clientList.find((x) => x._id === cid);
    if (c) {
      setIdentification((prev) => ({
        ...prev,
        aadhaar: c.aadhaarNumber || c.businessDetails?.aadhaar || prev.aadhaar || '',
        pan: c.businessDetails?.pan || prev.pan || '',
        gstin: c.gstin || prev.gstin || '',
        cin: c.businessDetails?.cin || prev.cin || '',
        udyamNumber: c.businessDetails?.udyamNumber || prev.udyamNumber || '',
      }));
      const ownerId = c.assignedTo?._id || c.assignedTo;
      const closedId = c.closedBy?._id || c.closedBy;
      if (ownerId && user?.role !== 'SALES_EXECUTIVE') setClientOwnerId(ownerId);
      if (closedId) setCloseByEmployeeId(closedId);
    }
  };

  // Auto-sync Term 1 (Initial Payment Received) & Term 2 (Outstanding Balance)
  const handleInitialPaymentChange = (val) => {
    setInitialPaymentReceived(val);
    const initAmt = Number(val || 0);
    const totalAmt = Number(applicationAmount || 0);
    if (initAmt <= 0 || !totalAmt || totalAmt <= initAmt) {
      return;
    }
    const outstanding = round2(totalAmt - initAmt);
    setTerms((prev) => {
      const firstSvc = prev[0]?.serviceId || '';
      return [
        {
          termLabel: 'Term 1',
          amount: String(initAmt),
          serviceId: firstSvc,
          dueDate: prev[0]?.dueDate || applicationDate,
          paymentStatus: 'Paid',
          proofFile: prev[0]?.proofFile || null,
        },
        {
          termLabel: 'Term 2',
          amount: String(outstanding),
          serviceId: prev[1]?.serviceId || firstSvc,
          dueDate: prev[1]?.dueDate || '',
          paymentStatus: 'Pending',
          proofFile: prev[1]?.proofFile || null,
        },
      ];
    });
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
    const allocatedSoFar = terms.reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalTarget = Number(applicationAmount || 0);
    const remAmt = totalTarget > allocatedSoFar ? round2(totalTarget - allocatedSoFar) : '';
    setTerms((prev) => [
      ...prev,
      {
        termLabel: `Term ${prev.length + 1}`,
        amount: remAmt !== '' ? String(remAmt) : '',
        serviceId: prev[0]?.serviceId || '',
        dueDate: '',
        paymentStatus: 'Pending',
        proofFile: null,
      },
    ]);
  };

  const updateTerm = (idx, patch) => {
    setTerms((prev) => {
      const updated = prev.map((row, i) => {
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
      });
      // When 2 terms exist and Term 1 amount or payment status updates, auto-fill Term 2 with outstanding balance
      if (idx === 0 && Number(applicationAmount || 0) > 0) {
        const total = Number(applicationAmount);
        const t1Amt = Number(updated[0]?.amount || 0);
        if ((patch.amount !== undefined || patch.paymentStatus === 'Paid') && t1Amt > 0 && t1Amt < total) {
          const rem = round2(total - t1Amt);
          if (updated.length === 2) {
            updated[1] = { ...updated[1], amount: String(rem) };
          } else if (updated.length === 1 && patch.paymentStatus === 'Paid') {
            updated.push({
              termLabel: 'Term 2',
              amount: String(rem),
              serviceId: updated[0].serviceId || '',
              dueDate: '',
              paymentStatus: 'Pending',
              proofFile: null,
            });
          }
        }
      }
      return updated;
    });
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
      const rate = gstMode === 'none' ? 0 : Number(svc?.gstPercent ?? gstPercent);
      const entered = Number(t.amount || 0);
      let excl = 0;
      let gst = 0;
      let incl = 0;

      if (gstMode === 'none') {
        excl = round2(entered);
        gst = 0;
        incl = excl;
      } else if (gstMode === 'inclusive') {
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

    const servicesTotalExcl = selectedServices.reduce(
      (s, it) => s + Number(it.unitPrice || 0) * Number(it.quantity || 1),
      0
    );
    const servicesTotalIncl = selectedServices.reduce((s, it) => {
      const base = Number(it.unitPrice || 0) * Number(it.quantity || 1);
      const r = gstMode === 'none' ? 0 : Number(it.gstPercent ?? gstPercent);
      return round2(s + base * (1 + r / 100));
    }, 0);
    const servicesDeductionSum = selectedServices.reduce((s, it) => s + Number(it.serviceDeduction || 0), 0);

    const targetTotal = Number(applicationAmount || 0) || totalAllocated || servicesTotalIncl;
    const remaining = round2(targetTotal - totalAllocated);
    const effectiveExclForShare = totalExclGst > 0 ? totalExclGst : servicesTotalExcl;
    const sharePctNum = Math.min(Math.max(Number(shareGivenPercent || 0), 0), 100);
    const computedShareAmt =
      sharedGivenManual !== ''
        ? round2(sharedGivenManual)
        : sharePctNum > 0
          ? round2((effectiveExclForShare * sharePctNum) / 100)
          : 0;

    return {
      rows,
      totalExclGst,
      totalGst,
      paymentTotalInclGst: totalAllocated,
      totalAllocated,
      targetTotal,
      remaining,
      totalDeduction: selectedServices.length > 0 ? round2(servicesDeductionSum) : totalDeduction,
      servicesTotalIncl,
      computedShareAmt,
    };
  }, [terms, services, selectedServices, gstMode, gstPercent, applicationAmount, shareGivenPercent, sharedGivenManual]);

  const handleAddMultiService = (sid) => {
    setServicePickerId('');
    if (!sid) return;
    const svc = services.find((s) => String(s._id) === String(sid));
    if (!svc) return;
    const nextList = [
      ...selectedServices,
      {
        serviceId: svc._id,
        serviceName: svc.name,
        serviceColor: svc.color || '#0F2547',
        quantity: 1,
        unitPrice: Number(svc.sellingPrice ?? svc.basePrice ?? 0),
        gstPercent: Number(svc.gstPercent ?? gstPercent),
        serviceDeduction: Number(svc.serviceDeduction ?? 0),
      },
    ];
    setSelectedServices(nextList);

    const newSumIncl = nextList.reduce((s, it) => {
      const base = Number(it.unitPrice || 0) * Number(it.quantity || 1);
      const r = gstMode === 'none' ? 0 : Number(it.gstPercent ?? gstPercent);
      return round2(s + base * (1 + r / 100));
    }, 0);
    if (newSumIncl > 0) setApplicationAmount(String(newSumIncl));
    setTerms((prev) =>
      prev.map((row, i) => (i === 0 && !row.serviceId ? { ...row, serviceId: svc._id } : row))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!clientId) {
      setErrorMsg('Please select a Client or click (+) to create a new client.');
      return;
    }
    const missingService = terms.some((t) => !t.serviceId) && selectedServices.length === 0;
    if (missingService) {
      setActiveTab('payment_terms');
      setErrorMsg('Please select at least one Service in General or for each payment term row.');
      return;
    }
    if (applicationAmount && Math.abs(calc.remaining) > 0.05) {
      setActiveTab('payment_terms');
      setErrorMsg(`Allocated payment terms (${formatINR(calc.totalAllocated)}) must equal Application Amount (${formatINR(calc.targetTotal)}). Remaining: ${formatINR(calc.remaining)}`);
      return;
    }

    setSubmitting(true);
    try {
      const primarySvcId = selectedServices[0]?.serviceId || terms[0]?.serviceId || null;
      const payload = {
        clientId,
        serviceId: primarySvcId,
        services: selectedServices,
        applicationDate,
        agreedAmount: calc.targetTotal,
        gstMode,
        gstPercent: gstMode === 'none' ? 0 : Number(gstPercent),
        initialPaymentAmount: Number(initialPaymentReceived || 0),
        assignedTo: clientOwnerId || undefined,
        closeByEmployee: closeByEmployeeId || null,
        shareGivenPercent: Number(shareGivenPercent || 0),
        sharedGiven: calc.computedShareAmt,
        paymentTerms: terms.map((t, i) => ({
          termLabel: t.termLabel || `Term ${i + 1}`,
          amount: calc.rows[i].incl,
          serviceId: t.serviceId || primarySvcId,
          gstPercent: calc.rows[i].rate,
          dueDate: t.dueDate || null,
          paymentStatus: t.paymentStatus,
        })),
        identification,
        applicationTitle: desc.applicationTitle,
        applicationDescription: desc.applicationDescription,
        fundingRequired: Number(desc.fundingRequired || 0),
        schemes: selectedSchemes,
        schemeName: selectedSchemes.length > 0 ? selectedSchemes.join(', ') : desc.schemeName,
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
          fd.append('withGst', gstMode === 'none' ? 'false' : 'true');
          fd.append('gstPercent', gstMode === 'none' ? '0' : String(calc.rows[i].rate ?? gstPercent));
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
          <div>
            <label className="fb-label">Select Schemes (Multiple)</label>
            <MultiSchemeSelect
              services={services}
              value={selectedSchemes}
              onChange={(arr) => {
                setSelectedSchemes(arr);
                setDesc((prev) => ({ ...prev, schemeName: arr.join(', ') }));
              }}
              placeholder="Search & select multiple schemes (CGTMSE, SIDBI, PMEGP, Startup India...)"
            />
          </div>

          {/* Multi-Service Builder */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-navy-900">Services Included (Add One or More Services)</div>
                <div className="text-[11px] text-slate-500">Add multiple services to include each line item on the Proforma / Tax Invoice.</div>
              </div>
              <div className="w-full sm:w-80">
                <SearchableServiceSelect
                  services={services}
                  value={servicePickerId}
                  onChange={handleAddMultiService}
                  placeholder="+ Search & add service..."
                  allowClear={false}
                />
              </div>
            </div>

            {selectedServices.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="min-w-full divide-y divide-slate-100 text-xs">
                  <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2 text-left">Service</th>
                      <th className="px-3 py-2 text-left">Qty</th>
                      <th className="px-3 py-2 text-left">Fee Excl. GST</th>
                      <th className="px-3 py-2 text-left">GST %</th>
                      <th className="px-3 py-2 text-right">Line Total (Incl. GST)</th>
                      <th className="px-3 py-2 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedServices.map((svcItem, sIdx) => {
                      const lineIncl = round2(
                        Number(svcItem.unitPrice || 0) *
                          Number(svcItem.quantity || 1) *
                          (1 + Number(svcItem.gstPercent ?? 18) / 100)
                      );
                      return (
                        <tr key={`${svcItem.serviceId}-${sIdx}`}>
                          <td className="px-3 py-2 font-semibold text-navy-900">{svcItem.serviceName}</td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={1}
                              value={svcItem.quantity}
                              onChange={(e) =>
                                setSelectedServices((prev) =>
                                  prev.map((x, i) => (i === sIdx ? { ...x, quantity: Number(e.target.value || 1) } : x))
                                )
                              }
                              className="fb-input py-1 px-2 text-xs w-16"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={0}
                              value={svcItem.unitPrice}
                              onChange={(e) =>
                                setSelectedServices((prev) =>
                                  prev.map((x, i) => (i === sIdx ? { ...x, unitPrice: Number(e.target.value || 0) } : x))
                                )
                              }
                              className="fb-input py-1 px-2 text-xs w-28"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={svcItem.gstPercent}
                              onChange={(e) =>
                                setSelectedServices((prev) =>
                                  prev.map((x, i) => (i === sIdx ? { ...x, gstPercent: Number(e.target.value || 0) } : x))
                                )
                              }
                              className="fb-input py-1 px-2 text-xs w-20"
                            />
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-navy-900">{formatINR(lineIncl)}</td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedServices((prev) => prev.filter((_, i) => i !== sIdx))
                              }
                              className="rounded p-1 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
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
                  <option value="inclusive">With GST (Inclusive)</option>
                  <option value="exclusive">With GST (Exclusive +{gstPercent}%)</option>
                  <option value="none">Without GST (0% - No GST)</option>
                </select>
              </label>
            </div>
          )}
        </div>

        <div className="p-5">
          {/* TAB 1: PAYMENT TERMS */}
          {activeTab === 'payment_terms' && (
            <div className="space-y-4">
              {/* Quick Initial Payment Received -> Auto-populates Term 1 (Paid) & Term 2 (Outstanding) */}
              <div className="rounded-xl border border-navy-200 bg-navy-50/50 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-navy-900">Initial Payment Received (Optional Auto-Split)</div>
                  <div className="text-[11px] text-slate-500">
                    Enter initial payment received to automatically set Term 1 (Paid) and auto-populate the outstanding balance into Term 2.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative w-44">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      min={0}
                      value={initialPaymentReceived}
                      onChange={(e) => handleInitialPaymentChange(e.target.value)}
                      placeholder="Initial received"
                      className="fb-input pl-7 py-1.5 text-xs bg-white"
                    />
                  </div>
                  {Number(applicationAmount || 0) > 0 && Number(initialPaymentReceived || 0) > 0 && (
                    <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 font-semibold text-emerald-800">
                      Term 2 Outstanding: {formatINR(Math.max(0, round2(Number(applicationAmount) - Number(initialPaymentReceived))))}
                    </span>
                  )}
                </div>
              </div>

              <div className="overflow-x-visible rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5 text-left">Payment Term</th>
                      <th className="px-3 py-2.5 text-left">Amount ({gstMode === 'inclusive' ? 'Incl. GST' : 'Excl. GST'})</th>
                      <th className="px-3 py-2.5 text-left">Status</th>
                      <th className="px-3 py-2.5 text-right">Included GST ({gstPercent}%)</th>
                      <th className="px-3 py-2.5 text-left">Services (Search) *</th>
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
                              className="fb-input py-1.5 text-xs min-w-[105px]"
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
                              className="fb-input py-1.5 text-xs w-28"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <select
                              value={term.paymentStatus}
                              onChange={(e) => updateTerm(idx, { paymentStatus: e.target.value })}
                              className="fb-input py-1.5 text-xs min-w-[95px]"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Paid">Paid (Received)</option>
                            </select>
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-navy-900 whitespace-nowrap">
                            {formatINR(c?.gst || 0)}
                          </td>
                          <td className="px-3 py-2.5 min-w-[230px]">
                            <SearchableServiceSelect
                              services={services}
                              value={term.serviceId}
                              onChange={(sid) => updateTerm(idx, { serviceId: sid })}
                              placeholder="Search & pick service..."
                            />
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

          {/* TAB 2: EMPLOYEE OWNERSHIP */}
          {activeTab === 'ownership' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-navy-200 bg-navy-50/40 p-4 space-y-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-navy-900">Employee Ownership & Deal Share</div>
                  <div className="text-[11px] text-slate-500">Specify whose client this is (Account Owner), who closed the deal, and the share percentage allocated to the deal closer.</div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="fb-label">Client Owner (Whose Client) *</label>
                    <select
                      value={clientOwnerId}
                      disabled={user?.role === 'SALES_EXECUTIVE'}
                      onChange={(e) => setClientOwnerId(e.target.value)}
                      className="fb-input text-xs disabled:bg-slate-100"
                    >
                      <option value="">Select Client Owner</option>
                      {employees.map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.fullName} ({emp.employeeId}) — {emp.role?.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="fb-label">Deal Closed By (Whom Did Close It) *</label>
                    <select
                      value={closeByEmployeeId}
                      onChange={(e) => setCloseByEmployeeId(e.target.value)}
                      className="fb-input text-xs"
                    >
                      <option value="">Select Closing Employee</option>
                      {employees.map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.fullName} ({emp.employeeId}) — {emp.role?.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="fb-label">Share Given Percentage (%)</label>
                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        value={shareGivenPercent}
                        onChange={(e) => {
                          setShareGivenPercent(e.target.value);
                          setSharedGivenManual('');
                        }}
                        className="fb-input text-xs pr-7"
                        placeholder="e.g. 20"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">%</span>
                    </div>
                  </div>
                  <div>
                    <label className="fb-label">Share Given Amount (INR)</label>
                    <input
                      type="number"
                      min={0}
                      value={sharedGivenManual !== '' ? sharedGivenManual : calc.computedShareAmt || ''}
                      onChange={(e) => setSharedGivenManual(e.target.value)}
                      className="fb-input text-xs font-semibold text-navy-900"
                      placeholder="Auto-calculated from %"
                    />
                  </div>
                </div>
                {Number(shareGivenPercent || 0) > 0 && (
                  <div className="rounded-lg bg-white border border-navy-100 px-3 py-2 text-xs text-navy-800 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Closing Employee Share: <strong>{shareGivenPercent}%</strong> of taxable fee
                    </span>
                    <strong className="text-emerald-700">{formatINR(calc.computedShareAmt)}</strong>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: IDENTIFICATION */}
          {activeTab === 'identification' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="fb-label">Aadhaar Card Number</label>
                <input
                  value={identification.aadhaar}
                  onChange={(e) => setIdentification({ ...identification, aadhaar: e.target.value.replace(/[^\d\s-]/g, '').slice(0, 14) })}
                  className="fb-input font-mono"
                  placeholder="12-digit Aadhaar No."
                />
              </div>
              <div>
                <label className="fb-label">PAN Card Number</label>
                <input value={identification.pan} onChange={(e) => setIdentification({ ...identification, pan: e.target.value.toUpperCase() })} className="fb-input font-mono" placeholder="ABCDE1234F" />
              </div>
              <div>
                <label className="fb-label">GSTIN</label>
                <input value={identification.gstin} onChange={(e) => setIdentification({ ...identification, gstin: e.target.value.toUpperCase() })} className="fb-input font-mono" placeholder="29ABBFB5329H1ZG" />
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
                <label className="fb-label">Schemes (Multiple Select)</label>
                <MultiSchemeSelect
                  services={services}
                  value={selectedSchemes}
                  onChange={(arr) => {
                    setSelectedSchemes(arr);
                    setDesc((prev) => ({ ...prev, schemeName: arr.join(', ') }));
                  }}
                />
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
