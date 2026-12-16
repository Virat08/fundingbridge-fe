import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Plus, Download, Printer, Eye, FileCheck, Mail, CheckCircle2 } from 'lucide-react';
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
  });
  const [companyInfo, setCompanyInfo] = useState({
    companyName: 'FUNDINGBRIDGE BUSINESS SOLUTIONS PRIVATE LIMITED',
    address: 'Khasra No. 474, Major Asharam Tyagi Marg, Saddiq Nagar, Ghaziabad, Uttar Pradesh - 201001',
  });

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
        if (cp) {
          setCompanyInfo({ companyName: cp.companyName, address: cp.address });
          if (cp.bankDetails) setBankDetails((b) => ({ ...b, ...cp.bankDetails }));
        }
      })
      .catch(() => {});
  }, []);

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
        {viewInvoice && (
          <div className="space-y-5 text-xs">
            {/* Reference-style Invoice Sheet */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 print:border-none print:p-0">
              <div className="flex items-start justify-between border-b-2 border-navy-800 pb-4">
                <div>
                  <div className="text-sm font-extrabold text-navy-900 uppercase">{companyInfo.companyName}</div>
                  <div className="text-[11px] text-slate-500 max-w-sm mt-1">{companyInfo.address}</div>
                </div>
                <BrandLogo darkBg={false} />
              </div>

              <div className="text-center">
                <div className="text-lg font-extrabold tracking-wide text-navy-900 uppercase">
                  {viewInvoice.invoiceType || 'PROFORMA INVOICE'}
                </div>
                <div className="font-mono text-xs font-bold text-gold-700">#{viewInvoice.invoiceNumber}</div>
              </div>

              <div className="grid grid-cols-2 rounded-lg border border-slate-200 p-3 bg-slate-50/50">
                <div>
                  <span className="font-bold text-navy-800">STATUS:</span> <StatusBadge value={viewInvoice.status} />
                </div>
                <div className="text-right space-y-0.5">
                  <div><strong>ISSUE DATE:</strong> {formatISTDate(viewInvoice.issueDate)}</div>
                  <div><strong>DUE DATE:</strong> {formatISTDate(viewInvoice.dueDate)}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-slate-200 p-3.5 bg-slate-50/40">
                <div className="space-y-0.5">
                  <div className="font-bold text-navy-900 uppercase mb-1">BILLING TO & IDENTIFICATION</div>
                  <div className="font-semibold text-navy-900">{viewInvoice.clientName}</div>
                  {viewInvoice.clientContactPerson && <div>Attn: {viewInvoice.clientContactPerson}</div>}
                  {viewInvoice.clientBillingAddress && <div>{viewInvoice.clientBillingAddress}</div>}
                  <div>{[viewInvoice.clientState, viewInvoice.clientPincode].filter(Boolean).join(' - ')}</div>
                  <div className="pt-1.5 mt-1.5 border-t border-slate-200 grid grid-cols-1 gap-0.5 text-[11px]">
                    <div><span className="text-slate-500 font-semibold">Aadhaar No.:</span> <span className="font-mono font-bold">{viewInvoice.clientAadhaar || 'Not Provided'}</span></div>
                    <div><span className="text-slate-500 font-semibold">PAN Card:</span> <span className="font-mono font-bold">{viewInvoice.clientPan || 'Not Provided'}</span></div>
                    <div><span className="text-slate-500 font-semibold">GSTIN:</span> <span className="font-mono font-bold">{viewInvoice.clientGstin || 'Not Provided'}</span></div>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-navy-900 uppercase mb-1">EMPLOYEE OWNERSHIP & SCHEMES</div>
                  <div><span className="text-slate-500 font-semibold">Client Owner:</span> <strong>{viewInvoice.clientOwnerName || viewInvoice.assignedTo?.fullName || '—'}</strong></div>
                  <div><span className="text-slate-500 font-semibold">Closed By:</span> <strong>{viewInvoice.closedByName || viewInvoice.closedBy?.fullName || viewInvoice.clientOwnerName || '—'}</strong></div>
                  {(viewInvoice.schemes?.length > 0 || viewInvoice.schemeName) && (
                    <div><span className="text-slate-500 font-semibold">Schemes:</span> <strong>{viewInvoice.schemes?.length ? viewInvoice.schemes.join(', ') : viewInvoice.schemeName}</strong></div>
                  )}
                  {Array.isArray(viewInvoice.paymentTerms) && viewInvoice.paymentTerms.length > 0 && (
                    <div className="pt-1.5 mt-1.5 border-t border-slate-200 space-y-0.5">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Payment Schedule</div>
                      {viewInvoice.paymentTerms.map((t, ti) => (
                        <div key={ti} className="flex justify-between text-[11px]">
                          <span>{t.termLabel || `Term ${ti + 1}`} ({t.status || 'Pending'})</span>
                          <strong>{formatINR(t.amount)}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-xs">
                  <thead className="bg-navy-800 text-white">
                    <tr>
                      <th className="px-3 py-2 text-left">DESCRIPTION</th>
                      <th className="px-3 py-2 text-right">QTY</th>
                      <th className="px-3 py-2 text-right">RATE</th>
                      <th className="px-3 py-2 text-right">GST</th>
                      <th className="px-3 py-2 text-right">AMOUNT</th>
                      <th className="px-3 py-2 text-left">PART PAYMENT TYPE :-</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewInvoice.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2.5 font-medium">{it.description}</td>
                        <td className="px-3 py-2.5 text-right">{it.quantity}</td>
                        <td className="px-3 py-2.5 text-right">{formatINR(it.unitPrice)}</td>
                        <td className="px-3 py-2.5 text-right">{formatINR(it.gstAmount)}</td>
                        <td className="px-3 py-2.5 text-right font-bold">{formatINR(it.lineTotal)}</td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {idx === 0 ? (viewInvoice.partPaymentTypeText || 'Full Payment') : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end">
                <div className="w-64 rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
                  <div className="flex justify-between font-bold text-navy-900 text-sm">
                    <span>Subtotal</span>
                    <span>{formatINR(viewInvoice.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700"><span>Paid</span><span>{formatINR(viewInvoice.paidAmount)}</span></div>
                  <div className="flex justify-between text-rose-700 font-bold"><span>Balance Due</span><span>{formatINR(viewInvoice.remainingAmount)}</span></div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                <div className="font-bold text-navy-900 uppercase">TERMS & CONDITIONS</div>
                <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-600 leading-relaxed">
                  {viewInvoice.termsAndConditions ||
                    '1. This Proforma Invoice is issued for payment confirmation purposes only and is not a tax invoice.\n2. The charges mentioned are applicable only to the services specified in this invoice.\n3. The client shall provide the required information and documents for timely execution of the services.\n4. Government fees, statutory charges, and third-party expenses, if any, are payable separately unless specifically mentioned.'}
                </pre>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 space-y-0.5 max-w-md">
                <div className="font-bold text-navy-900 uppercase mb-1">PAYMENT DETAILS</div>
                <div><strong>Account Name:</strong> {bankDetails.accountName}</div>
                <div><strong>Bank Name:</strong> {bankDetails.bankName}</div>
                <div><strong>Account Number:</strong> {bankDetails.accountNumber}</div>
                <div><strong>IFSC Code:</strong> {bankDetails.ifsc}</div>
                <div><strong>SWIFT Code:</strong> {bankDetails.swiftCode || 'IDFBINBBMUM'}</div>
                <div><strong>Branch:</strong> {bankDetails.branch}</div>
                <div><strong>UPI ID / QR Code:</strong> {bankDetails.upiId || '(if available)'}</div>
              </div>

              <div className="text-center text-[11px] text-slate-400 pt-2 border-t border-slate-200">
                This is a computer generated invoice.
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
        )}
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
