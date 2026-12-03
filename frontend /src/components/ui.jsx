import { useEffect, useState } from 'react';
import { X, Search, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import toast from 'react-hot-toast';
import { initials } from '../utils/helpers';

// ---------- Modal ----------
export function Modal({ open, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  const w = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' }[size];
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={onClose}>
      <div className={`fade-up max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${w}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="icon-btn" aria-label="Close"><X size={20} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ---------- Confirm dialog ----------
export function useConfirm() {
  const [s, setS] = useState(null);
  const ask = (message, confirmLabel = 'Delete') => new Promise((res) => setS({ message, confirmLabel, res }));
  const done = (v) => { s.res(v); setS(null); };
  const dialog = (
    <Modal open={!!s} onClose={() => done(false)} title="Please confirm" size="sm">
      <p className="text-sm text-slate-600">{s?.message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn btn-outline" onClick={() => done(false)}>Cancel</button>
        <button className="btn btn-danger" onClick={() => done(true)}>{s?.confirmLabel}</button>
      </div>
    </Modal>
  );
  return [ask, dialog];
}

// ---------- Generic form modal ----------
// fields: [{ name, label, type, options, required, span, min, max, show }]
export function FormModal({ open, onClose, title, fields, initial = {}, onSubmit, submitLabel = 'Save', size = 'md' }) {
  const [v, setV] = useState({});
  useEffect(() => {
    if (!open) return;
    const base = {};
    fields.forEach((f) => { base[f.name] = f.type === 'select' ? '' : ''; });
    setV({ ...base, ...initial });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = (e) => {
    e.preventDefault();
    const err = onSubmit(v);
    if (typeof err === 'string') return toast.error(err);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size={size}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        {fields.filter((f) => !f.show || f.show(v)).map((f) => (
          <div key={f.name} className={f.span === 2 ? 'sm:col-span-2' : ''}>
            <label className="label">{f.label}{f.required && <span className="text-red-500"> *</span>}</label>
            {f.type === 'select' ? (
              <select className="input" required={f.required} value={v[f.name] ?? ''} onChange={(e) => setV({ ...v, [f.name]: e.target.value })}>
                <option value="">Select...</option>
                {f.options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea className="input" rows={3} required={f.required} value={v[f.name] ?? ''} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} placeholder={f.placeholder} />
            ) : (
              <input className="input" type={f.type || 'text'} required={f.required} min={f.min} max={f.max} step={f.step} placeholder={f.placeholder}
                value={v[f.name] ?? ''} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
            )}
          </div>
        ))}
        <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">{submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

// ---------- Badge ----------
const tones = {
  green: 'bg-green-100 text-green-700', amber: 'bg-orange-100 text-orange-600', blue: 'bg-blue-100 text-blue-600', slate: 'bg-slate-100 text-slate-600',
  red: 'bg-red-100 text-red-600', purple: 'bg-violet-100 text-violet-600', emerald: 'bg-emerald-100 text-emerald-700',
};
const statusTone = {
  Confirmed: 'green', Pending: 'amber', 'Checked In': 'blue', Scheduled: 'slate', Completed: 'emerald', Cancelled: 'red',
  Paid: 'green', Available: 'green', Occupied: 'red', Maintenance: 'amber', Active: 'green', 'On Leave': 'amber',
  Admitted: 'blue', Outpatient: 'slate', Discharged: 'purple', Ordered: 'amber', 'Sample Collected': 'blue',
  'In Stock': 'green', 'Low Stock': 'amber', 'Out of Stock': 'red', Expired: 'red', 'Expiring Soon': 'amber',
};
export function Badge({ status, tone }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${tones[tone || statusTone[status] || 'slate']}`}>{status}</span>;
}

// ---------- Small pieces ----------
const palette = ['bg-blue-100 text-blue-700', 'bg-emerald-100 text-emerald-700', 'bg-violet-100 text-violet-700', 'bg-orange-100 text-orange-700', 'bg-pink-100 text-pink-700', 'bg-cyan-100 text-cyan-700'];
export function Avatar({ name = '', size = 'h-9 w-9 text-xs' }) {
  const c = palette[(name.length + name.charCodeAt(0 || 0)) % palette.length];
  return <div className={`${size} ${c} flex shrink-0 items-center justify-center rounded-full font-bold`}>{initials(name) || '?'}</div>;
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>{subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search...', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
      <input className="input pl-10" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing found', text }) {
  return (
    <div className="flex flex-col items-center py-14 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-500"><Icon size={26} /></div>
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-slate-500">{text}</p>}
    </div>
  );
}

export function StatTile({ icon: Icon, label, value, tone = 'blue', hint }) {
  const t = { blue: 'bg-blue-50 text-blue-600', green: 'bg-emerald-50 text-emerald-600', orange: 'bg-orange-50 text-orange-600', purple: 'bg-violet-50 text-violet-600', red: 'bg-red-50 text-red-600' }[tone];
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${t}`}><Icon size={22} /></div>
      <div className="min-w-0"><p className="text-xs font-medium text-slate-500">{label}</p><p className="truncate text-xl font-extrabold">{value}</p>{hint && <p className="text-xs text-slate-400">{hint}</p>}</div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-5 inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-white p-1 shadow-card">
      {tabs.map(([k, l]) => (
        <button key={k} onClick={() => onChange(k)} className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${value === k ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-blue-50'}`}>{l}</button>
      ))}
    </div>
  );
}

// ---------- Pagination ----------
export function usePager(list, size = 8) {
  const [page, setPage] = useState(1);
  const pages = Math.max(Math.ceil(list.length / size), 1);
  useEffect(() => { if (page > pages) setPage(1); }, [list.length, pages, page]);
  return { page, setPage, pages, items: list.slice((page - 1) * size, page * size), total: list.length };
}
export function Pager({ pager }) {
  if (pager.pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
      <span>{pager.total} records</span>
      <div className="flex items-center gap-2">
        <button className="icon-btn disabled:opacity-40" disabled={pager.page <= 1} onClick={() => pager.setPage(pager.page - 1)}><ChevronLeft size={18} /></button>
        <span>Page {pager.page} / {pager.pages}</span>
        <button className="icon-btn disabled:opacity-40" disabled={pager.page >= pager.pages} onClick={() => pager.setPage(pager.page + 1)}><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}
