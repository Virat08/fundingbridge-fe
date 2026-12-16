import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle2, UserPlus } from 'lucide-react';
import api from '../../services/api';
import Modal from '../common/Modal';

const EMPTY_CLIENT = {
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
  closedBy: '',
  notes: '',
};

export default function AddClientModal({ open, onClose, onClientSelected, showSaveAndCreate = true }) {
  const [form, setForm] = useState(EMPTY_CLIENT);
  const [employees, setEmployees] = useState([]);
  const [duplicateInfo, setDuplicateInfo] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      api.get('/employees/options').then((r) => setEmployees(r.data.data || [])).catch(() => {});
    }
  }, [open]);

  const checkDuplicates = async (overrides = {}) => {
    const mobile = overrides.mobile ?? form.mobile;
    const email = overrides.email ?? form.email;
    const pan = overrides.pan ?? form.pan;
    const gstin = overrides.gstin ?? form.gstin;
    if (!mobile && !email && !pan && !gstin) return;
    try {
      const res = await api.get('/clients/check-duplicates', {
        params: { mobile, email, pan, gstin },
      });
      setDuplicateInfo(res.data.data.duplicate || null);
    } catch {
      // ignore
    }
  };

  const handleSave = async (mode = 'save') => {
    setError('');
    if (!form.clientName.trim() || !form.contactPerson.trim() || !form.mobile.trim()) {
      setError('Client/Company Name, Contact Person Name, and Mobile Number are required.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.mobile.replace(/\D/g, '').slice(-10))) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/clients', form);
      const created = res.data.data;
      setForm(EMPTY_CLIENT);
      setDuplicateInfo(null);
      onClientSelected(created, mode);
    } catch (err) {
      if (err.response?.data?.details?.client) {
        setDuplicateInfo(err.response.data.details);
      }
      setError(err.response?.data?.message || 'Failed to save client');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add New Client" maxWidth="max-w-3xl">
      <div className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {duplicateInfo && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>Duplicate Client Detected:</strong>{' '}
              {duplicateInfo.ownedByCaller
                ? `${duplicateInfo.client.clientId} — ${duplicateInfo.client.clientName} (${duplicateInfo.client.mobile})`
                : duplicateInfo.message}
            </div>
            {duplicateInfo.ownedByCaller && (
              <button
                type="button"
                onClick={() => {
                  onClientSelected(duplicateInfo.client, 'existing');
                  setForm(EMPTY_CLIENT);
                  setDuplicateInfo(null);
                }}
                className="fb-btn-gold py-1 px-3 text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Select Existing Client
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="fb-label">Client / Company Name *</label>
            <input
              value={form.clientName}
              onChange={(e) => setForm({ ...form, clientName: e.target.value })}
              className="fb-input"
              placeholder="e.g. Apex Agro Pvt Ltd"
            />
          </div>
          <div>
            <label className="fb-label">Contact Person Name *</label>
            <input
              value={form.contactPerson}
              onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
              className="fb-input"
              placeholder="Full Name"
            />
          </div>
          <div>
            <label className="fb-label">Mobile Number *</label>
            <input
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              onBlur={() => checkDuplicates()}
              className="fb-input"
              placeholder="10-digit mobile"
            />
          </div>
          <div>
            <label className="fb-label">Alternate Mobile Number</label>
            <input
              value={form.alternateMobile}
              onChange={(e) => setForm({ ...form, alternateMobile: e.target.value })}
              className="fb-input"
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="fb-label">Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              onBlur={() => checkDuplicates()}
              className="fb-input"
              placeholder="client@company.in"
            />
          </div>
          <div>
            <label className="fb-label">Business Type</label>
            <select
              value={form.businessType}
              onChange={(e) => setForm({ ...form, businessType: e.target.value })}
              className="fb-input"
            >
              <option value="">Select Business Type</option>
              <option value="Private Limited">Private Limited</option>
              <option value="LLP">LLP</option>
              <option value="Partnership">Partnership</option>
              <option value="Proprietorship">Proprietorship</option>
              <option value="OPC">One Person Company (OPC)</option>
              <option value="NGO / Trust">NGO / Trust / Society</option>
            </select>
          </div>
          <div>
            <label className="fb-label">Aadhaar Card Number</label>
            <input
              value={form.aadhaarNumber}
              onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value.replace(/[^\d\s-]/g, '').slice(0, 14) })}
              className="fb-input font-mono"
              placeholder="12-digit Aadhaar No."
            />
          </div>
          <div>
            <label className="fb-label">PAN Number</label>
            <input
              value={form.pan}
              onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })}
              onBlur={() => checkDuplicates()}
              className="fb-input font-mono uppercase"
              placeholder="ABCDE1234F"
            />
          </div>
          <div>
            <label className="fb-label">GSTIN</label>
            <input
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
              onBlur={() => checkDuplicates()}
              className="fb-input font-mono uppercase"
              placeholder="09AAACF0000A1Z5"
            />
          </div>
          <div>
            <label className="fb-label">Deal Closed By (Employee)</label>
            <select
              value={form.closedBy}
              onChange={(e) => setForm({ ...form, closedBy: e.target.value })}
              className="fb-input"
            >
              <option value="">Same as Client Owner (Self)</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.fullName} ({emp.employeeId})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="fb-label">PIN Code</label>
            <input
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="fb-input"
              placeholder="201001"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="fb-label">Billing Address</label>
            <input
              value={form.addressLine1}
              onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              className="fb-input"
              placeholder="Street, Locality, Landmark"
            />
          </div>
          <div>
            <label className="fb-label">City</label>
            <input
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="fb-input"
              placeholder="Ghaziabad"
            />
          </div>
          <div>
            <label className="fb-label">State</label>
            <input
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="fb-input"
              placeholder="Uttar Pradesh"
            />
          </div>
          <div>
            <label className="fb-label">Notes</label>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="fb-input"
              placeholder="Optional client notes"
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-200">
          <button type="button" onClick={onClose} className="fb-btn-secondary">
            Cancel
          </button>
          <button type="button" disabled={saving} onClick={() => handleSave('save')} className="fb-btn-secondary">
            <UserPlus className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Client'}
          </button>
          {showSaveAndCreate && (
            <button type="button" disabled={saving} onClick={() => handleSave('save_and_use')} className="fb-btn-primary">
              {saving ? 'Saving...' : 'Save & Create Application'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
