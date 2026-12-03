import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Trash2, Eye, Printer, CheckCircle2, Download, Wallet, IndianRupee, Clock, Receipt, Pencil } from 'lucide-react';
import { useData } from '../context/DataContext';
import { PageHeader, SearchBox, Badge, Modal, StatTile, EmptyState, Pager, usePager, useConfirm } from '../components/ui';
import { todayStr, fmtDate, money, calcInvoice, downloadCSV } from '../utils/helpers';

function InvoiceForm({ invoice, onClose }) {
  const { db, saveInvoice } = useData();
  const [f, setF] = useState(invoice?.id ? { ...invoice, items: invoice.items.map((i) => ({ ...i })) } : { patientId: '', date: todayStr(), discount: 0, tax: 5, status: 'Pending', method: '', items: [{ desc: 'Consultation fee', qty: 1, price: 500 }] });
  const t = calcInvoice(f.items, f.discount, f.tax);
  const setItem = (i, k, v) => setF({ ...f, items: f.items.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)) });

  const submit = (e) => {
    e.preventDefault();
    if (!f.patientId) return toast.error('Select a patient');
    const items = f.items.filter((i) => i.desc.trim()).map((i) => ({ ...i, qty: Number(i.qty), price: Number(i.price) }));
    if (!items.length) return toast.error('Add at least one item');
    if (f.status === 'Paid' && !f.method) return toast.error('Choose a payment method');
    saveInvoice({ ...f, items, discount: Number(f.discount), tax: Number(f.tax), paidOn: f.status === 'Paid' ? f.paidOn || todayStr() : null });
    toast.success(invoice?.id ? 'Invoice updated' : 'Invoice created');
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={invoice?.id ? `Edit ${invoice.code}` : 'New invoice'} size="lg">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2"><label className="label">Patient</label>
            <select className="input" required value={f.patientId} onChange={(e) => setF({ ...f, patientId: e.target.value })}><option value="">Select patient...</option>{db.patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}</select></div>
          <div><label className="label">Date</label><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between"><label className="label !mb-0">Items</label><button type="button" className="btn btn-soft btn-sm" onClick={() => setF({ ...f, items: [...f.items, { desc: '', qty: 1, price: 0 }] })}><Plus size={14} /> Add item</button></div>
          <div className="space-y-2">
            {f.items.map((it, i) => (
              <div key={i} className="grid grid-cols-12 gap-2">
                <input className="input col-span-6" placeholder="Description" value={it.desc} onChange={(e) => setItem(i, 'desc', e.target.value)} />
                <input type="number" min="1" className="input col-span-2" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} />
                <input type="number" min="0" className="input col-span-3" value={it.price} onChange={(e) => setItem(i, 'price', e.target.value)} />
                <button type="button" className="icon-btn col-span-1" disabled={f.items.length === 1} onClick={() => setF({ ...f, items: f.items.filter((_, idx) => idx !== i) })}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <div><label className="label">Discount %</label><input type="number" min="0" max="100" className="input" value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })} /></div>
          <div><label className="label">GST %</label><input type="number" min="0" max="28" className="input" value={f.tax} onChange={(e) => setF({ ...f, tax: e.target.value })} /></div>
          <div><label className="label">Status</label><select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option>Pending</option><option>Paid</option></select></div>
          {f.status === 'Paid' && <div><label className="label">Method</label><select className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}><option value="">Select</option><option>Cash</option><option>UPI</option><option>Card</option><option>Insurance</option></select></div>}
        </div>
        <div className="ml-auto max-w-xs space-y-1 rounded-2xl bg-slate-50 p-4 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><b>{money(t.subtotal)}</b></p>
          <p className="flex justify-between text-slate-500"><span>Discount</span><span>- {money(Math.round(t.disc))}</span></p>
          <p className="flex justify-between text-slate-500"><span>GST</span><span>+ {money(Math.round(t.taxAmt))}</span></p>
          <p className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold"><span>Total</span><span className="text-blue-600">{money(t.total)}</span></p>
        </div>
        <div className="flex justify-end gap-2"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary">Save invoice</button></div>
      </form>
    </Modal>
  );
}

