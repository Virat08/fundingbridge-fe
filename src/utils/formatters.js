export function formatINR(amount, compact = false) {
  const num = Number(amount || 0);
  if (compact && Math.abs(num) >= 10000000) {
    return `₹${(num / 10000000).toFixed(2)} Cr`;
  }
  if (compact && Math.abs(num) >= 100000) {
    return `₹${(num / 100000).toFixed(2)} L`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatISTDate(dateStr, withTime = false) {
  if (!dateStr) return '—';
  const opts = {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: true } : {}),
  };
  return new Intl.DateTimeFormat('en-IN', opts).format(new Date(dateStr));
}

export const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  SALES_MANAGER: 'Sales Manager',
  SALES_EXECUTIVE: 'Sales Executive',
};

export const SPREADSHEET_LEAD_STATUSES = [
  'Busy',
  'Docs Recieve',
  'Not Answered',
  'DND',
  'Call Back',
  'Not Intersted',
  'Language Barrier',
];

export const LEAD_ACTIVITY_TYPES = [
  'Initial Contact',
  'Follow-up Call',
  'WhatsApp Communication',
  'Email Communication',
  'Meeting',
  'Document Request',
  'Document Received',
  'Callback Scheduled',
  'Status Updated',
  'No-Contact Attempt',
  'Other',
];

export const LEAD_STATUSES = [
  ...SPREADSHEET_LEAD_STATUSES,
  'Interested',
  'Converted',
  'New',
  'Contacted',
  'Follow-up Required',
  'Meeting Scheduled',
  'Documents Pending',
  'Proposal Sent',
  'Negotiation',
  'Not Interested',
  'Lost',
];

export const APPLICATION_STATUSES = [
  'New Application',
  'Initial Consultation',
  'Eligibility Checking',
  'Documentation Pending',
  'Documents Received',
  'Application Preparation',
  'Application Submitted',
  'Under Review',
  'Query Raised',
  'Query Resolved',
  'Approved',
  'Rejected',
  'Funding Disbursed',
  'Completed',
  'On Hold',
];

export const DOCUMENT_CATEGORIES = [
  'PAN',
  'Aadhaar',
  'GST Certificate',
  'Udyam Certificate',
  'Incorporation Certificate',
  'Bank Statements',
  'Financial Statements',
  'Project Reports',
  'Other Supporting Documents',
];
