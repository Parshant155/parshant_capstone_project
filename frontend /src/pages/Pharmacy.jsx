import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, PackagePlus, Pill, AlertTriangle, IndianRupee, Boxes, ShoppingCart, Download, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchBox, Badge, FormModal, Modal, StatTile, EmptyState, Pager, usePager, useConfirm, Tabs } from '../components/ui';
import { todayStr, diffDays, fmtDate, money, downloadCSV } from '../utils/helpers';

const CATEGORIES = ['Painkiller', 'Antibiotic', 'Antacid', 'Diabetes', 'Cardiac', 'Allergy', 'Vitamin', 'Respiratory', 'Hydration', 'Other'];
const FIELDS = [
  { name: 'name', label: 'Medicine name', required: true, span: 2 },
  { name: 'category', label: 'Category', type: 'select', options: CATEGORIES, required: true },
  { name: 'supplier', label: 'Supplier' },
  { name: 'stock', label: 'Stock (units)', type: 'number', min: 0, required: true },
  { name: 'reorderLevel', label: 'Reorder level', type: 'number', min: 0, required: true },
  { name: 'price', label: 'Price per unit (₹)', type: 'number', min: 0, step: '0.5', required: true },
  { name: 'expiry', label: 'Expiry date', type: 'date', required: true },
];

const stockStatus = (m) => (m.stock === 0 ? 'Out of Stock' : m.stock <= m.reorderLevel ? 'Low Stock' : 'In Stock');
const expiryStatus = (m) => { const d = diffDays(todayStr(), m.expiry); return d < 0 ? 'Expired' : d <= 30 ? 'Expiring Soon' : null; };

function DispenseModal({ onClose }) {
  const { db, dispense } = useData();
  const [pid, setPid] = useState('');
  const [rows, setRows] = useState([{ medicineId: '', qty: 1 }]);
  const [bill, setBill] = useState(true);
  const total = rows.reduce((s, r) => s + (db.medicines.find((m) => m.id === r.medicineId)?.price || 0) * Number(r.qty || 0), 0);
  const setRow = (i, k, v) => setRows(rows.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));

  const submit = (e) => {
    e.preventDefault();
    if (!pid) return toast.error('Select a patient');
    const err = dispense(pid, rows.map((r) => ({ ...r, qty: Number(r.qty) })), bill);
    if (err) return toast.error(err);
    toast.success('Medicines dispensed'); onClose();
  };
  return (
    <Modal open onClose={onClose} title="Dispense medicines" size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label">Patient</label><select className="input" required value={pid} onChange={(e) => setPid(e.target.value)}><option value="">Select patient...</option>{db.patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}</select></div>
        <div>
          <div className="mb-2 flex items-center justify-between"><label className="label !mb-0">Medicines</label><button type="button" className="btn btn-soft btn-sm" onClick={() => setRows([...rows, { medicineId: '', qty: 1 }])}><Plus size={14} /> Add</button></div>
          <div className="space-y-2">{rows.map((r, i) => (
            <div key={i} className="grid grid-cols-12 gap-2">
              <select className="input col-span-8" required value={r.medicineId} onChange={(e) => setRow(i, 'medicineId', e.target.value)}>
                <option value="">Select medicine...</option>{db.medicines.filter((m) => m.stock > 0 && expiryStatus(m) !== 'Expired').map((m) => <option key={m.id} value={m.id}>{m.name} – {money(m.price)} ({m.stock} left)</option>)}
              </select>
              <input type="number" min="1" className="input col-span-3" value={r.qty} onChange={(e) => setRow(i, 'qty', e.target.value)} />
              <button type="button" className="icon-btn col-span-1" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, idx) => idx !== i))}><X size={16} /></button>
            </div>))}</div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={bill} onChange={(e) => setBill(e.target.checked)} /> Add to patient's bill (creates a pending invoice)</label>
        <div className="flex items-center justify-between border-t pt-4"><p className="text-lg font-extrabold">Total: <span className="text-blue-600">{money(total)}</span></p><div className="flex gap-2"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary">Dispense</button></div></div>
      </form>
    </Modal>
  );
}