function InvoiceView({ invoice, onClose }) {
  const { db } = useData();
  const p = db.patients.find((x) => x.id === invoice.patientId);
  const t = calcInvoice(invoice.items, invoice.discount, invoice.tax);
  const h = db.settings;
  return (
    <Modal open onClose={onClose} title={`Invoice ${invoice.code}`} size="lg">
      <div className="print-area">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
          <div><p className="text-2xl font-extrabold text-blue-600">{h.name}</p><p className="text-sm text-slate-500">{h.address}<br />{h.phone} • {h.email}</p></div>
          <div className="text-right text-sm"><p className="text-lg font-bold">{invoice.code}</p><p>Date: {fmtDate(invoice.date)}</p><Badge status={invoice.status} /></div>
        </div>
        <div className="my-4 text-sm"><p className="text-xs uppercase text-slate-500">Billed to</p><p className="font-bold">{p?.name || 'Unknown'}</p><p className="text-slate-500">{p?.code} • {p?.phone}</p></div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50"><tr><th className="th">Description</th><th className="th">Qty</th><th className="th">Price</th><th className="th text-right">Amount</th></tr></thead>
          <tbody className="divide-y">{invoice.items.map((i, k) => <tr key={k}><td className="td">{i.desc}</td><td className="td">{i.qty}</td><td className="td">{money(i.price)}</td><td className="td text-right">{money(i.qty * i.price)}</td></tr>)}</tbody>
        </table>
        <div className="ml-auto mt-4 max-w-xs space-y-1 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><span>{money(t.subtotal)}</span></p>
          <p className="flex justify-between"><span>Discount ({invoice.discount}%)</span><span>- {money(Math.round(t.disc))}</span></p>
          <p className="flex justify-between"><span>GST ({invoice.tax}%)</span><span>+ {money(Math.round(t.taxAmt))}</span></p>
          <p className="flex justify-between border-t pt-2 text-lg font-extrabold"><span>Total</span><span>{money(invoice.total)}</span></p>
          {invoice.status === 'Paid' && <p className="text-right text-xs text-emerald-600">Paid via {invoice.method} on {fmtDate(invoice.paidOn)}</p>}
        </div>
        <p className="mt-8 text-center text-xs text-slate-400">Thank you for choosing {h.name}. Get well soon!</p>
      </div>
      <div className="no-print mt-6 flex justify-end gap-2"><button className="btn btn-outline" onClick={onClose}>Close</button><button className="btn btn-primary" onClick={() => window.print()}><Printer size={16} /> Print</button></div>
    </Modal>
  );
}

