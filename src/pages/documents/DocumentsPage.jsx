import React, { useEffect, useState, useCallback } from 'react';
import { Eye, Upload, Download, MessageSquarePlus } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import EnterpriseTableView from '../../components/common/EnterpriseTableView';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { formatINR, formatISTDate } from '../../utils/formatters';

const EXEC_DOC_CATEGORIES = [
  'Agreement',
  'Pitch Deck',
  'Detailed Project Report',
  'Application Documents',
  'Other Supporting Documents',
];

function CounterPill({ count, onClick }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`inline-flex h-7 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-bold transition ${
        count > 0
          ? 'border-navy-200 bg-navy-50 text-navy-800 hover:bg-navy-100'
          : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-navy-300'
      }`}
    >
      {count}
    </button>
  );
}

export default function DocumentsPage() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [groupBy, setGroupBy] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedClient, setSelectedClient] = useState(null);
  const [uploadCategory, setUploadCategory] = useState('Agreement');
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [remarks, setRemarks] = useState('');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewTitle, setPreviewTitle] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/documents/summary', {
        params: { search, verifiedOnly: verifiedOnly ? 'true' : 'false' },
      });
      const data = res.data.data || [];
      setRows(data);
      if (selectedClient) {
        const refreshed = data.find((r) => String(r._id) === String(selectedClient._id));
        if (refreshed) setSelectedClient(refreshed);
      }
    } finally {
      setLoading(false);
    }
  }, [search, verifiedOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !selectedClient) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', title || file.name);
    fd.append('category', uploadCategory);
    fd.append('clientId', selectedClient._id);
    if (remarks) fd.append('notes', remarks);
    await api.post('/documents', fd);
    setFile(null);
    setTitle('');
    setRemarks('');
    load();
  };

  const handlePreview = async (doc) => {
    const res = await api.get(`/documents/${doc._id}/download?mode=preview`, { responseType: 'blob' });
    setPreviewTitle(doc.title);
    setPreviewUrl(window.URL.createObjectURL(res.data));
  };

  const handleUpdateDocMeta = async (docId, status, docRemarks) => {
    await api.patch(`/documents/${docId}`, { status, remarks: docRemarks });
    load();
  };

  const columns = [
    { key: 'paymentStatus', label: 'Payment Status', render: (r) => <StatusBadge value={r.paymentStatus === 'Full Paid' ? 'Paid' : r.paymentStatus} /> },
    {
      key: 'company',
      label: 'Company / Contact',
      render: (r) => (
        <div>
          <div className="font-bold text-navy-900 uppercase text-xs">{r.company}</div>
          <div className="text-xs text-slate-500">{r.contactPerson}</div>
        </div>
      ),
    },
    { key: 'phone', label: 'Phone', render: (r) => <span className="text-xs font-medium">{r.phone}</span> },
    {
      key: 'services',
      label: 'Services',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {(r.services || []).slice(0, 2).map((s, i) => (
            <span key={i} className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: s.color || '#0F2547' }}>
              {s.name}
            </span>
          ))}
        </div>
      ),
    },
    { key: 'amount', label: 'Amount', render: (r) => <span className="font-bold text-emerald-700">{formatINR(r.amount)}</span> },
    { key: 'agreement', label: 'Agreement', render: (r) => <CounterPill count={r.counts.agreement} onClick={() => { setUploadCategory('Agreement'); setSelectedClient(r); }} /> },
    { key: 'pitchDeck', label: 'Pitch Deck', render: (r) => <CounterPill count={r.counts.pitchDeck} onClick={() => { setUploadCategory('Pitch Deck'); setSelectedClient(r); }} /> },
    { key: 'dpr', label: 'DPR', render: (r) => <CounterPill count={r.counts.dpr} onClick={() => { setUploadCategory('Detailed Project Report'); setSelectedClient(r); }} /> },
    { key: 'applications', label: 'Applications', render: (r) => <CounterPill count={r.counts.applications} onClick={() => { setUploadCategory('Application Documents'); setSelectedClient(r); }} /> },
    { key: 'others', label: 'Other Docs', render: (r) => <CounterPill count={r.counts.others} onClick={() => { setUploadCategory('Other Supporting Documents'); setSelectedClient(r); }} /> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => setSelectedClient(r)} className="rounded p-1.5 text-navy-700 hover:bg-navy-50" title="View & Upload Documents">
            <Eye className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setSelectedClient(r)} className="rounded p-1.5 text-gold-700 hover:bg-gold-50" title="Add Remarks / Upload">
            <MessageSquarePlus className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        Documents <span className="mx-1">&gt;</span> <span className="font-semibold text-navy-800">List</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-navy-900">Documents</h1>
            <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {rows.length} records
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Authorized client document checklist & encrypted vault</p>
        </div>

        <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 cursor-pointer">
          <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} />
          Payment verified only
        </label>
      </div>

      <EnterpriseTableView
        columns={columns}
        rows={rows}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search company, contact, phone..."
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        groupByOptions={[{ key: 'paymentStatus', label: 'Payment Status' }]}
        onRowClick={(r) => setSelectedClient(r)}
        renderGridCard={(r) => (
          <div onClick={() => setSelectedClient(r)} className="fb-card p-4 space-y-2.5 cursor-pointer hover:border-gold-500">
            <div className="flex items-center justify-between">
              <span className="font-bold text-navy-900">{r.company}</span>
              <StatusBadge value={r.paymentStatus === 'Full Paid' ? 'Paid' : r.paymentStatus} />
            </div>
            <div className="text-xs text-slate-500">{r.contactPerson} · {r.phone}</div>
            <div className="grid grid-cols-5 gap-1 pt-2 border-t border-slate-100 text-center text-[10px]">
              <div><div className="font-bold text-navy-800">{r.counts.agreement}</div>Agree</div>
              <div><div className="font-bold text-navy-800">{r.counts.pitchDeck}</div>Pitch</div>
              <div><div className="font-bold text-navy-800">{r.counts.dpr}</div>DPR</div>
              <div><div className="font-bold text-navy-800">{r.counts.applications}</div>Apps</div>
              <div><div className="font-bold text-navy-800">{r.counts.others}</div>Other</div>
            </div>
          </div>
        )}
      />

      {/* Client Document Drawer / Modal */}
      <Modal
        open={Boolean(selectedClient)}
        onClose={() => setSelectedClient(null)}
        title={`Documents — ${selectedClient?.company}`}
        maxWidth="max-w-3xl"
      >
        {selectedClient && (
          <div className="space-y-5">
            <form onSubmit={handleUpload} className="rounded-xl border border-navy-100 bg-navy-50/50 p-4 space-y-3">
              <div className="text-xs font-bold uppercase text-navy-800">Upload New Document to Encrypted Vault</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="fb-label">Category *</label>
                  <select value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)} className="fb-input">
                    {EXEC_DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="fb-label">Document Title</label>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} className="fb-input" placeholder="e.g. Signed Mandate Agreement" />
                </div>
                <div>
                  <label className="fb-label">File *</label>
                  <input type="file" required onChange={(e) => setFile(e.target.files?.[0])} className="fb-input" />
                </div>
                <div>
                  <label className="fb-label">Remarks</label>
                  <input value={remarks} onChange={(e) => setRemarks(e.target.value)} className="fb-input" placeholder="Optional note..." />
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" className="fb-btn-primary text-xs"><Upload className="h-3.5 w-3.5" /> Encrypt & Upload</button>
              </div>
            </form>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {(selectedClient.documents || []).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">No documents uploaded for this client yet.</div>
              ) : (
                selectedClient.documents.map((doc) => (
                  <div key={doc._id} className="rounded-lg border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-navy-900">{doc.title}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{doc.category}</span>
                        <StatusBadge value={doc.status || 'Uploaded'} />
                      </div>
                      <div className="text-slate-400 mt-0.5">
                        {doc.documentCode} · v{doc.currentVersion} · {formatISTDate(doc.createdAt, true)}
                      </div>
                      {doc.remarks && <div className="text-navy-700 mt-1">Remark: {doc.remarks}</div>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={doc.status || 'Uploaded'}
                        onChange={(e) => handleUpdateDocMeta(doc._id, e.target.value, doc.remarks)}
                        className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                      >
                        <option value="Uploaded">Uploaded</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Verified">Verified</option>
                        <option value="Needs Revision">Needs Revision</option>
                      </select>
                      <button type="button" onClick={() => handlePreview(doc)} className="fb-btn-secondary px-2 py-1 text-xs">
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => downloadBlob(`/documents/${doc._id}/download`, doc.title)} className="fb-btn-secondary px-2 py-1 text-xs">
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(previewUrl)}
        onClose={() => {
          if (previewUrl) window.URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }}
        title={`Preview: ${previewTitle}`}
        maxWidth="max-w-4xl"
      >
        {previewUrl && <iframe src={previewUrl} title="Preview" className="w-full h-[65vh] rounded border border-slate-200" />}
      </Modal>
    </div>
  );
}
