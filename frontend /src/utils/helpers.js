const pad = (n) => String(n).padStart(2, '0');

export const localDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => localDate(new Date());
export const addDays = (n, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return localDate(d);
};
export const parseDate = (s) => new Date(`${s}T00:00:00`);
export const diffDays = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000);
export const weekStartDate = () => {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
  return d;
};

export const fmtDate = (s) =>
  s ? parseDate(String(s).slice(0, 10)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
export const fmtTime = (t) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${pad(h % 12 || 12)}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
};
export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const initials = (name = '') => name.replace(/^Dr\.?\s*/i, '').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();

export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// PT-1001, DR-101 ...
export const nextCode = (prefix, list, start = 1001) => {
  const nums = list.map((i) => i.code).filter((c) => c?.startsWith(prefix + '-')).map((c) => parseInt(c.split('-')[1], 10)).filter(Number.isFinite);
  return `${prefix}-${nums.length ? Math.max(...nums) + 1 : start}`;
};

export const calcInvoice = (items = [], discount = 0, tax = 0) => {
  const subtotal = items.reduce((s, i) => s + Number(i.qty || 0) * Number(i.price || 0), 0);
  const disc = (subtotal * Number(discount || 0)) / 100;
  const taxAmt = ((subtotal - disc) * Number(tax || 0)) / 100;
  return { subtotal, disc, taxAmt, total: Math.round(subtotal - disc + taxAmt) };
};

export const downloadCSV = (name, rows) => {
  if (!rows.length) return false;
  const keys = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
  return true;
};

export const SPECIALIZATIONS = ['Cardiology', 'Neurology', 'General Medicine', 'Dermatology', 'Orthopedics', 'Gynecology', 'Pediatrics', 'ENT', 'Psychiatry', 'Dentistry', 'Oncology', 'Urology'];
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const ROLES = ['Admin', 'Doctor', 'Nurse', 'Receptionist', 'Pharmacist', 'Accountant'];
