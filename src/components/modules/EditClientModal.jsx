import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../common/Modal';
import { formatINR } from '../../utils/formatters';

const BUSINESS_TYPES = [
  'Private Limited',
  'LLP',
  'Proprietorship',
  'Partnership',
  'One Person Company (OPC)',
  'Trust / NGO',
  'Public Limited',
  'Individual / Entrepreneur',
  'Other',
];

export default function EditClientModal({ open, client, onClose, onUpdated }) {
  const { user } = useAuth();
  const canReassign = user?.role !== 'SALES_EXECUTIVE';

  const [employees, setEmployees] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    clientName: '',
    contactPerson: '',
    mobile: '',
    alternateMobile: '',
    email: '',
    businessType: '',
    aadhaarNumber: '',
    pan: '',
    gstin: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
    totalAgreedFees: '',
    assignedTo: '',
    closedBy: '',
    status: 'active',
    notes: '',
  });

  useEffect(() => {
    if (!open) return;
    api.get('/employees/options').then((r) => setEmployees(r.data.data || [])).catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!client) return;
    setError('');
    setForm({
      clientName: client.clientName || '',
      contactPerson: client.contactPerson || '',
      mobile: client.mobile || '',
      alternateMobile: client.alternateMobile || '',
      email: client.email || '',
      businessType: client.businessDetails?.businessType || '',
      aadhaarNumber: client.aadhaarNumber || client.businessDetails?.aadhaar || '',
      pan: client.businessDetails?.pan || '',
      gstin: client.gstin || '',
      addressLine1: client.address?.line1 || '',
      city: client.address?.city || '',
      state: client.address?.state || '',
      pincode: client.address?.pincode || '',
      totalAgreedFees: client.totalAgreedFees !== undefined && client.totalAgreedFees !== null ? String(client.totalAgreedFees) : '0',
      assignedTo: client.assignedTo?._id || client.assignedTo || '',
      closedBy: client.closedBy?._id || client.closedBy || '',
      status: client.status || 'active',
      notes: client.notes || '',
    });
  }, [client, open]);

  const paidAmt = Number(client?.totalAmountPaid || 0);
  const agreedNum = Number(form.totalAgreedFees || 0);
  const newOutstanding = Math.max(0, Math.round((agreedNum - paidAmt) * 100) / 100);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!client?._id) return;
    setError('');
    if (!form.clientName.trim() || !form.contactPerson.trim() || !form.mobile.trim()) {
      setError('Client Name, Contact Person, and Mobile Number are required.');
      return;
    }
    const digits = form.mobile.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        clientName: form.clientName.trim(),
        contactPerson: form.contactPerson.trim(),
        mobile: digits,
        alternateMobile: form.alternateMobile.trim(),
        email: form.email.trim(),
        businessType: form.businessType.trim(),
        aadhaarNumber: form.aadhaarNumber.trim(),
        pan: form.pan.trim().toUpperCase(),
        gstin: form.gstin.trim().toUpperCase(),
        addressLine1: form.addressLine1.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        totalAgreedFees: Math.max(0, Number(form.totalAgreedFees || 0)),
        closedBy: form.closedBy || null,
        notes: form.notes,
        ...(canReassign && form.assignedTo ? { assignedTo: form.assignedTo } : {}),
        ...(canReassign ? { status: form.status } : {}),
      };
      const res = await api.patch(`/clients/${client._id}`, payload);
      if (onUpdated) onUpdated(res.data.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update client details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Edit Client Details — ${client?.clientName || ''}`} maxWidth="max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="fb-label">Client / Business Name *</label>
            <input required value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} className="fb-input" />
          </div>
          <div>
            <label className="fb-label">Contact Person *</label>
            <input required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="fb-input" />
          </div>
          <div>
            <label className="fb-label">Business Type</label>
            <input
              list="fb-business-types"
              value={form.businessType}
              onChange={(e) => setForm({ ...form, businessType: e.target.value })}
              className="fb-input"
              placeholder="Private Limited, LLP..."
            />
            <datalist id="fb-business-types">
              {BUSINESS_TYPES.map((bt) => <option key={bt} value={bt} />)}
            </datalist>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="fb-label">Mobile Number *</label>
            <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="fb-input" placeholder="10-digit mobile" />
          </div>
          <div>
            <label className="fb-label">Alternate Mobile</label>
            <input value={form.alternateMobile} onChange={(e) => setForm({ ...form, alternateMobile: e.target.value })} className="fb-input" />
          </div>
          <div>
            <label className="fb-label">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="fb-input" placeholder="client@company.in" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          <div>
            <label className="fb-label">Aadhaar Card No.</label>
            <input
              value={form.aadhaarNumber}
              onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value.replace(/[^\d\s-]/g, '').slice(0, 14) })}
              className="fb-input font-mono bg-white"
              placeholder="12-digit Aadhaar"
            />
          </div>
          <div>
            <label className="fb-label">PAN Card No.</label>
            <input
              value={form.pan}
              onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })}
              className="fb-input font-mono uppercase bg-white"
              placeholder="ABCDE1234F"
            />
          </div>
          <div>
            <label className="fb-label">GSTIN</label>
            <input
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
              className="fb-input font-mono uppercase bg-white"
              placeholder="Optional GSTIN"
            />
          </div>
        </div>

        {/* Financial Correction Block */}
        <div className="rounded-xl border border-gold-300 bg-gold-50/30 p-3.5 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wide text-navy-900">Financial Correction (Agreed Consultancy Fees)</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="fb-label">Total Agreed Fees (INR) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.totalAgreedFees}
                onChange={(e) => setForm({ ...form, totalAgreedFees: e.target.value })}
                className="fb-input font-bold text-navy-900 bg-white"
              />
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
              <div className="text-[10px] font-semibold uppercase text-slate-400">Verified Amount Paid</div>
              <div className="font-bold text-emerald-700 text-sm">{formatINR(paidAmt)}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
              <div className="text-[10px] font-semibold uppercase text-slate-400">Calculated Outstanding</div>
              <div className="font-bold text-rose-700 text-sm">{formatINR(newOutstanding)}</div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Updating Total Agreed Fees automatically synchronizes the active invoice total, linked application fee, and outstanding balance.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="sm:col-span-2">
            <label className="fb-label">Address</label>
            <input value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} className="fb-input" placeholder="Street / Building" />
          </div>
          <div>
            <label className="fb-label">City</label>
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="fb-input" />
          </div>
          <div>
            <label className="fb-label">State / PIN</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="fb-input text-xs" placeholder="State" />
              <input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="fb-input text-xs" placeholder="PIN" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {canReassign && (
            <div>
              <label className="fb-label">Client Owner (Assigned To)</label>
              <select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} className="fb-input">
                <option value="">Select Employee</option>
                {employees.map((emp) => <option key={emp._id} value={emp._id}>{emp.fullName} ({emp.employeeId})</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="fb-label">Deal Closed By (Employee)</label>
            <select value={form.closedBy} onChange={(e) => setForm({ ...form, closedBy: e.target.value })} className="fb-input">
              <option value="">Same as Client Owner</option>
              {employees.map((emp) => <option key={emp._id} value={emp._id}>{emp.fullName} ({emp.employeeId})</option>)}
            </select>
          </div>
          {canReassign && (
            <div>
              <label className="fb-label">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="fb-input">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose} className="fb-btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="fb-btn-primary">
            {saving ? 'Saving...' : 'Save Client Details'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
