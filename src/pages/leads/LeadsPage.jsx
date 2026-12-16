import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  Plus,
  Upload,
  Download,
  LayoutGrid,
  Table as TableIcon,
  Search,
  AlertCircle,
  CheckCircle2,
  History,
  MessageSquarePlus,
  UserCheck,
} from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { FintechPageTransition } from '../../components/common/MotionPrimitives';
import { formatINR, formatISTDate, SPREADSHEET_LEAD_STATUSES, LEAD_ACTIVITY_TYPES, DOCUMENT_CATEGORIES } from '../../utils/formatters';

export default function LeadsPage() {
  const { hasPermission } = useAuth();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('table'); // table | kanban | import_history
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [exactDate, setExactDate] = useState('');
  const [datePreset, setDatePreset] = useState('all');
  const [sortBy, setSortBy] = useState('leadCreationDate');
  const [sortOrder, setSortOrder] = useState('desc');

  const [statusConfigs, setStatusConfigs] = useState([]);
  const [services, setServices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [importHistory, setImportHistory] = useState([]);

  // Bulk select / assign
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [bulkAssignee, setBulkAssignee] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Add Lead Modal
  const [addOpen, setAddOpen] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [submitError, setSubmitError] = useState('');

  // Optional operational accountability columns toggle (keeps 11 base columns intact)
  const [showOpsCols, setShowOpsCols] = useState(true);

  // Quick Update Status & Remarks Modal
  const [quickTarget, setQuickTarget] = useState(null);
  const [quickForm, setQuickForm] = useState({
    activityType: 'Follow-up Call',
    status: '',
    remarks: '',
    remarks2: '',
    remarks3: '',
    nextFollowUpDate: '',
    nextFollowUpTime: '',
  });
  const [quickDocFile, setQuickDocFile] = useState(null);
  const [quickDocCategory, setQuickDocCategory] = useState('Other Supporting Documents');
  const [quickError, setQuickError] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);

  // Excel import modal state
  const [excelOpen, setExcelOpen] = useState(false);
  const [excelFile, setExcelFile] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [distMode, setDistMode] = useState('all_employees');
  const [selectedEmpIds, setSelectedEmpIds] = useState([]);
  const [sheetScope, setSheetScope] = useState('all');
  const [importHistorical, setImportHistorical] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [importing, setImporting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm();

  const canCreate = hasPermission('leads:create');
  const canAssign = hasPermission('leads:assign');
  const canImport = hasPermission('leads:bulk_import');
  const canExport = hasPermission('leads:export');

  const activeStatusOptions = useMemo(() => {
    const active = statusConfigs.filter((s) => s.isActive !== false).map((s) => s.name);
    return active.length > 0 ? active : SPREADSHEET_LEAD_STATUSES;
  }, [statusConfigs]);

  const fetchLeads = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await api.get('/leads', {
          params: {
            page,
            limit: viewMode === 'kanban' ? 100 : 25,
            search,
            companyName: companyFilter,
            status: statusFilter,
            assignedTo: employeeFilter,
            exactDate: exactDate || undefined,
            datePreset,
            sortBy,
            sortOrder,
          },
        });
        setLeads(res.data.data.items);
        setPagination(res.data.data.pagination);
        setSelectedLeadIds([]);
      } finally {
        setLoading(false);
      }
    },
    [search, companyFilter, statusFilter, employeeFilter, exactDate, datePreset, sortBy, sortOrder, viewMode]
  );

  useEffect(() => {
    fetchLeads(1);
  }, [fetchLeads]);

  useEffect(() => {
    api.get('/leads/statuses').then((r) => setStatusConfigs(r.data.data || [])).catch(() => {});
    api.get('/services').then((r) => setServices(r.data.data || [])).catch(() => {});
    api
      .get('/employees')
      .then((r) => {
        const list = r.data.data || [];
        setEmployees(list);
        const activeSales = list.filter((e) => e.status === 'active' && e.role === 'SALES_EXECUTIVE');
        const defaultTargets = activeSales.length > 0 ? activeSales : list.filter((e) => e.status === 'active');
        setSelectedEmpIds(defaultTargets.map((e) => e._id));
      })
      .catch(() => {});
  }, []);

  const loadImportHistory = async () => {
    try {
      const res = await api.get('/leads/excel/history');
      setImportHistory(res.data.data || []);
    } catch {
      // ignore
    }
  };

  const watchMobile = watch('mobile');
  const watchEmail = watch('email');

  const checkDuplicates = async () => {
    if (!watchMobile && !watchEmail) return;
    try {
      const res = await api.get('/leads/check-duplicates', {
        params: { mobile: watchMobile, email: watchEmail },
      });
      const dups = res.data.data.duplicates || [];
      setDuplicateWarning(dups.length > 0 ? dups : null);
    } catch {
      // ignore
    }
  };

  const onCreateLead = async (values) => {
    setSubmitError('');
    try {
      await api.post('/leads', {
        ...values,
        allowDuplicate: Boolean(duplicateWarning),
      });
      setAddOpen(false);
      setDuplicateWarning(null);
      reset();
      fetchLeads(1);
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Failed to create lead');
    }
  };

  const openQuickUpdate = (e, row, overrideStatus = null) => {
    if (e?.stopPropagation) e.stopPropagation();
    const targetStatus = overrideStatus !== null ? overrideStatus : row.status || '';
    const defaultAct =
      targetStatus === 'Call Back'
        ? 'Callback Scheduled'
        : targetStatus === 'Docs Recieve'
          ? 'Document Received'
          : targetStatus === 'Not Answered'
            ? 'No-Contact Attempt'
            : 'Follow-up Call';
    setQuickError('');
    setQuickDocFile(null);
    setQuickTarget(row);
    setQuickForm({
      activityType: defaultAct,
      status: targetStatus,
      remarks: row.remarks || '',
      remarks2: row.remarks2 || '',
      remarks3: row.remarks3 || '',
      nextFollowUpDate: row.nextFollowUpDate
        ? new Date(row.nextFollowUpDate).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
        : '',
      nextFollowUpTime: row.nextFollowUpTime || '',
    });
  };

  const handleQuickSave = async (e) => {
    e.preventDefault();
    if (!quickTarget || quickSaving) return;
    setQuickError('');

    if (!quickForm.status) {
      setQuickError('Please select a lead status.');
      return;
    }
    const isNoContact = quickForm.activityType === 'No-Contact Attempt' || quickForm.status === 'Not Answered';
    const hasRemark =
      String(quickForm.remarks || '').trim() ||
      String(quickForm.remarks2 || '').trim() ||
      String(quickForm.remarks3 || '').trim();
    if (!isNoContact && !hasRemark) {
      setQuickError('Enter at least one remark (or choose "No-Contact Attempt" / "Not Answered").');
      return;
    }
    if (
      (quickForm.status === 'Call Back' || quickForm.activityType === 'Callback Scheduled') &&
      (!quickForm.nextFollowUpDate || !quickForm.nextFollowUpTime)
    ) {
      setQuickError('Callback Date and Callback Time are mandatory when Call Back is selected.');
      return;
    }

    setQuickSaving(true);
    try {
      await api.post(`/leads/${quickTarget._id}/followup`, {
        activityType: quickForm.activityType,
        status: quickForm.status,
        remarks: quickForm.remarks,
        remarks2: quickForm.remarks2,
        remarks3: quickForm.remarks3,
        nextFollowUpDate: quickForm.nextFollowUpDate || undefined,
        nextFollowUpTime: quickForm.nextFollowUpTime || undefined,
      });

      if (quickDocFile) {
        const fd = new FormData();
        fd.append('file', quickDocFile);
        fd.append('title', quickDocFile.name);
        fd.append('category', quickDocCategory);
        fd.append('leadId', quickTarget._id);
        await api.post('/documents', fd);
      }

      setQuickTarget(null);
      setQuickDocFile(null);
      fetchLeads(pagination.page);
    } catch (err) {
      setQuickError(err.response?.data?.message || 'Failed to update lead follow-up');
    } finally {
      setQuickSaving(false);
    }
  };

  const handleBulkAssign = async () => {
    if (!bulkAssignee || selectedLeadIds.length === 0) return;
    setBulkBusy(true);
    try {
      await api.post('/leads/bulk-assign', {
        leadIds: selectedLeadIds,
        assignedTo: bulkAssignee,
      });
      setBulkAssignee('');
      setSelectedLeadIds([]);
      fetchLeads(pagination.page);
    } finally {
      setBulkBusy(false);
    }
  };

  const toggleRowSelect = (e, id) => {
    e.stopPropagation();
    setSelectedLeadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAllSelect = () => {
    if (selectedLeadIds.length === leads.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(leads.map((l) => l._id));
    }
  };

  const handleSort = (key) => {
    if (sortBy === key) {
      setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const handleKanbanStatusChange = async (leadId, newStatus) => {
    const targetLead = leads.find((l) => l._id === leadId);
    if (targetLead) {
      openQuickUpdate(null, targetLead, newStatus);
      return;
    }
    await api.post(`/leads/${leadId}/followup`, { status: newStatus });
    fetchLeads(pagination.page);
  };

  const handleExcelPreview = async (file, histFlag = importHistorical, scopeFlag = sheetScope) => {
    if (!file) return;
    setExcelFile(file);
    setImportResult(null);
    const form = new FormData();
    form.append('file', file);
    form.append('importHistoricalStatusRemarks', String(histFlag));
    form.append('sheetScope', scopeFlag);
    try {
      const res = await api.post('/leads/excel/preview', form);
      setPreviewData(res.data.data);
    } catch (err) {
      setPreviewData({ error: err.response?.data?.message || 'Failed to parse Excel' });
    }
  };

  const handleExcelCommit = async () => {
    if (!excelFile) return;
    setImporting(true);
    try {
      const form = new FormData();
      form.append('file', excelFile);
      form.append('distributionMode', distMode);
      form.append('employeeIds', JSON.stringify(selectedEmpIds));
      form.append('skipDuplicates', 'true');
      form.append('importHistoricalStatusRemarks', String(importHistorical));
      form.append('sheetScope', sheetScope);
      const res = await api.post('/leads/excel/import', form);
      setImportResult(res.data.data);
      fetchLeads(1);
    } catch (err) {
      setPreviewData((prev) => ({ ...(prev || {}), error: err.response?.data?.message || 'Failed to import Excel' }));
    } finally {
      setImporting(false);
    }
  };

  const handleExport = () => {
    const qs = new URLSearchParams();
    if (statusFilter) qs.set('status', statusFilter);
    if (employeeFilter) qs.set('assignedTo', employeeFilter);
    if (exactDate) qs.set('exactDate', exactDate);
    const qStr = qs.toString() ? `?${qs.toString()}` : '';
    downloadBlob(`/leads/export/excel${qStr}`, 'fundingbridge-leads.xlsx');
  };

  // Exact 11-column spreadsheet sequence matching "Funding Bridge Leads - Prabhat.pdf"
  const columns = [
    ...(canAssign
      ? [
          {
            key: '_select',
            label: (
              <input
                type="checkbox"
                checked={leads.length > 0 && selectedLeadIds.length === leads.length}
                onChange={toggleAllSelect}
                aria-label="Select all leads"
              />
            ),
            render: (r) => (
              <input
                type="checkbox"
                checked={selectedLeadIds.includes(r._id)}
                onChange={(e) => toggleRowSelect(e, r._id)}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Select ${r.clientName || r.businessName}`}
              />
            ),
          },
        ]
      : []),
    {
      key: 'leadCreationDate',
      label: '1. Date',
      sortable: true,
      render: (r) => (
        <span className="text-xs font-medium text-ink-secondary tabular-nums">
          {formatISTDate(r.leadCreationDate || r.createdAt)}
        </span>
      ),
    },
    {
      key: 'clientName',
      label: '2. Client Name',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-semibold text-ink-primary">{r.clientName || r.contactPerson || r.businessName}</div>
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
            <span className="text-[11px] font-mono text-ink-secondary">{r.leadId}</span>
            {r.ageing && (
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                  r.ageing.severity === 'danger'
                    ? 'bg-rose-500/15 text-[#DC5656]'
                    : r.ageing.severity === 'warning'
                      ? 'bg-amber-500/15 text-[#E6A23C]'
                      : r.ageing.severity === 'info'
                        ? 'bg-sky-500/15 text-[#3288C7]'
                        : 'bg-emerald-500/15 text-[#159B72]'
                }`}
              >
                {r.ageing.days}d · {r.ageing.category}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'mobile',
      label: '3. Contact No.',
      sortable: true,
      render: (r) => <span className="font-mono text-xs tabular-nums">{r.mobile}</span>,
    },
    {
      key: 'email',
      label: '4. Email',
      sortable: true,
      render: (r) => <span className="text-xs text-ink-secondary">{r.email || '—'}</span>,
    },
    {
      key: 'companyName',
      label: '5. Company Name',
      sortable: true,
      render: (r) => <span className="text-xs font-medium">{r.companyName || '—'}</span>,
    },
    {
      key: 'address',
      label: '6. Address',
      render: (r) => (
        <span className="text-xs text-ink-secondary max-w-[200px] truncate block" title={r.address || [r.city, r.state].filter(Boolean).join(', ')}>
          {r.address || [r.city, r.state].filter(Boolean).join(', ') || '—'}
        </span>
      ),
    },
    {
      key: 'assignedTo',
      label: '7. Alloted To',
      render: (r) =>
        r.assignedTo ? (
          <span className="text-xs font-semibold text-navy-700">{r.assignedTo.fullName}</span>
        ) : r.allottedToName ? (
          <span className="text-xs font-medium text-ink-secondary">{r.allottedToName}</span>
        ) : (
          <span className="text-xs text-ink-secondary/60">Unassigned</span>
        ),
    },
    {
      key: 'status',
      label: '8. Status',
      sortable: true,
      render: (r) => <StatusBadge value={r.status} />,
    },
    {
      key: 'remarks',
      label: '9. Remarks',
      render: (r) => (
        <span className="text-xs max-w-[210px] truncate block" title={r.remarks}>
          {r.remarks || <span className="text-ink-secondary/50">—</span>}
        </span>
      ),
    },
    {
      key: 'remarks2',
      label: '10. Remarks II',
      render: (r) => (
        <span className="text-xs max-w-[180px] truncate block" title={r.remarks2}>
          {r.remarks2 || <span className="text-ink-secondary/50">—</span>}
        </span>
      ),
    },
    {
      key: 'remarks3',
      label: '11. Remarks III',
      render: (r) => (
        <span className="text-xs max-w-[180px] truncate block" title={r.remarks3}>
          {r.remarks3 || <span className="text-ink-secondary/50">—</span>}
        </span>
      ),
    },
    ...(showOpsCols
      ? [
          {
            key: 'lastContactDate',
            label: 'Last Contact',
            render: (r) => (
              <span className="text-xs text-ink-secondary whitespace-nowrap">
                {r.lastContactDate ? formatISTDate(r.lastContactDate) : 'Not Contacted'}
              </span>
            ),
          },
          {
            key: 'nextFollowUpDate',
            label: 'Next Follow-up',
            sortable: true,
            render: (r) =>
              r.nextFollowUpDate ? (
                <div className="text-xs whitespace-nowrap">
                  <div className="font-semibold text-ink-primary">{formatISTDate(r.nextFollowUpDate)}</div>
                  {r.nextFollowUpTime && <div className="text-[11px] text-gold-400">{r.nextFollowUpTime} IST</div>}
                </div>
              ) : (
                <span className="text-xs text-ink-secondary/50">—</span>
              ),
          },
          {
            key: 'activityCount',
            label: 'Activities',
            render: (r) => (
              <span className="inline-flex items-center justify-center rounded-full bg-navy-800/40 border border-hairline px-2 py-0.5 text-[11px] font-semibold text-ink-primary">
                {r.activityCount || 0}
              </span>
            ),
          },
          {
            key: 'followUpStatus',
            label: 'Follow-up Status',
            render: (r) =>
              r.followUpStatus && r.followUpStatus !== 'None' ? (
                <StatusBadge value={r.followUpStatus} />
              ) : (
                <span className="text-xs text-ink-secondary/50">—</span>
              ),
          },
        ]
      : []),
    {
      key: 'actions',
      label: 'Quick Action',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => openQuickUpdate(e, r)}
          className="inline-flex items-center gap-1 rounded-lg border border-gold-500/35 bg-gold-500/10 px-2.5 py-1 text-[11px] font-semibold text-gold-400 hover:bg-gold-500/20 transition"
          title="Update Status & Remarks"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" /> Update
        </button>
      ),
    },
  ];

  return (
    <FintechPageTransition className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink-primary">Lead Management</h1>
          <p className="text-xs text-ink-secondary">
            11-column spreadsheet format (Date → Client Name → Contact No. → Email → Company Name → Address → Alloted To → Status → Remarks I/II/III) with full follow-up audit history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canImport && (
            <>
              <button
                type="button"
                onClick={() => {
                  setViewMode('import_history');
                  loadImportHistory();
                }}
                className="fb-btn-secondary text-xs"
              >
                <History className="h-4 w-4" /> Import History
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewData(null);
                  setImportResult(null);
                  setExcelFile(null);
                  setExcelOpen(true);
                }}
                className="fb-btn-secondary text-xs"
              >
                <Upload className="h-4 w-4" /> Bulk Excel Import
              </button>
            </>
          )}
          {canExport && (
            <button type="button" onClick={handleExport} className="fb-btn-secondary text-xs">
              <Download className="h-4 w-4" /> Export Excel
            </button>
          )}
          {canCreate && (
            <button type="button" onClick={() => setAddOpen(true)} className="fb-btn-gold text-xs">
              <Plus className="h-4 w-4" /> Add Lead
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="fb-card p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Client Name, Contact No., Email, Remarks..."
            className="fb-input pl-9 py-1.5 text-xs"
          />
        </div>

        <input
          type="text"
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          placeholder="Filter Company Name..."
          className="fb-input w-44 py-1.5 text-xs"
        />

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="fb-input w-auto py-1.5 text-xs">
          <option value="">All Statuses</option>
          <option value="__BLANK__">Pending / Blank Status</option>
          {activeStatusOptions.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        {employees.length > 1 && (
          <select value={employeeFilter} onChange={(e) => setEmployeeFilter(e.target.value)} className="fb-input w-auto py-1.5 text-xs">
            <option value="">All Employees</option>
            {employees.map((e) => (
              <option key={e._id} value={e._id}>{e.fullName}</option>
            ))}
          </select>
        )}

        <input
          type="date"
          value={exactDate}
          onChange={(e) => setExactDate(e.target.value)}
          className="fb-input w-auto py-1.5 text-xs"
          title="Filter by exact Date"
        />

        {!exactDate && (
          <select value={datePreset} onChange={(e) => setDatePreset(e.target.value)} className="fb-input w-auto py-1.5 text-xs">
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="last7">Last 7 Days</option>
            <option value="last30">Last 30 Days</option>
            <option value="this_month">This Month</option>
          </select>
        )}

        <button
          type="button"
          onClick={() => setShowOpsCols((v) => !v)}
          className={`fb-btn-secondary py-1.5 text-xs ${showOpsCols ? 'border-gold-500/40 text-gold-400' : ''}`}
          title="Show or hide Lead Ageing, Last Contact, Next Follow-up & Activity Count columns"
        >
          {showOpsCols ? 'Ops Columns: ON' : 'Ops Columns: OFF'}
        </button>

        <div className="flex rounded-xl border border-hairline p-0.5 bg-slate-50 ml-auto">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              viewMode === 'table' ? 'bg-navy-800 text-white shadow-xs' : 'text-ink-secondary'
            }`}
          >
            <TableIcon className="h-3.5 w-3.5" /> Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              viewMode === 'kanban' ? 'bg-navy-800 text-white shadow-xs' : 'text-ink-secondary'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Kanban
          </button>
        </div>
      </div>

      {/* Bulk Assign Action Bar */}
      {canAssign && selectedLeadIds.length > 0 && (
        <div className="fb-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 border-gold-500/40 bg-gold-50">
          <span className="text-xs font-bold text-ink-primary flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-gold-500" />
            {selectedLeadIds.length} lead(s) selected for allotment
          </span>
          <div className="flex items-center gap-2">
            <select
              value={bulkAssignee}
              onChange={(e) => setBulkAssignee(e.target.value)}
              className="fb-input py-1 text-xs w-52"
            >
              <option value="">Select Employee...</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>{e.fullName} ({e.role})</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!bulkAssignee || bulkBusy}
              onClick={handleBulkAssign}
              className="fb-btn-gold text-xs py-1.5"
            >
              {bulkBusy ? 'Allotting...' : 'Allot Selected'}
            </button>
          </div>
        </div>
      )}

      {viewMode === 'table' && (
        <DataTable
          columns={columns}
          rows={leads}
          loading={loading}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          pagination={pagination}
          onPageChange={fetchLeads}
          onRowClick={(r) => navigate(`/leads/${r._id}`)}
        />
      )}

      {viewMode === 'kanban' && (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {['', ...activeStatusOptions].map((colStatus) => {
            const colLabel = colStatus || 'Pending Update (Blank)';
            const colLeads = leads.filter((l) => (l.status || '') === colStatus);
            return (
              <div key={colLabel} className="w-72 shrink-0 rounded-2xl bg-slate-50 border border-hairline p-3">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase text-ink-primary">{colLabel}</span>
                  <span className="rounded-full bg-navy-800 px-2 py-0.5 text-[11px] font-bold text-gold-300">
                    {colLeads.length}
                  </span>
                </div>
                <div className="space-y-2.5 max-h-[65vh] overflow-y-auto">
                  {colLeads.map((l) => (
                    <div
                      key={l._id}
                      className="fb-card p-3 hover:border-gold-500/50 transition cursor-pointer"
                      onClick={() => navigate(`/leads/${l._id}`)}
                    >
                      <div className="flex items-center justify-between text-[11px] text-ink-secondary">
                        <span className="font-semibold text-navy-700">{l.leadId}</span>
                        <span>{formatISTDate(l.leadCreationDate)}</span>
                      </div>
                      <div className="mt-1 font-semibold text-sm text-ink-primary">{l.clientName || l.contactPerson}</div>
                      <div className="text-xs text-ink-secondary">{l.companyName || l.address || l.mobile}</div>
                      {l.remarks && (
                        <div className="mt-1.5 text-[11px] text-ink-secondary line-clamp-2 italic">“{l.remarks}”</div>
                      )}
                      <div className="mt-2 pt-2 border-t border-hairline flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                        <span className="text-[11px] text-ink-secondary truncate">{l.assignedTo?.fullName || l.allottedToName || 'Unassigned'}</span>
                        <select
                          value={l.status || ''}
                          onChange={(e) => handleKanbanStatusChange(l._id, e.target.value)}
                          className="fb-input text-[11px] w-auto px-1.5 py-0.5"
                        >
                          <option value="">Blank</option>
                          {activeStatusOptions.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                  {colLeads.length === 0 && (
                    <div className="text-center py-6 text-xs text-ink-secondary">No leads</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'import_history' && (
        <div className="fb-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink-primary">Excel Import History</h2>
            <button type="button" onClick={() => setViewMode('table')} className="fb-btn-secondary text-xs">
              Back to Leads
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-hairline text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-ink-secondary">Batch</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-ink-secondary">File</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-ink-secondary">Uploaded By</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-ink-secondary">Imported</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-ink-secondary">Duplicates</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-ink-secondary">Errors</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-ink-secondary">Date (IST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {importHistory.map((h) => (
                  <tr key={h._id}>
                    <td className="px-3 py-2 font-semibold">{h.batchCode}</td>
                    <td className="px-3 py-2">{h.fileName}</td>
                    <td className="px-3 py-2">{h.uploadedBy?.fullName}</td>
                    <td className="px-3 py-2 text-emerald-700 font-semibold">{h.importedCount}</td>
                    <td className="px-3 py-2 text-amber-700">{h.duplicateCount}</td>
                    <td className="px-3 py-2 text-rose-700">{h.errorCount}</td>
                    <td className="px-3 py-2 text-xs">{formatISTDate(h.createdAt, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Status & Remarks Update Modal */}
      <Modal
        open={Boolean(quickTarget)}
        onClose={() => setQuickTarget(null)}
        title={`Update Follow-up & Accountability — ${quickTarget?.clientName || quickTarget?.businessName || ''}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleQuickSave} className="space-y-3.5">
          <div className="rounded-xl border border-hairline bg-slate-50 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-ink-primary">{quickTarget?.leadId}</strong> · {quickTarget?.mobile}
              {quickTarget?.ageing ? ` · ${quickTarget.ageing.category} (${quickTarget.ageing.days}d)` : ''}
            </span>
            <span className="text-ink-secondary">
              Activities: <strong>{quickTarget?.activityCount || 0}</strong>
            </span>
          </div>

          {quickError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 font-medium">
              {quickError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Activity Type *</label>
              <select
                value={quickForm.activityType}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuickForm((prev) => ({
                    ...prev,
                    activityType: val,
                    status:
                      val === 'No-Contact Attempt' && !prev.status
                        ? 'Not Answered'
                        : val === 'Callback Scheduled' && !prev.status
                          ? 'Call Back'
                          : prev.status,
                  }));
                }}
                className="fb-input"
              >
                {LEAD_ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fb-label">Status *</label>
              <select
                value={quickForm.status}
                onChange={(e) => {
                  const nextSt = e.target.value;
                  setQuickForm((prev) => ({
                    ...prev,
                    status: nextSt,
                    activityType:
                      nextSt === 'Call Back'
                        ? 'Callback Scheduled'
                        : nextSt === 'Docs Recieve'
                          ? 'Document Received'
                          : nextSt === 'Not Answered'
                            ? 'No-Contact Attempt'
                            : prev.activityType,
                  }));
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
              quickForm.status === 'Call Back' || quickForm.activityType === 'Callback Scheduled'
                ? 'border-gold-500/40 bg-gold-50/40'
                : 'border-hairline bg-slate-50/40'
            }`}
          >
            <div className="text-[11px] font-bold uppercase text-ink-secondary mb-2">
              {quickForm.status === 'Call Back' || quickForm.activityType === 'Callback Scheduled'
                ? 'Callback Reminder Scheduling (Mandatory)'
                : 'Next Follow-up Schedule (Optional)'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="fb-label">
                  Follow-up Date {quickForm.status === 'Call Back' ? '*' : ''}
                </label>
                <input
                  type="date"
                  required={quickForm.status === 'Call Back'}
                  value={quickForm.nextFollowUpDate}
                  onChange={(e) => setQuickForm({ ...quickForm, nextFollowUpDate: e.target.value })}
                  className="fb-input"
                />
              </div>
              <div>
                <label className="fb-label">
                  Follow-up Time {quickForm.status === 'Call Back' ? '*' : ''}
                </label>
                <input
                  type="time"
                  required={quickForm.status === 'Call Back'}
                  value={quickForm.nextFollowUpTime}
                  onChange={(e) => setQuickForm({ ...quickForm, nextFollowUpTime: e.target.value })}
                  className="fb-input"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="fb-label">
              Remarks {quickForm.activityType === 'No-Contact Attempt' || quickForm.status === 'Not Answered' ? '(Optional for no-contact)' : '*'}
            </label>
            <textarea
              rows={2}
              value={quickForm.remarks}
              onChange={(e) => setQuickForm({ ...quickForm, remarks: e.target.value })}
              className="fb-input"
              placeholder="Primary call / follow-up observation..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="fb-label">Remarks II</label>
              <textarea
                rows={2}
                value={quickForm.remarks2}
                onChange={(e) => setQuickForm({ ...quickForm, remarks2: e.target.value })}
                className="fb-input"
                placeholder="Second follow-up notes..."
              />
            </div>
            <div>
              <label className="fb-label">Remarks III</label>
              <textarea
                rows={2}
                value={quickForm.remarks3}
                onChange={(e) => setQuickForm({ ...quickForm, remarks3: e.target.value })}
                className="fb-input"
                placeholder="Third follow-up notes..."
              />
            </div>
          </div>

          {(quickForm.status === 'Docs Recieve' || quickForm.activityType === 'Document Received') && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
              <div className="text-[11px] font-bold uppercase text-semantic-success">
                Optional Document Upload (Docs Recieve)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={quickDocCategory}
                  onChange={(e) => setQuickDocCategory(e.target.value)}
                  className="fb-input text-xs"
                >
                  {DOCUMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="file"
                  onChange={(e) => setQuickDocFile(e.target.files?.[0] || null)}
                  className="fb-input text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setQuickTarget(null)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" disabled={quickSaving} className="fb-btn-gold">
              {quickSaving ? 'Logging Activity...' : 'Save & Log History'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Lead Modal (Aligned to 11 Columns) */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create New Lead" maxWidth="max-w-3xl">
        <form onSubmit={handleSubmit(onCreateLead)} className="space-y-4">
          {submitError && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{submitError}</div>}
          {duplicateWarning && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <strong>Possible Duplicate Detected:</strong> {duplicateWarning[0].leadId} ({duplicateWarning[0].clientName || duplicateWarning[0].businessName} - {duplicateWarning[0].mobile}). Submitting will still save if you proceed.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="fb-label">1. Date</label>
              <input type="date" {...register('date')} className="fb-input" />
            </div>
            <div>
              <label className="fb-label">2. Client Name *</label>
              <input {...register('clientName', { required: true })} className="fb-input" placeholder="e.g. Rajesh Sharma" />
            </div>
            <div>
              <label className="fb-label">3. Contact No. (Indian / Intl) *</label>
              <input {...register('mobile', { required: true })} onBlur={checkDuplicates} className="fb-input" placeholder="+919876543210 or +1..." />
            </div>
            <div>
              <label className="fb-label">4. Email</label>
              <input type="email" {...register('email')} onBlur={checkDuplicates} className="fb-input" placeholder="client@company.in" />
            </div>
            <div>
              <label className="fb-label">5. Company Name</label>
              <input {...register('companyName')} className="fb-input" placeholder="Separate from Address" />
            </div>
            <div>
              <label className="fb-label">6. Address</label>
              <input {...register('address')} className="fb-input" placeholder="City, State / Full Address" />
            </div>
            <div>
              <label className="fb-label">7. Alloted To Employee</label>
              <select {...register('assignedTo')} className="fb-input">
                <option value="">Unassigned</option>
                {employees.map((e) => (
                  <option key={e._id} value={e._id}>{e.fullName} ({e.employeeId})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fb-label">8. Initial Status (Optional)</label>
              <select {...register('status')} className="fb-input">
                <option value="">Leave Blank (Employee Updates)</option>
                {activeStatusOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fb-label">Interested Service</label>
              <select {...register('interestedService')} className="fb-input">
                <option value="">Select Service</option>
                {services.map((s) => (
                  <option key={s._id} value={s._id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="fb-label">Required Funding Amount (INR)</label>
              <input type="number" {...register('requiredFundingAmount')} className="fb-input" placeholder="0" />
            </div>
            <div>
              <label className="fb-label">9. Remarks</label>
              <input {...register('remarks')} className="fb-input" placeholder="Leave blank if pending contact" />
            </div>
            <div>
              <label className="fb-label">10. Remarks II</label>
              <input {...register('remarks2')} className="fb-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="fb-label">11. Remarks III</label>
              <input {...register('remarks3')} className="fb-input" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="fb-btn-secondary">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="fb-btn-gold">
              {isSubmitting ? 'Saving...' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Excel Bulk Import Modal */}
      <Modal open={excelOpen} onClose={() => setExcelOpen(false)} title="Excel Bulk Lead Import (11-Column & Meta FB/IG Templates)" maxWidth="max-w-4xl">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-navy-50 border border-hairline p-3">
            <div className="text-xs text-ink-primary space-y-0.5">
              <div>
                <strong>11-Column Template:</strong> Date, Client Name, Contact No., Email, Company Name, Address, Alloted To, Status, Remarks...
              </div>
              <div>
                <strong>Meta (FB/IG) Template:</strong> platform, phone_number, full_name, email, state (+ optional funding/turnover/company_name)
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadBlob('/leads/excel/template?template=11col', 'fundingbridge-leads-template.xlsx')}
                className="fb-btn-secondary text-xs py-1.5"
              >
                <Download className="h-3.5 w-3.5" /> 11-Col Template
              </button>
              <button
                type="button"
                onClick={() => downloadBlob('/leads/excel/template?template=meta', 'fundingbridge-meta-leads-template.xlsx')}
                className="fb-btn-secondary text-xs py-1.5"
              >
                <Download className="h-3.5 w-3.5" /> Meta (FB/IG) Template
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[240px]">
              <label className="fb-label">Upload Excel / CSV File (.xlsx, .xls, .csv)</label>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => e.target.files?.[0] && handleExcelPreview(e.target.files[0], importHistorical, sheetScope)}
                className="fb-input"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-5">
              <label className="inline-flex items-center gap-2 text-xs text-ink-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={sheetScope === 'all'}
                  onChange={(e) => {
                    const nextScope = e.target.checked ? 'all' : 'first';
                    setSheetScope(nextScope);
                    if (excelFile) handleExcelPreview(excelFile, importHistorical, nextScope);
                  }}
                />
                Import All Sheets in Workbook
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-ink-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={importHistorical}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setImportHistorical(val);
                    if (excelFile) handleExcelPreview(excelFile, val, sheetScope);
                  }}
                />
                Import Status & Remarks
              </label>
            </div>
          </div>

          {previewData?.error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{previewData.error}</div>
          )}

          {previewData?.summary && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-secondary">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-ink-primary">
                  Detected: {previewData.templateType === 'meta' ? 'Meta (FB/IG) Lead Ads Template' : '11-Column Reference Template'} · {previewData.summary.sheetCount || 1} sheet(s)
                </span>
                {previewData.sheets?.length > 1 && (
                  <span className="truncate max-w-md">
                    Sheets: {previewData.sheets.map((s) => `${s.name} (${s.rowCount})`).join(', ')}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-slate-100 p-2.5">
                  <div className="text-lg font-bold text-ink-primary">{previewData.summary.totalRows}</div>
                  <div className="text-[11px] text-ink-secondary">Total Rows</div>
                </div>
                <div className="rounded-xl bg-emerald-50 p-2.5">
                  <div className="text-lg font-bold text-emerald-700">{previewData.summary.validCount}</div>
                  <div className="text-[11px] text-emerald-700">Ready to Import</div>
                </div>
                <div className="rounded-xl bg-amber-50 p-2.5">
                  <div className="text-lg font-bold text-amber-700">{previewData.summary.duplicateCount}</div>
                  <div className="text-[11px] text-amber-700">Duplicates Skipped</div>
                </div>
                <div className="rounded-xl bg-rose-50 p-2.5">
                  <div className="text-lg font-bold text-rose-700">{previewData.summary.errorCount}</div>
                  <div className="text-[11px] text-rose-700">Invalid Rows</div>
                </div>
              </div>

              {(previewData.invalidRows.length > 0 || previewData.duplicateRows.length > 0) && (
                <div className="max-h-32 overflow-y-auto rounded-lg border border-hairline p-2 text-xs space-y-1">
                  {[...previewData.invalidRows, ...previewData.duplicateRows].slice(0, 50).map((r, idx) => (
                    <div key={`${r.sheetName || 's'}-${r.rowNumber}-${idx}`} className="text-rose-700">
                      {r.sheetName ? `[${r.sheetName}] ` : ''}Row {r.rowNumber} ({r.clientName || r.mobile || 'Empty'}): {r.errors.join(', ')}
                    </div>
                  ))}
                </div>
              )}

              {/* Preview Table */}
              {previewData.validRows.length > 0 && (
                <div className="max-h-44 overflow-auto rounded-xl border border-hairline text-[11px]">
                  <table className="min-w-full divide-y divide-hairline">
                    <thead className="bg-slate-50 sticky top-0">
                      <tr>
                        {previewData.sheets?.length > 1 && <th className="px-2 py-1.5 text-left">Sheet</th>}
                        <th className="px-2 py-1.5 text-left">Source</th>
                        <th className="px-2 py-1.5 text-left">Client Name</th>
                        <th className="px-2 py-1.5 text-left">Contact No.</th>
                        <th className="px-2 py-1.5 text-left">Email</th>
                        <th className="px-2 py-1.5 text-left">Company / Turnover</th>
                        <th className="px-2 py-1.5 text-left">State / Address</th>
                        <th className="px-2 py-1.5 text-left">Funding Req</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {previewData.validRows.slice(0, 15).map((r, idx) => (
                        <tr key={`${r.sheetName || 's'}-${r.rowNumber}-${idx}`}>
                          {previewData.sheets?.length > 1 && <td className="px-2 py-1 text-ink-secondary">{r.sheetName}</td>}
                          <td className="px-2 py-1">{r.leadSource || 'Excel Import'}</td>
                          <td className="px-2 py-1 font-semibold">{r.clientName}</td>
                          <td className="px-2 py-1 font-mono">{r.contactNo}</td>
                          <td className="px-2 py-1">{r.email || '—'}</td>
                          <td className="px-2 py-1">{r.companyName || r.turnoverLabel || '—'}</td>
                          <td className="px-2 py-1">{r.address || r.state || '—'}</td>
                          <td className="px-2 py-1">{r.fundingLabel || (r.requiredFundingAmount > 0 ? `₹${r.requiredFundingAmount.toLocaleString('en-IN')}` : '—')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-hairline">
                <div>
                  <label className="fb-label">Assignment Mode</label>
                  <select value={distMode} onChange={(e) => setDistMode(e.target.value)} className="fb-input">
                    <option value="all_employees">Distribute Equally Among All Active Employees</option>
                    <option value="equal_distribution">Distribute Equally Among Selected Employees</option>
                    <option value="single">Assign All to Single Employee</option>
                    <option value="from_sheet">Use &quot;Alloted To&quot; Column from Sheet</option>
                    <option value="unassigned">Leave Unassigned</option>
                  </select>
                  {distMode === 'all_employees' && (
                    <p className="mt-1 text-[11px] text-ink-secondary">
                      Automatically splits uploaded leads round-robin across all active Sales Executives.
                    </p>
                  )}
                </div>
                {['equal_distribution', 'single'].includes(distMode) && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="fb-label mb-0">
                        {distMode === 'single' ? 'Select Employee' : `Select Employees (${selectedEmpIds.length} selected)`}
                      </label>
                      {distMode === 'equal_distribution' && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedEmpIds(
                              selectedEmpIds.length === employees.filter((e) => e.status === 'active').length
                                ? []
                                : employees.filter((e) => e.status === 'active').map((e) => e._id)
                            )
                          }
                          className="text-[11px] font-semibold text-navy-700 hover:underline"
                        >
                          {selectedEmpIds.length === employees.filter((e) => e.status === 'active').length ? 'Clear' : 'Select All'}
                        </button>
                      )}
                    </div>
                    {distMode === 'single' ? (
                      <select
                        value={selectedEmpIds[0] || ''}
                        onChange={(e) => setSelectedEmpIds(e.target.value ? [e.target.value] : [])}
                        className="fb-input"
                      >
                        <option value="">-- Choose Employee --</option>
                        {employees
                          .filter((emp) => emp.status === 'active')
                          .map((emp) => (
                            <option key={emp._id} value={emp._id}>
                              {emp.fullName} ({emp.role})
                            </option>
                          ))}
                      </select>
                    ) : (
                      <div className="max-h-28 overflow-y-auto rounded-lg border border-hairline p-2 space-y-1 bg-white">
                        {employees
                          .filter((emp) => emp.status === 'active')
                          .map((emp) => {
                            const checked = selectedEmpIds.includes(emp._id);
                            return (
                              <label key={emp._id} className="flex items-center gap-2 text-xs text-ink-primary cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedEmpIds((prev) =>
                                      prev.includes(emp._id) ? prev.filter((id) => id !== emp._id) : [...prev, emp._id]
                                    )
                                  }
                                />
                                <span>{emp.fullName}</span>
                                <span className="text-[10px] text-ink-secondary">({emp.role})</span>
                              </label>
                            );
                          })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {importResult && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Successfully imported <strong>{importResult.importedCount}</strong> leads (Batch {importResult.history.batchCode}).
                </span>
              </div>
              {Array.isArray(importResult.distributionSummary) && importResult.distributionSummary.length > 0 && (
                <div className="pl-6 text-[11px] text-emerald-700">
                  Distribution: {importResult.distributionSummary.map((d) => `${d.fullName}: ${d.assignedCount}`).join(' · ')}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setExcelOpen(false)} className="fb-btn-secondary">Close</button>
            {previewData?.summary?.validCount > 0 && !importResult && (
              <button type="button" disabled={importing} onClick={handleExcelCommit} className="fb-btn-gold">
                {importing ? 'Importing...' : `Import ${previewData.summary.validCount} Valid Leads`}
              </button>
            )}
          </div>
        </div>
      </Modal>
    </FintechPageTransition>
  );
}
