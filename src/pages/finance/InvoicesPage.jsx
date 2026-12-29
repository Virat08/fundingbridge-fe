import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Plus, Download, Printer, Eye, FileCheck, Mail, CheckCircle2, Trash2 } from 'lucide-react';
import QRCode from 'qrcode';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EnterpriseTableView from '../../components/common/EnterpriseTableView';
import StatusBadge from '../../components/common/StatusBadge';
import BrandLogo from '../../components/common/BrandLogo';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SearchableServiceSelect from '../../components/common/SearchableServiceSelect';
import MultiSchemeSelect from '../../components/common/MultiSchemeSelect';
import { formatINR, formatISTDate } from '../../utils/formatters';

export default function InvoicesPage() {
  const { user, hasPermission } = useAuth();
  const canManage = hasPermission('invoices:manage');
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [bankDetails, setBankDetails] = useState({
    accountName: 'FUNDINGBRIDGE BUSINESS SOLUTIONS PRIVATE LIMITED',
    bankName: 'IDFC FIRST',
    accountNumber: '88881110051',
    ifsc: 'IDFB0021424',
    swiftCode: 'IDFBINBBMUM',
    branch: 'GHAZIABAD - INDIRAPURAM 2 BRANCH',
    upiId: '',
    razorpayPaymentLink: 'https://razorpay.me/@fundingbridgebusinesssolution',
  });
  const [companyInfo, setCompanyInfo] = useState({
    companyName: 'FUNDING BRIDGE BUSINESS SOLUTIONS PVT. LTD.',
    address: 'Khasra No. 474, Major Asharam Tyagi Marg, Saddiq Nagar, Ghaziabad, Uttar Pradesh - 201001',
    gstin: '',
  });
  const [qrDataUrl, setQrDataUrl] = useState('');

  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [groupBy, setGroupBy] = useState('');
  const [loading, setLoading] = useState(true);

  const [viewInvoice, setViewInvoice] = useState(null);
  const [taxConvertTarget, setTaxConvertTarget] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const [open, setOpen] = useState(false);
  const [invoiceType, setInvoiceType] = useState('Proforma Invoice');
  const [clientId, setClientId] = useState('');
  const [gstType, setGstType] = useState('CGST_SGST');
  const [serviceId, setServiceId] = useState('');
  const [selectedSchemes, setSelectedSchemes] = useState([]);
  const [description, setDescription] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [gstPercent, setGstPercent] = useState(18);
  const [quantity, setQuantity] = useState(1);
  const [initialPaymentReceived, setInitialPaymentReceived] = useState('');
  const [paymentMode, setPaymentMode] = useState('Bank Transfer');
  const [transactionReference, setTransactionReference] = useState('');
  const [clientOwnerId, setClientOwnerId] = useState('');
  const [closedById, setClosedById] = useState('');
  const [clientPan, setClientPan] = useState('');
  const [clientAadhaar, setClientAadhaar] = useState('');
  const [clientGstin, setClientGstin] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/invoices', { params: { search, clientId: clientFilter, status: statusFilter } });
      setInvoices(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [search, clientFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    api.get('/clients', { params: { limit: 100 } }).then((r) => setClients(r.data.data.items || [])).catch(() => {});
    api.get('/services').then((r) => setServices(r.data.data || [])).catch(() => {});
    api.get('/employees/options').then((r) => setEmployees(r.data.data || [])).catch(() => {});
    api
      .get('/settings/public-config')
      .then((r) => {
        const cp = r.data.data?.settings?.companyProfile;
        const ps = r.data.data?.settings?.paymentSettings;
        if (cp) {
          setCompanyInfo({ companyName: cp.companyName, address: cp.address, gstin: cp.gstin || '' });
          setBankDetails((b) => ({
            ...b,
            ...(cp.bankDetails || {}),
            ...(ps?.razorpayPaymentLink ? { razorpayPaymentLink: ps.razorpayPaymentLink } : {}),
          }));
        } else if (ps?.razorpayPaymentLink) {
          setBankDetails((b) => ({ ...b, razorpayPaymentLink: ps.razorpayPaymentLink }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!viewInvoice) {
      setQrDataUrl('');
      return;
    }
    const totalIncl = Number(viewInvoice.totalAmount || 0);
    const paidIncl = Number(viewInvoice.paidAmount || 0);
    const remIncl = Math.max(0, Number(viewInvoice.remainingAmount ?? totalIncl - paidIncl));
    const isTax = viewInvoice.invoiceType === 'Tax Invoice';
    const termsArr = Array.isArray(viewInvoice.paymentTerms) ? viewInvoice.paymentTerms : [];
    const term1Amt = termsArr.length >= 2 ? Number(termsArr[0].amount || 0) : 0;
    const tokenIncl =
      paidIncl > 0 && paidIncl < totalIncl
        ? paidIncl
        : !isTax && term1Amt > 0 && term1Amt < totalIncl
          ? term1Amt
          : 0;
    const qrAmt = tokenIncl > 0 ? tokenIncl : remIncl > 0 ? remIncl : totalIncl;
    const upiId = bankDetails.upiId || 'fundingbridge@idfcbank';
    const accName = bankDetails.accountName || 'FUNDINGBRIDGE BUSINESS SOLUTIONS PRIVATE LIMITED';
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(accName)}&am=${qrAmt}&cu=INR&tn=${encodeURIComponent(viewInvoice.invoiceNumber || '')}`;
    QRCode.toDataURL(upiUri, { margin: 1, width: 120, color: { dark: '#0F2547', light: '#FFFFFF' } })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [viewInvoice, bankDetails]);

  const handleSelectClient = (cid) => {
    setClientId(cid);
    const c = clients.find((x) => x._id === cid);
    if (c) {
      setClientPan(c.businessDetails?.pan || '');
      setClientAadhaar(c.aadhaarNumber || c.businessDetails?.aadhaar || '');
      setClientGstin(c.gstin || '');
      setClientOwnerId(c.assignedTo?._id || c.assignedTo || user?._id || '');
      setClosedById(c.closedBy?._id || c.closedBy || c.assignedTo?._id || user?._id || '');
    }
  };

  const filtered = useMemo(() => {
    return invoices.filter((inv) => {
      if (typeFilter && inv.invoiceType !== typeFilter) return false;
      if (dateFrom && new Date(inv.issueDate) < new Date(dateFrom)) return false;
      return true;
    });
  }, [invoices, typeFilter, dateFrom]);

  // Exclude Proforma Invoices superseded by Tax Invoice so employee/admin summaries NEVER show double totals
  const activeSummary = useMemo(() => {
    const active = filtered.filter((inv) => !inv.supersededByTaxInvoice && !['Cancelled', 'Refunded'].includes(inv.status));
    return active.reduce(
      (acc, inv) => {
        acc.total += Number(inv.totalAmount || 0);
        acc.paid += Number(inv.paidAmount || 0);
        acc.due += Number(inv.remainingAmount || 0);
        acc.count += 1;
        return acc;
      },
      { total: 0, paid: 0, due: 0, count: 0 }
    );
  }, [filtered]);

  const handleServicePick = (sid) => {
    setServiceId(sid);
    const svc = services.find((s) => s._id === sid);
    if (svc) {
      setDescription(svc.name);
      setUnitPrice(svc.sellingPrice ?? svc.basePrice ?? '');
      setGstPercent(svc.gstPercent ?? 18);
    }
  };

  const subtotal = Number(quantity || 1) * Number(unitPrice || 0);
  const gstAmt = gstType === 'NONE' ? 0 : Math.round(subtotal * Number(gstPercent || 0)) / 100;
  const grandTotal = subtotal + gstAmt;
  const initPayNum = Math.min(Math.max(Number(initialPaymentReceived || 0), 0), grandTotal);
  const term2Outstanding = Math.max(0, Math.round((grandTotal - initPayNum) * 100) / 100);

  const handleCreate = async (e) => {
    e.preventDefault();
    const schemeStr = selectedSchemes.join(', ');
    await api.post('/invoices', {
      clientId,
      invoiceType,
      gstType,
      schemes: selectedSchemes,
      schemeName: schemeStr,
      initialPaymentReceived: initPayNum,
      paymentMode: initPayNum > 0 ? paymentMode : undefined,
      transactionReference: initPayNum > 0 ? transactionReference : undefined,
      assignedTo: clientOwnerId || undefined,
      closedBy: closedById || undefined,
      clientPan,
      clientAadhaar,
      clientGstin,
      items: [
        {
          serviceId: serviceId || null,
          description: schemeStr && !description.includes(schemeStr) ? `${description} (${schemeStr})` : description,
          quantity: Number(quantity),
          unitPrice: Number(unitPrice),
          gstPercent: Number(gstPercent),
        },
      ],
    });
    setOpen(false);
    setInitialPaymentReceived('');
    setSelectedSchemes([]);
    load();
  };

  const handleConvertTax = async () => {
    const res = await api.post(`/invoices/${taxConvertTarget._id}/convert-to-tax`);
    setTaxConvertTarget(null);
    setToastMsg(`Generated Tax Invoice ${res.data.data.invoiceNumber}`);
    setTimeout(() => setToastMsg(''), 4000);
    load();
  };

  const handleEmailInvoice = async (inv) => {
    try {
      const res = await api.post(`/invoices/${inv._id}/email`, {});
      setToastMsg(`Invoice sent to ${res.data.data.sentTo}`);
    } catch (err) {
      setToastMsg(err.response?.data?.message || 'Unable to email invoice');
    }
    setTimeout(() => setToastMsg(''), 4500);
  };

  const columns = [
    {
      key: 'invoiceNumber',
      label: 'Invoice #',
      render: (r) => (
        <div>
          <div className="font-mono text-xs font-bold text-navy-900">{r.invoiceNumber}</div>
          <div className="flex flex-wrap items-center gap-1 mt-0.5">
            <span className="text-[10px] font-semibold text-gold-700 uppercase">{r.invoiceType || 'Proforma Invoice'}</span>
            {r.supersededByTaxInvoice && (
              <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.2 text-[9px] font-bold text-slate-500">
                Converted {r.convertedTaxInvoiceNumber ? `→ ${r.convertedTaxInvoiceNumber}` : 'to Tax'}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'clientName',
      label: 'Client',
      render: (r) => (
        <div>
          <div className="font-semibold text-navy-900">{r.clientName}</div>
          <div className="text-[11px] text-slate-400">Issued: {formatISTDate(r.issueDate)}</div>
        </div>
      ),
    },
    { key: 'subtotal', label: 'Taxable', render: (r) => <span className={`text-xs ${r.supersededByTaxInvoice ? 'text-slate-400 line-through' : ''}`}>{formatINR(r.subtotal)}</span> },
    { key: 'totalGstAmount', label: 'GST', render: (r) => <span className={`text-xs ${r.supersededByTaxInvoice ? 'text-slate-400 line-through' : ''}`}>{formatINR(r.totalGstAmount)}</span> },
    {
      key: 'totalAmount',
      label: 'Total',
      render: (r) =>
        r.supersededByTaxInvoice ? (
          <span className="text-xs text-slate-400 line-through" title="Superseded by Tax Invoice (not double-counted)">
            {formatINR(r.totalAmount)}
          </span>
        ) : (
          <span className="font-bold text-navy-900">{formatINR(r.totalAmount)}</span>
        ),
    },
    {
      key: 'paidAmount',
      label: 'Paid',
      render: (r) =>
        r.supersededByTaxInvoice ? (
          <span className="text-[11px] text-slate-400">Moved to Tax</span>
        ) : (
          <span className="font-semibold text-emerald-700">{formatINR(r.paidAmount)}</span>
        ),
    },
    {
      key: 'remainingAmount',
      label: 'Balance Due',
      render: (r) =>
        r.supersededByTaxInvoice ? (
          <span className="text-[11px] text-slate-400">—</span>
        ) : (
          <span className="font-semibold text-rose-700">{formatINR(r.remainingAmount)}</span>
        ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) =>
        r.supersededByTaxInvoice ? (
          <StatusBadge value="Converted" />
        ) : (
          <StatusBadge value={r.status} />
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => setViewInvoice(r)} className="rounded p-1.5 text-navy-700 hover:bg-navy-50" title="View & Print">
            <Eye className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => downloadBlob(`/invoices/${r._id}/pdf`, `${r.invoiceNumber.replace(/[\\/]+/g, '-')}.pdf`)} className="rounded p-1.5 text-gold-700 hover:bg-gold-50" title="Download PDF">
            <Download className="h-4 w-4" />
          </button>
          {canManage && r.invoiceType === 'Proforma Invoice' && !r.supersededByTaxInvoice && (
            <button type="button" onClick={() => setTaxConvertTarget(r)} className="rounded p-1.5 text-emerald-700 hover:bg-emerald-50" title="Generate Tax Invoice">
              <FileCheck className="h-4 w-4" />
            </button>
          )}
          {isSuperAdmin && (
            <button type="button" onClick={() => setDeleteTarget(r)} className="rounded p-1.5 text-rose-700 hover:bg-rose-50" title="Delete Invoice (Super Admin)">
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
        Invoices <span className="mx-1">&gt;</span> <span className="font-semibold text-navy-800">List</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-navy-900">Invoices</h1>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {filtered.length} records
          </span>
        </div>
        {canManage && (
          <button type="button" onClick={() => setOpen(true)} className="fb-btn-primary">
            <Plus className="h-4 w-4" /> Create Invoice
          </button>
        )}
      </div>

      {toastMsg && (
        <div className="rounded-lg border border-navy-200 bg-navy-50 px-4 py-2.5 text-xs font-semibold text-navy-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {toastMsg}
        </div>
      )}

      {/* Non-duplicated Active Invoice Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="fb-card p-3.5">
          <div className="text-[11px] font-semibold uppercase text-slate-400">Active Invoice Value ({activeSummary.count} deals)</div>
          <div className="mt-1 text-lg font-extrabold text-navy-900">{formatINR(activeSummary.total)}</div>
        </div>
        <div className="fb-card p-3.5">
          <div className="text-[11px] font-semibold uppercase text-slate-400">Verified Received</div>
          <div className="mt-1 text-lg font-extrabold text-emerald-700">{formatINR(activeSummary.paid)}</div>
        </div>
        <div className="fb-card p-3.5">
          <div className="text-[11px] font-semibold uppercase text-slate-400">Active Outstanding Due</div>
          <div className="mt-1 text-lg font-extrabold text-rose-700">{formatINR(activeSummary.due)}</div>
        </div>
      </div>

      <EnterpriseTableView
        columns={columns}
        rows={filtered}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search invoice #, client..."
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        groupByOptions={[
          { key: 'invoiceType', label: 'Invoice Type' },
          { key: 'status', label: 'Status' },
          { key: 'clientName', label: 'Client' },
        ]}
        activeFilterCount={[clientFilter, statusFilter, typeFilter, dateFrom].filter(Boolean).length}
        filterContent={
          <div className="space-y-2.5 text-xs">
            <div>
              <label className="fb-label">Invoice Type</label>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="fb-input py-1 text-xs">
                <option value="">All Types</option>
                <option value="Proforma Invoice">Proforma Invoice</option>
                <option value="Tax Invoice">Tax Invoice</option>
                <option value="Credit Note">Credit Note</option>
              </select>
            </div>
            <div>
              <label className="fb-label">Client</label>
              <select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} className="fb-input py-1 text-xs">
                <option value="">All Clients</option>
                {clients.map((c) => <option key={c._id} value={c._id}>{c.clientName}</option>)}
              </select>
            </div>
            <div>
              <label className="fb-label">Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="fb-input py-1 text-xs">
                <option value="">All</option>
                {['Draft', 'Issued', 'Partially Paid', 'Paid', 'Overdue', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="fb-label">Issued After</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="fb-input py-1 text-xs" />
            </div>
          </div>
        }
        onRowClick={(r) => setViewInvoice(r)}
        renderGridCard={(r) => (
          <div onClick={() => setViewInvoice(r)} className="fb-card p-4 space-y-2 cursor-pointer hover:border-gold-500">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-navy-900">{r.invoiceNumber}</span>
              <StatusBadge value={r.status} />
            </div>
            <div className="text-[11px] font-semibold text-gold-700">{r.invoiceType || 'Proforma Invoice'}</div>
            <div className="font-bold text-navy-900">{r.clientName}</div>
            <div className="flex justify-between text-xs pt-2 border-t border-slate-100">
              <span>Total: <strong>{formatINR(r.totalAmount)}</strong></span>
              <span className="text-rose-700">Due: <strong>{formatINR(r.remainingAmount)}</strong></span>
            </div>
          </div>
        )}
      />

      {/* FundingBridge Proforma / Tax Invoice Print & Preview Modal */}
      <Modal open={Boolean(viewInvoice)} onClose={() => setViewInvoice(null)} title={`${viewInvoice?.invoiceType || 'Invoice'} — ${viewInvoice?.invoiceNumber}`} maxWidth="max-w-3xl">
        {viewInvoice && (() => {
          const r2 = (n) => Math.round(Number(n || 0) * 100) / 100;
          const isTax = viewInvoice.invoiceType === 'Tax Invoice';
          const isCredit = viewInvoice.invoiceType === 'Credit Note';
          const totalExcl = r2(viewInvoice.subtotal);
          const totalGst = r2(viewInvoice.totalGstAmount);
          const totalIncl = r2(viewInvoice.totalAmount);
          const paidIncl = r2(viewInvoice.paidAmount || 0);
          const remainingIncl = Math.max(0, r2(viewInvoice.remainingAmount ?? totalIncl - paidIncl));
          const itemsArr = viewInvoice.items || [];
          const avgGstPct = itemsArr.length > 0 ? Number(itemsArr[0].gstPercent ?? 18) : 18;
          const termsArr = Array.isArray(viewInvoice.paymentTerms) ? viewInvoice.paymentTerms : [];
          const term1Amt = termsArr.length >= 2 ? r2(termsArr[0].amount || 0) : 0;
          const tokenIncl =
            paidIncl > 0 && paidIncl < totalIncl
              ? paidIncl
              : !isTax && term1Amt > 0 && term1Amt < totalIncl
                ? term1Amt
                : 0;

          const breakdownRows = [{ label: 'Total Consultancy Fee', val: totalExcl, bold: false, shaded: false, cls: 'text-slate-700' }];
          if (isTax && viewInvoice.gstType === 'CGST_SGST' && totalGst > 0) {
            const halfPct = r2(avgGstPct / 2);
            breakdownRows.push({ label: `CGST @ ${halfPct}%`, val: r2(viewInvoice.cgstAmount || totalGst / 2), bold: false, shaded: false, cls: 'text-slate-700' });
            breakdownRows.push({ label: `SGST @ ${halfPct}%`, val: r2(viewInvoice.sgstAmount || totalGst - r2(totalGst / 2)), bold: false, shaded: false, cls: 'text-slate-700' });
          } else if (viewInvoice.gstType === 'IGST' && totalGst > 0) {
            breakdownRows.push({ label: `IGST @ ${avgGstPct}%`, val: r2(viewInvoice.igstAmount || totalGst), bold: false, shaded: false, cls: 'text-slate-700' });
          } else {
            breakdownRows.push({ label: `GST @ ${avgGstPct}%`, val: totalGst, bold: false, shaded: false, cls: 'text-slate-700' });
          }
          breakdownRows.push({
            label: isTax ? 'Total Invoice Charges' : 'Total Consultancy Charges',
            val: totalIncl,
            bold: true,
            shaded: true,
            cls: 'text-slate-900',
          });

          if (tokenIncl > 0 && tokenIncl < totalIncl) {
            const tokenExcl = avgGstPct > 0 ? r2(tokenIncl / (1 + avgGstPct / 100)) : tokenIncl;
            const tokenGst = r2(tokenIncl - tokenExcl);
            const balIncl = Math.max(0, r2(totalIncl - tokenIncl));
            const balExcl = Math.max(0, r2(totalExcl - tokenExcl));
            const balGst = Math.max(0, r2(balIncl - balExcl));
            breakdownRows.push({
              label: paidIncl > 0 ? 'Initial Payment Received (Term 1)' : 'Token Amount Payable Now',
              val: tokenExcl,
              bold: false,
              shaded: false,
              cls: 'text-slate-700',
            });
            breakdownRows.push({
              label: paidIncl > 0 ? `GST on Initial Payment @ ${avgGstPct}%` : `GST on Token Amount @ ${avgGstPct}%`,
              val: tokenGst,
              bold: false,
              shaded: false,
              cls: 'text-slate-700',
            });
            breakdownRows.push({
              label: paidIncl > 0 ? 'TOTAL AMOUNT PAID (TERM 1)' : 'TOTAL TOKEN AMOUNT PAYABLE NOW',
              val: tokenIncl,
              bold: true,
              shaded: true,
              cls: paidIncl > 0 ? 'text-emerald-700' : 'text-slate-900',
            });
            breakdownRows.push({ label: 'Balance Consultancy Fee', val: balExcl, bold: false, shaded: false, cls: 'text-slate-700' });
            breakdownRows.push({ label: `GST on Balance @ ${avgGstPct}%`, val: balGst, bold: false, shaded: false, cls: 'text-slate-700' });
            breakdownRows.push({
              label: isTax || paidIncl > 0 ? 'Balance Payable (Term 2)' : 'Balance Payable',
              val: balIncl,
              bold: true,
              shaded: true,
              cls: 'text-rose-700',
            });
          } else if (paidIncl > 0) {
            breakdownRows.push({ label: 'Amount Paid (Received)', val: paidIncl, bold: false, shaded: false, cls: 'text-emerald-700' });
            breakdownRows.push({
              label: 'Balance Payable',
              val: remainingIncl,
              bold: true,
              shaded: true,
              cls: remainingIncl > 0 ? 'text-rose-700' : 'text-emerald-700',
            });
          }

          const numPrefix = isTax ? 'Invoice No.:' : isCredit ? 'Credit Note No.:' : 'PI No.:';
          const defaultTermsText = isTax
            ? `1. This is an official GST Tax Invoice issued against consultancy services (${formatINR(totalExcl)} + GST ${formatINR(totalGst)} = ${formatINR(totalIncl)}).\n` +
              `2. Payments verified to date: ${formatINR(paidIncl)}. Balance payable: ${formatINR(remainingIncl)}.\n` +
              `3. Funding approval and disbursement are subject to lender appraisal, scheme rules, and required documentation.\n` +
              `4. Subject to Ghaziabad / Noida, Uttar Pradesh jurisdiction.`
            : `1. This proforma invoice is issued for payment request purposes only and is not a tax invoice.\n` +
              `2. The total consultancy fee is ${formatINR(totalExcl)} plus GST @ ${avgGstPct}% (${formatINR(totalGst)}), aggregating to ${formatINR(totalIncl)}.\n` +
              (tokenIncl > 0
                ? `3. Token advance of ${formatINR(tokenIncl)} (incl. GST) applies as Term 1; balance payable in Term 2 is ${formatINR(Math.max(0, totalIncl - tokenIncl))}, including GST.\n`
                : `3. Full payment of ${formatINR(totalIncl)} is payable as per agreed payment schedule.\n`) +
              `4. Funding approval and disbursement are subject to lender appraisal, scheme rules and required documents; no approval is guaranteed.\n` +
              `5. Government fees, statutory charges and third-party expenses, if any, are extra unless agreed in writing.`;

          return (
            <div className="space-y-5 text-xs">
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 print:border-none print:p-0">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-slate-300 pb-4">
                  <div>
                    <div className="text-sm font-extrabold text-navy-900 uppercase tracking-tight">{companyInfo.companyName}</div>
                    <div className="text-[11px] text-slate-500 max-w-sm mt-1 whitespace-pre-line">{companyInfo.address}</div>
                    {isTax && companyInfo.gstin && (
                      <div className="text-[11px] text-slate-600 mt-0.5 font-medium">GSTIN: {companyInfo.gstin}</div>
                    )}
                  </div>
                  <BrandLogo darkBg={false} />
                </div>

                {/* Centered Title */}
                <div className="text-center pt-1">
                  <div className="text-lg font-extrabold tracking-wide text-[#0B6B82] uppercase">
                    {viewInvoice.invoiceType || 'PROFORMA INVOICE'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {numPrefix} {viewInvoice.invoiceNumber}
                  </div>
                </div>

                {/* Grey Meta Band */}
                <div className="grid grid-cols-2 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-[11px]">
                  <div className="flex items-center gap-6">
                    <span className="text-slate-500 uppercase">ISSUE DATE</span>
                    <strong className="text-slate-900">{formatISTDate(viewInvoice.issueDate)}</strong>
                  </div>
                  <div className="flex items-center justify-end gap-6">
                    <span className="text-slate-500 uppercase">{isTax ? 'DUE DATE' : 'VALID UNTIL'}</span>
                    <strong className="text-slate-900">{formatISTDate(viewInvoice.dueDate)}</strong>
                  </div>
                </div>

                {/* Clean BILLING TO (No Address, No Aadhaar, No PAN, No Employee Ownership / Schemes) */}
                <div className="space-y-0.5 pt-1">
                  <div className="text-[11px] font-bold text-[#0B6B82] uppercase mb-1">BILLING TO</div>
                  <div className="text-xs font-extrabold text-slate-900 uppercase">{viewInvoice.clientName}</div>
                  {viewInvoice.clientContactPerson && (
                    <div className="text-[11px] text-slate-700">Represented by: {viewInvoice.clientContactPerson.toUpperCase()}</div>
                  )}
                  {viewInvoice.clientGstin && (
                    <div className="text-[11px] text-slate-700">GSTIN: <span className="font-mono">{viewInvoice.clientGstin.toUpperCase()}</span></div>
                  )}
                </div>

                {/* CONSULTANCY & PROFESSIONAL SERVICE CHARGES */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[#0B6B82] uppercase">CONSULTANCY & PROFESSIONAL SERVICE CHARGES</div>
                  <div className="overflow-x-auto border border-slate-200 rounded">
                    <table className="w-full text-[11px]">
                      <thead className="bg-[#0B6B82] text-white">
                        <tr>
                          <th className="px-3 py-2 text-left font-bold">DESCRIPTION</th>
                          <th className="px-2 py-2 text-right font-bold">QTY</th>
                          <th className="px-3 py-2 text-right font-bold">RATE</th>
                          <th className="px-3 py-2 text-right font-bold">GST</th>
                          <th className="px-3 py-2 text-right font-bold">AMOUNT</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {itemsArr.map((it, idx) => (
                          <tr key={idx} className="bg-white">
                            <td className="px-3 py-2.5 text-slate-800">{it.description}</td>
                            <td className="px-2 py-2.5 text-right">{it.quantity}</td>
                            <td className="px-3 py-2.5 text-right font-semibold">{formatINR(it.unitPrice)}</td>
                            <td className="px-3 py-2.5 text-right text-slate-700">
                              {formatINR(it.gstAmount)} <span className="text-slate-400">({it.gstPercent ?? 18}%)</span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-bold text-slate-900">{formatINR(it.lineTotal)}</td>
                          </tr>
                        ))}
                        {breakdownRows.map((row, rIdx) => (
                          <tr key={`bd-${rIdx}`} className={row.shaded ? 'bg-slate-50' : 'bg-white'}>
                            <td colSpan={4} className={`px-3 py-1.5 ${row.bold ? 'font-bold' : ''} ${row.cls}`}>
                              {row.label}
                            </td>
                            <td className={`px-3 py-1.5 text-right ${row.bold ? 'font-bold' : ''} ${row.cls}`}>
                              {formatINR(row.val)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* SCOPE OF SERVICES */}
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[#0B6B82] uppercase">SCOPE OF SERVICES</div>
                  <ol className="text-[11px] text-slate-700 space-y-0.5 leading-snug">
                    <li>1. Project report and financial report preparation.</li>
                    <li>2. Funding proposal preparation and supporting documentation.</li>
                    <li>3. Application preparation and submission for suitable funding routes.</li>
                    <li>4. Coordination and follow-up with relevant financial institutions.</li>
                    <li>5. Assistance with funding process and disbursement documentation/details.</li>
                  </ol>
                </div>

                {/* PAYMENT DETAILS + SCAN TO PAY QR */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[#0B6B82] uppercase">PAYMENT DETAILS</div>
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                    <table className="w-full sm:max-w-md border border-slate-200 text-[11px] border-collapse">
                      <tbody className="divide-y divide-slate-200">
                        {[
                          ['Pay Online (Razorpay)', bankDetails.razorpayPaymentLink || 'https://razorpay.me/@fundingbridgebusinesssolution'],
                          ['UPI ID', bankDetails.upiId || 'fundingbridge@idfcbank'],
                          ['Account Name', bankDetails.accountName],
                          ['Bank Name', bankDetails.bankName],
                          ['Account Number', bankDetails.accountNumber],
                          ['IFSC Code', bankDetails.ifsc],
                          ['SWIFT Code', bankDetails.swiftCode || 'IDFBINBBMUM'],
                          ['Branch', bankDetails.branch],
                        ].map(([k, v]) => (
                          <tr key={k}>
                            <td className="bg-slate-50 px-2.5 py-1 font-bold text-slate-700 border-r border-slate-200 w-36">{k}</td>
                            <td className="px-2.5 py-1 text-slate-800">
                              {k === 'Pay Online (Razorpay)' ? (
                                <a href={v} target="_blank" rel="noreferrer" className="text-[#0B6B82] font-semibold hover:underline break-all">
                                  {v}
                                </a>
                              ) : (
                                v
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {qrDataUrl && (
                      <div className="flex flex-col items-center shrink-0 pr-2">
                        <div className="text-[10px] font-bold text-navy-900 uppercase mb-1">SCAN TO PAY</div>
                        <img src={qrDataUrl} alt="UPI Payment QR" className="h-24 w-24 border border-slate-200 rounded p-0.5 bg-white" />
                      </div>
                    )}
                  </div>
                </div>

                {/* TERMS & CONDITIONS */}
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[#0B6B82] uppercase">TERMS & CONDITIONS</div>
                  <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-600 leading-relaxed">
                    {viewInvoice.termsAndConditions || defaultTermsText}
                  </pre>
                </div>

                {/* Signatory Footer */}
                <div className="flex items-end justify-between pt-4 border-t border-slate-200 text-[11px]">
                  <div>
                    <div className="text-slate-500 mb-5">For {companyInfo.companyName}</div>
                    <div className="w-32 border-t border-slate-300 pt-1 font-medium text-slate-700">Authorized Signatory</div>
                  </div>
                  <div className="text-slate-400">
                    {isTax ? 'This is a computer-generated tax invoice.' : 'This is a computer-generated proforma invoice.'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 print:hidden">
                <button type="button" onClick={() => handleEmailInvoice(viewInvoice)} className="fb-btn-secondary text-xs">
                  <Mail className="h-4 w-4" /> Email Invoice
                </button>
                <button type="button" onClick={() => window.print()} className="fb-btn-secondary text-xs">
                  <Printer className="h-4 w-4" /> Print Invoice
                </button>
                <button
                  type="button"
                  onClick={() => downloadBlob(`/invoices/${viewInvoice._id}/pdf`, `${viewInvoice.invoiceNumber.replace(/[\\/]+/g, '-')}.pdf`)}
                  className="fb-btn-primary text-xs"
                >
                  <Download className="h-4 w-4" /> Download A4 PDF
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      <ConfirmDialog
        open={Boolean(taxConvertTarget)}
        onClose={() => setTaxConvertTarget(null)}
        onConfirm={handleConvertTax}
        variant="primary"
        title="Generate Final Tax Invoice"
        message={`Issue an official Tax Invoice (FB/TI/...) linked to Proforma Invoice ${taxConvertTarget?.invoiceNumber}?`}
        confirmLabel="Generate Tax Invoice"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await api.delete(`/invoices/${deleteTarget._id}`);
          setDeleteTarget(null);
          load();
        }}
        title="Delete Invoice"
        message={`Permanently delete ${deleteTarget?.invoiceNumber} (${deleteTarget?.clientName})? Linked payments will be removed and client financials recalculated.`}
        confirmLabel="Delete Invoice"
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Create Invoice" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Invoice Type *</label>
              <select value={invoiceType} onChange={(e) => setInvoiceType(e.target.value)} className="fb-input">
                <option value="Proforma Invoice">Proforma Invoice</option>
                <option value="Tax Invoice">Tax Invoice</option>
                <option value="Credit Note">Credit Note</option>
              </select>
            </div>
            <div>
              <label className="fb-label">Client *</label>
              <select required value={clientId} onChange={(e) => handleSelectClient(e.target.value)} className="fb-input">
                <option value="">Select Client</option>
                {clients.map((c) => <option key={c._id} value={c._id}>{c.clientId} — {c.clientName}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Service (Search & Auto-Fill)</label>
              <SearchableServiceSelect
                services={services}
                value={serviceId}
                onChange={(sid) => handleServicePick(sid)}
                placeholder="Search & select service..."
              />
            </div>
            <div>
              <label className="fb-label">Schemes (Multiple Select)</label>
              <MultiSchemeSelect
                services={services}
                value={selectedSchemes}
                onChange={setSelectedSchemes}
              />
            </div>
          </div>

          <div><label className="fb-label">Line Item Description *</label><input required value={description} onChange={(e) => setDescription(e.target.value)} className="fb-input" /></div>
          <div className="grid grid-cols-3 gap-2">
            <div><label className="fb-label">Qty</label><input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="fb-input" /></div>
            <div><label className="fb-label">Rate Excl. GST</label><input type="number" required value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="fb-input" /></div>
            <div><label className="fb-label">GST %</label><input type="number" value={gstPercent} onChange={(e) => setGstPercent(e.target.value)} className="fb-input" /></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="fb-label">Aadhaar No.</label>
              <input value={clientAadhaar} onChange={(e) => setClientAadhaar(e.target.value.replace(/[^\d\s-]/g, '').slice(0, 14))} className="fb-input font-mono text-xs" placeholder="12-digit Aadhaar" />
            </div>
            <div>
              <label className="fb-label">PAN Card</label>
              <input value={clientPan} onChange={(e) => setClientPan(e.target.value.toUpperCase())} className="fb-input font-mono uppercase text-xs" placeholder="ABCDE1234F" />
            </div>
            <div>
              <label className="fb-label">GSTIN</label>
              <input value={clientGstin} onChange={(e) => setClientGstin(e.target.value.toUpperCase())} className="fb-input font-mono uppercase text-xs" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Client Owner (Employee)</label>
              <select value={clientOwnerId} onChange={(e) => setClientOwnerId(e.target.value)} className="fb-input text-xs">
                <option value="">Default Client Owner</option>
                {employees.map((emp) => <option key={emp._id} value={emp._id}>{emp.fullName} ({emp.employeeId})</option>)}
              </select>
            </div>
            <div>
              <label className="fb-label">Deal Closed By (Employee)</label>
              <select value={closedById} onChange={(e) => setClosedById(e.target.value)} className="fb-input text-xs">
                <option value="">Select Closing Employee</option>
                {employees.map((emp) => <option key={emp._id} value={emp._id}>{emp.fullName} ({emp.employeeId})</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="fb-label">GST Mode</label>
            <select value={gstType} onChange={(e) => setGstType(e.target.value)} className="fb-input">
              <option value="CGST_SGST">Intra-State (CGST + SGST)</option>
              <option value="IGST">Inter-State (IGST)</option>
              <option value="NONE">Exempt / No GST</option>
            </select>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
            <div className="text-xs font-bold text-navy-900">Initial Payment Received (Auto-fills Term 2 Outstanding)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="fb-label">Initial Payment (INR)</label>
                <input type="number" min={0} max={grandTotal || undefined} value={initialPaymentReceived} onChange={(e) => setInitialPaymentReceived(e.target.value)} className="fb-input text-xs" placeholder="0" />
              </div>
              <div>
                <label className="fb-label">Payment Mode</label>
                <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="fb-input text-xs">
                  {['Bank Transfer', 'UPI', 'NEFT', 'RTGS', 'IMPS', 'Razorpay', 'Cash', 'Cheque'].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="fb-label">UTR / Reference</label>
                <input value={transactionReference} onChange={(e) => setTransactionReference(e.target.value)} className="fb-input text-xs" placeholder="Optional Ref" />
              </div>
            </div>
            {initPayNum > 0 && grandTotal > 0 && (
              <div className="text-[11px] font-semibold text-navy-800 flex flex-wrap gap-3 pt-1">
                <span className="text-emerald-700">Term 1 (Paid): {formatINR(initPayNum)}</span>
                <span className="text-rose-700">Term 2 (Auto Outstanding): {formatINR(term2Outstanding)}</span>
              </div>
            )}
          </div>
          <div className="rounded-lg bg-navy-50 p-3 text-xs space-y-1">
            <div className="flex justify-between"><span>Taxable Subtotal:</span><strong>{formatINR(subtotal)}</strong></div>
            <div className="flex justify-between"><span>Total GST:</span><strong>{formatINR(gstAmt)}</strong></div>
            <div className="flex justify-between text-sm text-navy-900 border-t border-navy-200 pt-1"><span>Grand Total:</span><strong>{formatINR(grandTotal)}</strong></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" className="fb-btn-primary">Generate Invoice</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
