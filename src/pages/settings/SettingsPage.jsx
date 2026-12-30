import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [settings, setSettings] = useState(null);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [leadStatuses, setLeadStatuses] = useState([]);
  const [newStatusName, setNewStatusName] = useState('');
  const [newStatusColor, setNewStatusColor] = useState('#3288C7');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    api.get('/settings').then((res) => {
      setSettings(res.data.data.settings);
      setRoles(res.data.data.roles || []);
      setPermissions(res.data.data.permissions || []);
    });
    api.get('/leads/statuses').then((res) => setLeadStatuses(res.data.data || [])).catch(() => {});
  }, []);

  const saveLeadStatuses = async (updatedList) => {
    setLeadStatuses(updatedList);
    if (!isSuperAdmin) return;
    await api.patch('/leads/statuses', { statuses: updatedList });
    setSavedMsg('Lead status dropdown options updated.');
  };

  const handleAddLeadStatus = async () => {
    if (!newStatusName.trim()) return;
    const next = [...leadStatuses, { name: newStatusName.trim(), color: newStatusColor, isActive: true }];
    setNewStatusName('');
    await saveLeadStatuses(next);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    await api.patch('/settings', settings);
    setSavedMsg('Settings updated successfully.');
  };

  const toggleRolePerm = async (role, permKey) => {
    if (!isSuperAdmin || role.name === 'SUPER_ADMIN') return;
    const has = role.permissions.includes(permKey);
    const updatedPerms = has ? role.permissions.filter((p) => p !== permKey) : [...role.permissions, permKey];
    const res = await api.patch(`/settings/roles/${role._id}`, { permissions: updatedPerms });
    setRoles((prev) => prev.map((r) => (r._id === role._id ? res.data.data : r)));
  };

  if (!settings) return <div className="p-8 text-center text-slate-500">Loading settings...</div>;
  const cp = settings.companyProfile || {};

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">CRM Configuration & Settings</h1>
        <p className="text-sm text-slate-500">Manage FundingBridge company details, GST, commissions, attendance, and RBAC permissions.</p>
      </div>

      {savedMsg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <div className="fb-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">Company Profile & GST</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="fb-label">Company Name</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.companyName || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, companyName: e.target.value } })}
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">GSTIN</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.gstin || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, gstin: e.target.value } })}
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">Phone</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.phone || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, phone: e.target.value } })}
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">Official Email</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.email || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, email: e.target.value } })}
                className="fb-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="fb-label">Registered Address</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.address || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, address: e.target.value } })}
                className="fb-input"
              />
            </div>
          </div>
        </div>

        <div className="fb-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">Company Bank & Invoice Payment Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="fb-label">Account Name</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.bankDetails?.accountName || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, bankDetails: { ...cp.bankDetails, accountName: e.target.value } } })}
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">Bank Name</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.bankDetails?.bankName || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, bankDetails: { ...cp.bankDetails, bankName: e.target.value } } })}
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">Account Number</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.bankDetails?.accountNumber || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, bankDetails: { ...cp.bankDetails, accountNumber: e.target.value } } })}
                className="fb-input font-mono"
              />
            </div>
            <div>
              <label className="fb-label">IFSC Code</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.bankDetails?.ifsc || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, bankDetails: { ...cp.bankDetails, ifsc: e.target.value } } })}
                className="fb-input font-mono"
              />
            </div>
            <div>
              <label className="fb-label">SWIFT Code</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.bankDetails?.swiftCode || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, bankDetails: { ...cp.bankDetails, swiftCode: e.target.value } } })}
                className="fb-input font-mono"
              />
            </div>
            <div>
              <label className="fb-label">Branch</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.bankDetails?.branch || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, bankDetails: { ...cp.bankDetails, branch: e.target.value } } })}
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">UPI ID (Optional)</label>
              <input
                disabled={!isSuperAdmin}
                value={cp.bankDetails?.upiId || ''}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...cp, bankDetails: { ...cp.bankDetails, upiId: e.target.value } } })}
                className="fb-input"
                placeholder="fundingbridge@idfcfirst"
              />
            </div>
            <div>
              <label className="fb-label">Max Payment Terms Allowed</label>
              <input
                type="number"
                min={1}
                max={12}
                disabled={!isSuperAdmin}
                value={settings.paymentSettings?.maxPaymentTermsAllowed ?? 6}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paymentSettings: { ...settings.paymentSettings, maxPaymentTermsAllowed: Number(e.target.value) },
                  })
                }
                className="fb-input"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="fb-label">Official Razorpay.me Handle (Fallback Link)</label>
              <input
                type="url"
                disabled={!isSuperAdmin}
                value={settings.paymentSettings?.razorpayPaymentLink || 'https://razorpay.me/@fundingbridgebusinesssolution'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paymentSettings: { ...settings.paymentSettings, razorpayPaymentLink: e.target.value },
                  })
                }
                className="fb-input font-mono text-xs"
                placeholder="https://razorpay.me/@fundingbridgebusinesssolution"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 rounded-xl border border-teal-200 bg-teal-50/40 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-navy-900 uppercase">Payment Gateway Mode & Razorpay Credentials</div>
                  <div className="text-[11px] text-slate-600">
                    Use <strong>Direct Official Razorpay Link (https://razorpay.me/@fundingbridgebusinesssolution)</strong> so clients always pay directly to FundingBridge Business Solutions Private Limited. Only enable <strong>Direct Razorpay API</strong> when using API Keys issued from FundingBridge Business Solutions Private Limited&apos;s Razorpay Dashboard.
                  </div>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${settings.paymentSettings?.razorpayApiConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-teal-100 text-teal-900'}`}>
                  {settings.paymentSettings?.razorpayApiConfigured
                    ? 'Direct Razorpay API Active'
                    : settings.paymentSettings?.paymentGatewayMode === 'crm_locked_portal'
                      ? 'FundingBridge Portal + UPI QR Active'
                      : 'Direct @fundingbridgebusinesssolution Active'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="fb-label">Gateway Mode</label>
                  <select
                    disabled={!isSuperAdmin}
                    value={settings.paymentSettings?.paymentGatewayMode || 'direct_razorpay_me'}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentSettings: { ...settings.paymentSettings, paymentGatewayMode: e.target.value },
                      })
                    }
                    className="fb-input text-xs bg-white"
                  >
                    <option value="direct_razorpay_me">Direct Razorpay.me (@fundingbridgebusinesssolution) — Default</option>
                    <option value="crm_locked_portal">FundingBridge Portal + Fixed UPI QR + Razorpay.me</option>
                    <option value="razorpay_api">Direct Razorpay API Links (FundingBridge Keys Only)</option>
                  </select>
                </div>
                <div>
                  <label className="fb-label">FundingBridge Razorpay Key ID</label>
                  <input
                    disabled={!isSuperAdmin}
                    value={settings.paymentSettings?.razorpayKeyId || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentSettings: { ...settings.paymentSettings, razorpayKeyId: e.target.value },
                      })
                    }
                    className="fb-input font-mono text-xs bg-white"
                    placeholder="rzp_live_... (FundingBridge account)"
                  />
                </div>
                <div>
                  <label className="fb-label">FundingBridge Razorpay Key Secret</label>
                  <input
                    type="password"
                    disabled={!isSuperAdmin}
                    value={settings.paymentSettings?.razorpayKeySecret || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentSettings: { ...settings.paymentSettings, razorpayKeySecret: e.target.value },
                      })
                    }
                    className="fb-input font-mono text-xs bg-white"
                    placeholder={settings.paymentSettings?.hasRazorpaySecret ? '•••••••• (Saved — enter new to replace)' : 'Enter Key Secret'}
                  />
                </div>
                <div>
                  <label className="fb-label">Webhook Secret (Optional)</label>
                  <input
                    type="password"
                    disabled={!isSuperAdmin}
                    value={settings.paymentSettings?.razorpayWebhookSecret || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        paymentSettings: { ...settings.paymentSettings, razorpayWebhookSecret: e.target.value },
                      })
                    }
                    className="fb-input font-mono text-xs bg-white"
                    placeholder={settings.paymentSettings?.hasRazorpayWebhookSecret ? '•••••••• (Saved)' : 'Webhook verification secret'}
                  />
                </div>
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="fb-label">Custom Client Payment Greeting Template (Optional)</label>
              <textarea
                rows={3}
                disabled={!isSuperAdmin}
                value={settings.paymentSettings?.paymentGreetingTemplate || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paymentSettings: { ...settings.paymentSettings, paymentGreetingTemplate: e.target.value },
                  })
                }
                className="fb-input text-xs"
                placeholder="Leave blank to use default FundingBridge greeting. Placeholders: {{clientName}}, {{amount}}, {{description}}, {{requestId}}, {{paymentLink}}, {{employeeName}}"
              />
            </div>
          </div>
          <div>
            <label className="fb-label">Proforma Invoice Terms & Conditions</label>
            <textarea
              rows={4}
              disabled={!isSuperAdmin}
              value={settings.invoiceTemplate?.termsAndConditions || ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  invoiceTemplate: { ...settings.invoiceTemplate, termsAndConditions: e.target.value },
                })
              }
              className="fb-input text-xs"
            />
          </div>
        </div>

        <div className="fb-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">Finance, Commission & Attendance Rules</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="fb-label">Default GST %</label>
              <input
                type="number"
                disabled={!isSuperAdmin}
                value={settings.paymentSettings?.defaultGstPercent ?? 18}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paymentSettings: { ...settings.paymentSettings, defaultGstPercent: Number(e.target.value) },
                  })
                }
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">Default Commission %</label>
              <input
                type="number"
                disabled={!isSuperAdmin}
                value={settings.commissionSettings?.defaultPercentage ?? 5}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    commissionSettings: { ...settings.commissionSettings, defaultPercentage: Number(e.target.value) },
                  })
                }
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">Late Cutoff (IST HH:MM)</label>
              <input
                disabled={!isSuperAdmin}
                value={settings.attendanceSettings?.lateCutoffIST || '10:15'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    attendanceSettings: { ...settings.attendanceSettings, lateCutoffIST: e.target.value },
                  })
                }
                className="fb-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-hairline">
            <div>
              <label className="fb-label">Lead Ageing: Fresh Max (Days)</label>
              <input
                type="number"
                min={0}
                disabled={!isSuperAdmin}
                value={settings.leadAgeingThresholds?.freshMaxDays ?? 1}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    leadAgeingThresholds: {
                      ...settings.leadAgeingThresholds,
                      freshMaxDays: Number(e.target.value),
                    },
                  })
                }
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">Follow-up Required Max (Days)</label>
              <input
                type="number"
                min={1}
                disabled={!isSuperAdmin}
                value={settings.leadAgeingThresholds?.followUpMaxDays ?? 3}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    leadAgeingThresholds: {
                      ...settings.leadAgeingThresholds,
                      followUpMaxDays: Number(e.target.value),
                    },
                  })
                }
                className="fb-input"
              />
            </div>
            <div>
              <label className="fb-label">Attention Required Max (Days)</label>
              <input
                type="number"
                min={2}
                disabled={!isSuperAdmin}
                value={settings.leadAgeingThresholds?.attentionMaxDays ?? 7}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    leadAgeingThresholds: {
                      ...settings.leadAgeingThresholds,
                      attentionMaxDays: Number(e.target.value),
                    },
                  })
                }
                className="fb-input"
              />
            </div>
          </div>
          {isSuperAdmin && (
            <div className="flex justify-end">
              <button type="submit" className="fb-btn-primary">
                <Save className="h-4 w-4" /> Save Configuration
              </button>
            </div>
          )}
        </div>
      </form>

      {/* Lead Status Dropdown Options Management */}
      <div className="fb-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">Lead Status Dropdown Options</h2>
            <p className="text-xs text-slate-500">Add, edit, or deactivate status choices shown to Sales Executives on Leads.</p>
          </div>
        </div>

        {isSuperAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newStatusName}
              onChange={(e) => setNewStatusName(e.target.value)}
              placeholder="New status name (e.g. Docs Pending)"
              className="fb-input flex-1 min-w-[200px]"
            />
            <input
              type="color"
              value={newStatusColor}
              onChange={(e) => setNewStatusColor(e.target.value)}
              className="h-9 w-12 rounded-lg border border-hairline cursor-pointer"
              title="Badge accent colour"
            />
            <button type="button" onClick={handleAddLeadStatus} className="fb-btn-gold text-xs">
              + Add Status
            </button>
          </div>
        )}

        <div className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden text-xs">
          {leadStatuses.map((st, idx) => (
            <div key={`${st.name}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: st.color || '#3288C7' }} />
                {isSuperAdmin ? (
                  <input
                    value={st.name}
                    onChange={(e) => {
                      const next = leadStatuses.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item));
                      setLeadStatuses(next);
                    }}
                    onBlur={() => saveLeadStatuses(leadStatuses)}
                    className="fb-input py-1 px-2 text-xs w-48"
                  />
                ) : (
                  <span className="font-semibold text-ink-primary">{st.name}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.isActive !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {st.isActive !== false ? 'Active' : 'Inactive'}
                </span>
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = leadStatuses.map((item, i) =>
                        i === idx ? { ...item, isActive: item.isActive === false } : item
                      );
                      saveLeadStatuses(next);
                    }}
                    className="fb-btn-secondary py-1 px-2.5 text-[11px]"
                  >
                    {st.isActive !== false ? 'Deactivate' : 'Activate'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Role Permissions Matrix */}
      <div className="fb-card p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">Role Permissions Matrix</h2>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-slate-600">Permission</th>
                {roles.map((r) => (
                  <th key={r._id} className="px-3 py-2 text-center font-semibold text-navy-900">{r.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {permissions.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-mono text-slate-700">{p.key}</td>
                  {roles.map((r) => {
                    const checked = r.permissions.includes(p.key);
                    return (
                      <td key={r._id} className="px-3 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!isSuperAdmin || r.name === 'SUPER_ADMIN'}
                          onChange={() => toggleRolePerm(r, p.key)}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