export default function Pharmacy() {
  const { db, add, update, remove } = useData();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [tab, setTab] = useState('stock');
  const [q, setQ] = useState(params.get('q') || '');
  const [cat, setCat] = useState('');
  const [form, setForm] = useState(null);
  const [restock, setRestock] = useState(null);
  const [qty, setQty] = useState(50);
  const [disp, setDisp] = useState(false);
  const [ask, dialog] = useConfirm();
  const manage = ['Admin', 'Pharmacist'].includes(user.role);

  const stats = useMemo(() => ({
    total: db.medicines.length, low: db.medicines.filter((m) => m.stock <= m.reorderLevel).length,
    exp: db.medicines.filter((m) => expiryStatus(m)).length, value: db.medicines.reduce((s, m) => s + m.stock * m.price, 0),
  }), [db.medicines]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.medicines.filter((m) => (!s || `${m.name} ${m.code} ${m.supplier}`.toLowerCase().includes(s)) && (!cat || m.category === cat));
  }, [db.medicines, q, cat]);
  const pager = usePager(list, 8);
  const salesPager = usePager(db.sales, 8);

  const save = (v) => {
    const data = { ...v, stock: Number(v.stock), reorderLevel: Number(v.reorderLevel), price: Number(v.price) };
    if (form.id) { update('medicines', form.id, data); toast.success('Medicine updated'); } else { add('medicines', data); toast.success('Medicine added'); }
  };
  const doRestock = () => { update('medicines', restock.id, { stock: restock.stock + Number(qty) }); toast.success(`Added ${qty} units`); setRestock(null); };
  const del = async (m) => { if (await ask(`Delete ${m.name} from inventory?`)) { remove('medicines', m.id); toast.success('Medicine deleted'); } };

  return (
    <>
      <PageHeader title="Pharmacy" subtitle="Inventory, stock alerts and dispensing.">
        <button className="btn btn-outline" onClick={() => downloadCSV('inventory.csv', db.medicines.map(({ id, ...r }) => r))}><Download size={16} /> Export</button>
        {manage && <button className="btn btn-outline" onClick={() => setForm({})}><Plus size={16} /> Add Medicine</button>}
        {manage && <button className="btn btn-primary" onClick={() => setDisp(true)}><ShoppingCart size={16} /> Dispense</button>}
      </PageHeader>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Pill} label="Total medicines" value={stats.total} />
        <StatTile icon={AlertTriangle} label="Low stock" value={stats.low} tone="orange" />
        <StatTile icon={Boxes} label="Expired / expiring" value={stats.exp} tone="red" />
        <StatTile icon={IndianRupee} label="Inventory value" value={money(stats.value)} tone="green" />
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[['stock', 'Inventory'], ['sales', `Sales history (${db.sales.length})`]]} />

      {tab === 'stock' ? (
        <>
          <div className="card mb-5 grid gap-3 p-4 md:grid-cols-3">
            <SearchBox value={q} onChange={setQ} placeholder="Search medicine, code, supplier..." className="md:col-span-2" />
            <select className="input" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </div>
          <div className="card overflow-hidden">
            {list.length === 0 ? <EmptyState icon={Pill} title="No medicines found" /> : (
              <div className="overflow-x-auto"><table className="w-full">
                <thead className="bg-slate-50"><tr><th className="th">Medicine</th><th className="th">Category</th><th className="th">Stock</th><th className="th">Price</th><th className="th">Expiry</th><th className="th">Status</th>{manage && <th className="th" />}</tr></thead>
                <tbody className="divide-y divide-slate-50">
                  {pager.items.map((m) => (
                    <tr key={m.id} className="transition hover:bg-blue-50/40">
                      <td className="td"><p className="font-semibold">{m.name}</p><p className="text-xs text-slate-500">{m.code} • {m.supplier}</p></td>
                      <td className="td">{m.category}</td><td className="td font-bold">{m.stock}<span className="text-xs font-normal text-slate-400"> / min {m.reorderLevel}</span></td>
                      <td className="td">{money(m.price)}</td><td className="td">{fmtDate(m.expiry)}</td>
                      <td className="td"><div className="flex flex-wrap gap-1"><Badge status={stockStatus(m)} />{expiryStatus(m) && <Badge status={expiryStatus(m)} />}</div></td>
                      {manage && <td className="td"><div className="flex justify-end">
                        <button className="icon-btn" title="Restock" onClick={() => { setQty(50); setRestock(m); }}><PackagePlus size={17} /></button>
                        <button className="icon-btn" title="Edit" onClick={() => setForm(m)}><Pencil size={16} /></button>
                        <button className="icon-btn hover:!bg-red-50 hover:!text-red-600" title="Delete" onClick={() => del(m)}><Trash2 size={16} /></button>
                      </div></td>}
                    </tr>
                  ))}
                </tbody></table></div>
            )}
            <Pager pager={pager} />
          </div>
        </>
      ) : (
        <div className="card overflow-hidden">
          {db.sales.length === 0 ? <EmptyState icon={ShoppingCart} title="No sales yet" text="Dispensed medicines will appear here." /> : (
            <div className="overflow-x-auto"><table className="w-full">
              <thead className="bg-slate-50"><tr><th className="th">Date</th><th className="th">Patient</th><th className="th">Items</th><th className="th">Total</th></tr></thead>
              <tbody className="divide-y divide-slate-50">{salesPager.items.map((s) => (
                <tr key={s.id}><td className="td">{fmtDate(s.date)}</td><td className="td font-semibold">{db.patients.find((p) => p.id === s.patientId)?.name || 'Unknown'}</td>
                  <td className="td text-slate-600">{s.items.map((i) => `${i.desc} ×${i.qty}`).join(', ')}</td><td className="td font-bold">{money(s.total)}</td></tr>))}</tbody></table></div>
          )}
          <Pager pager={salesPager} />
        </div>
      )}

      <FormModal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit medicine' : 'Add medicine'} fields={FIELDS} initial={form || {}} onSubmit={save} />
      <Modal open={!!restock} onClose={() => setRestock(null)} title={`Restock – ${restock?.name}`} size="sm">
        <p className="mb-3 text-sm text-slate-600">Current stock: <b>{restock?.stock}</b></p>
        <label className="label">Units to add</label><input type="number" min="1" className="input" value={qty} onChange={(e) => setQty(e.target.value)} />
        <button className="btn btn-primary mt-5 w-full" onClick={doRestock} disabled={Number(qty) < 1}>Add stock</button>
      </Modal>
      {disp && <DispenseModal onClose={() => setDisp(false)} />}
      {dialog}
    </>
  );
}