export default function Billing() {
  const { db, update, remove } = useData();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [pay, setPay] = useState(null);
  const [method, setMethod] = useState('Cash');
  const [ask, dialog] = useConfirm();

  useEffect(() => { if (params.get('new')) { setForm({}); setParams({}, { replace: true }); } /* eslint-disable-next-line */ }, []);
  const P = (id) => db.patients.find((p) => p.id === id);

  const stats = useMemo(() => {
    const paid = db.invoices.filter((i) => i.status === 'Paid');
    const month = todayStr().slice(0, 7);
    return {
      revenue: paid.reduce((s, i) => s + i.total, 0), month: paid.filter((i) => i.paidOn?.startsWith(month)).reduce((s, i) => s + i.total, 0),
      pending: db.invoices.filter((i) => i.status === 'Pending').reduce((s, i) => s + i.total, 0), count: db.invoices.length,
    };
  }, [db.invoices]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.invoices.filter((i) => (!status || i.status === status) && (!s || `${i.code} ${P(i.patientId)?.name}`.toLowerCase().includes(s))).sort((a, b) => b.date.localeCompare(a.date));
    // eslint-disable-next-line
  }, [db, q, status]);
  const pager = usePager(list, 8);

  const markPaid = () => { update('invoices', pay.id, { status: 'Paid', method, paidOn: todayStr() }); toast.success('Payment recorded'); setPay(null); };
  const del = async (i) => { if (await ask(`Delete invoice ${i.code}?`)) { remove('invoices', i.id); toast.success('Invoice deleted'); } };

  return (
    <>
      <PageHeader title="Billing & Payments" subtitle="Create invoices, record payments and print bills.">
        <button className="btn btn-outline" onClick={() => downloadCSV('invoices.csv', list.map((i) => ({ code: i.code, patient: P(i.patientId)?.name, date: i.date, total: i.total, status: i.status, method: i.method })))}><Download size={16} /> Export</button>
        <button className="btn btn-primary" onClick={() => setForm({})}><Plus size={16} /> New Invoice</button>
      </PageHeader>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={IndianRupee} label="Total revenue" value={money(stats.revenue)} tone="green" />
        <StatTile icon={Wallet} label="Collected this month" value={money(stats.month)} />
        <StatTile icon={Clock} label="Pending payments" value={money(stats.pending)} tone="orange" />
        <StatTile icon={Receipt} label="Total invoices" value={stats.count} tone="purple" />
      </div>
      <div className="card mb-5 grid gap-3 p-4 md:grid-cols-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search invoice or patient..." className="md:col-span-2" />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>Paid</option><option>Pending</option></select>
      </div>
      <div className="card overflow-hidden">
        {list.length === 0 ? <EmptyState icon={Receipt} title="No invoices found" /> : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-slate-50"><tr><th className="th">Invoice</th><th className="th">Patient</th><th className="th">Date</th><th className="th">Amount</th><th className="th">Method</th><th className="th">Status</th><th className="th" /></tr></thead>
            <tbody className="divide-y divide-slate-50">
              {pager.items.map((i) => (
                <tr key={i.id} className="transition hover:bg-blue-50/40">
                  <td className="td font-semibold">{i.code}</td><td className="td">{P(i.patientId)?.name || 'Unknown'}</td><td className="td">{fmtDate(i.date)}</td>
                  <td className="td font-bold">{money(i.total)}</td><td className="td text-slate-500">{i.method || '-'}</td><td className="td"><Badge status={i.status} /></td>
                  <td className="td"><div className="flex justify-end gap-1">
                    {i.status === 'Pending' && <button className="btn btn-soft btn-sm" onClick={() => { setMethod('Cash'); setPay(i); }}><CheckCircle2 size={14} /> Pay</button>}
                    <button className="icon-btn" title="View / print" onClick={() => setView(i)}><Eye size={17} /></button>
                    {i.status === 'Pending' && <button className="icon-btn" title="Edit" onClick={() => setForm(i)}><Pencil size={16} /></button>}
                    <button className="icon-btn hover:!bg-red-50 hover:!text-red-600" title="Delete" onClick={() => del(i)}><Trash2 size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody></table></div>
        )}
        <Pager pager={pager} />
      </div>
      {form && <InvoiceForm invoice={form.id ? form : null} onClose={() => setForm(null)} />}
      {view && <InvoiceView invoice={view} onClose={() => setView(null)} />}
      <Modal open={!!pay} onClose={() => setPay(null)} title="Record payment" size="sm">
        <p className="mb-3 text-sm text-slate-600">{pay?.code} • Amount <b>{money(pay?.total)}</b></p>
        <label className="label">Payment method</label>
        <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}><option>Cash</option><option>UPI</option><option>Card</option><option>Insurance</option></select>
        <button className="btn btn-primary mt-5 w-full" onClick={markPaid}>Confirm payment</button>
      </Modal>
      {dialog}
    </>
  );
}
