import React from 'react';

const STATUS_MAP = {
  // Spreadsheet Reference Statuses
  Busy: { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },
  'Docs Recieve': { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },
  'Not Answered': { pill: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
  DND: { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  'Call Back': { pill: 'bg-sky-50 text-[#3288C7] border-sky-200/80', dot: 'bg-[#3288C7]' },
  'Not Intersted': { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  'Language Barrier': { pill: 'bg-indigo-50 text-indigo-700 border-indigo-200/80', dot: 'bg-indigo-500' },

  // Positive / Complete (#159B72)
  Converted: { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },
  Completed: { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },
  Approved: { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },
  'Funding Disbursed': { pill: 'bg-emerald-100/80 text-[#0F7A59] border-emerald-300', dot: 'bg-[#159B72]' },
  Paid: { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },
  verified: { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },
  Present: { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },
  active: { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },
  Active: { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },

  // Info / Pipeline (#3288C7)
  New: { pill: 'bg-sky-50 text-[#3288C7] border-sky-200/80', dot: 'bg-[#3288C7]' },
  'New Application': { pill: 'bg-sky-50 text-[#3288C7] border-sky-200/80', dot: 'bg-[#3288C7]' },
  'Application Submitted': { pill: 'bg-sky-50 text-[#3288C7] border-sky-200/80', dot: 'bg-[#3288C7]' },
  'Under Review': { pill: 'bg-sky-50 text-[#3288C7] border-sky-200/80', dot: 'bg-[#3288C7]' },
  'Proposal Sent': { pill: 'bg-indigo-50 text-indigo-700 border-indigo-200/80', dot: 'bg-indigo-600' },
  Negotiation: { pill: 'bg-navy-50 text-navy-800 border-navy-200', dot: 'bg-navy-700' },
  'Link Created': { pill: 'bg-sky-50 text-[#3288C7] border-sky-200/80', dot: 'bg-[#3288C7]' },
  Issued: { pill: 'bg-sky-50 text-[#3288C7] border-sky-200/80', dot: 'bg-[#3288C7]' },

  // Warm / Attention (#E6A23C)
  Interested: { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },
  'Partially Paid': { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },
  pending_verification: { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },
  'Pending Verification': { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },
  Pending: { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },
  'Half Day': { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },
  'Query Raised': { pill: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
  High: { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },

  // Negative / Blocked (#DC5656)
  Lost: { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  'Not Interested': { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  Rejected: { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  rejected: { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  Overdue: { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  'Due Today': { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },
  Scheduled: { pill: 'bg-sky-50 text-[#3288C7] border-sky-200/80', dot: 'bg-[#3288C7]' },
  Rescheduled: { pill: 'bg-indigo-50 text-indigo-700 border-indigo-200/80', dot: 'bg-indigo-500' },
  Cancelled: { pill: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
  Fresh: { pill: 'bg-emerald-50 text-[#159B72] border-emerald-200/80', dot: 'bg-[#159B72]' },
  'Follow-up Required': { pill: 'bg-sky-50 text-[#3288C7] border-sky-200/80', dot: 'bg-[#3288C7]' },
  'Attention Required': { pill: 'bg-amber-50 text-[#B97D1E] border-amber-200/80', dot: 'bg-[#E6A23C]' },
  'Overdue Attention': { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  Absent: { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  Urgent: { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  suspended: { pill: 'bg-rose-50 text-[#DC5656] border-rose-200/80', dot: 'bg-[#DC5656]' },
  inactive: { pill: 'bg-slate-100 text-ink-secondary border-hairline', dot: 'bg-slate-400' },
  Inactive: { pill: 'bg-slate-100 text-ink-secondary border-hairline', dot: 'bg-slate-400' },
};

export default function StatusBadge({ value }) {
  if (!value) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-400/40 px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400/60" />
        Pending Update
      </span>
    );
  }
  const entry = STATUS_MAP[value] || {
    pill: 'bg-slate-100 text-ink-primary border-hairline',
    dot: 'bg-slate-400',
  };
  const label = value === 'pending_verification' ? 'Pending Verification' : value;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${entry.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${entry.dot}`} />
      {label || '—'}
    </span>
  );
}
