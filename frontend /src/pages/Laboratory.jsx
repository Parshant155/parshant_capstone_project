import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, FlaskConical, FileText, Receipt, ArrowRight } from 'lucide-react';
import { useData } from '../context/DataContext';
import { PageHeader, SearchBox, Badge, Modal, FormModal, StatTile, EmptyState, Pager, usePager, useConfirm } from '../components/ui';
import { todayStr, fmtDate, money } from '../utils/helpers';

const TESTS = { 'Complete Blood Count': 450, 'Blood Sugar (Fasting)': 150, 'Lipid Profile': 700, 'Thyroid Profile': 800, 'Liver Function Test': 900, 'Kidney Function Test': 850, 'Urine Routine': 200, 'Chest X-Ray': 600, ECG: 500, 'Ultrasound Abdomen': 1200, 'CT Scan': 4500, 'MRI Brain': 6500 };

export default function Laboratory() {
  const { db, add, update, remove, billLabTest } = useData();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [form, setForm] = useState(null);
  const [res, setRes] = useState(null);
  const [text, setText] = useState('');
  const [ask, dialog] = useConfirm();
  const P = (id) => db.patients.find((p) => p.id === id);
  const D = (id) => db.doctors.find((d) => d.id === id);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.labTests.filter((l) => (!status || l.status === status) && (!s || `${l.test} ${l.code} ${P(l.patientId)?.name}`.toLowerCase().includes(s))).sort((a, b) => b.date.localeCompare(a.date));
    // eslint-disable-next-line
  }, [db, q, status]);
  const pager = usePager(list, 8);

  const fields = [
    { name: 'patientId', label: 'Patient', type: 'select', required: true, span: 2, options: db.patients.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` })) },
    { name: 'doctorId', label: 'Referred by', type: 'select', required: true, options: db.doctors.map((d) => ({ value: d.id, label: d.name })) },
    { name: 'test', label: 'Test', type: 'select', required: true, options: Object.keys(TESTS) },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'price', label: 'Price (₹)', type: 'number', min: 0, required: true },
  ];
  const save = (v) => { add('labTests', { ...v, price: Number(v.price), status: 'Ordered', result: '', billed: false }); toast.success('Lab test ordered'); };
  const advance = (l) => {
    if (l.status === 'Ordered') update('labTests', l.id, { status: 'Sample Collected' });
    else if (l.status === 'Sample Collected') { setText(l.result || ''); setRes(l); }
  };
  const saveResult = () => { if (!text.trim()) return toast.error('Enter the result'); update('labTests', res.id, { status: 'Completed', result: text }); toast.success('Result saved'); setRes(null); };
  const del = async (l) => { if (await ask(`Delete ${l.test} order?`)) { remove('labTests', l.id); toast.success('Order deleted'); } };

  return (
    <>
      <PageHeader title="Laboratory" subtitle="Order tests, track samples and record results.">
        <button className="btn btn-primary" onClick={() => setForm({ date: todayStr() })}><Plus size={16} /> Order Test</button>
      </PageHeader>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatTile icon={FlaskConical} label="Ordered" value={db.labTests.filter((l) => l.status === 'Ordered').length} tone="orange" />
        <StatTile icon={FlaskConical} label="Sample collected" value={db.labTests.filter((l) => l.status === 'Sample Collected').length} />
        <StatTile icon={FileText} label="Completed" value={db.labTests.filter((l) => l.status === 'Completed').length} tone="green" />
      </div>
      <div className="card mb-5 grid gap-3 p-4 md:grid-cols-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search test or patient..." className="md:col-span-2" />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>Ordered</option><option>Sample Collected</option><option>Completed</option></select>
      </div>
      <div className="card overflow-hidden">
        {list.length === 0 ? <EmptyState icon={FlaskConical} title="No lab orders" /> : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-slate-50"><tr><th className="th">Test</th><th className="th">Patient</th><th className="th">Doctor</th><th className="th">Date</th><th className="th">Price</th><th className="th">Status</th><th className="th" /></tr></thead>
            <tbody className="divide-y divide-slate-50">
              {pager.items.map((l) => (
                <tr key={l.id} className="transition hover:bg-blue-50/40">
                  <td className="td"><p className="font-semibold">{l.test}</p><p className="text-xs text-slate-500">{l.code}</p></td>
                  <td className="td">{P(l.patientId)?.name}</td><td className="td text-slate-600">{D(l.doctorId)?.name}</td><td className="td">{fmtDate(l.date)}</td><td className="td">{money(l.price)}</td>
                  <td className="td"><Badge status={l.status} /></td>
                  <td className="td"><div className="flex justify-end gap-1">
                    {l.status === 'Ordered' && <button className="btn btn-soft btn-sm" onClick={() => advance(l)}>Collect sample <ArrowRight size={13} /></button>}
                    {l.status === 'Sample Collected' && <button className="btn btn-soft btn-sm" onClick={() => advance(l)}>Enter result <ArrowRight size={13} /></button>}
                    {l.status === 'Completed' && <button className="btn btn-outline btn-sm" onClick={() => setRes({ ...l, view: true })}>View result</button>}
                    {!l.billed ? <button className="icon-btn" title="Add to bill" onClick={() => { billLabTest(l.id); toast.success('Bill created'); }}><Receipt size={16} /></button> : <span className="px-2 py-2 text-[11px] font-semibold text-emerald-600">Billed</span>}
                    <button className="icon-btn hover:!bg-red-50 hover:!text-red-600" onClick={() => del(l)}><Trash2 size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody></table></div>
        )}
        <Pager pager={pager} />
      </div>
      <FormModal open={!!form} onClose={() => setForm(null)} title="Order lab test" fields={fields} initial={form || {}} onSubmit={(v) => save({ ...v, price: v.price || TESTS[v.test] })} />
      <Modal open={!!res} onClose={() => setRes(null)} title={res?.view ? 'Test result' : 'Enter result'} size="sm">
        <p className="mb-3 text-sm"><b>{res?.test}</b> • {P(res?.patientId)?.name}</p>
        {res?.view ? <p className="rounded-xl bg-slate-50 p-4 text-sm">{res.result}</p> : (<><textarea className="input" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Findings / values..." /><button className="btn btn-primary mt-4 w-full" onClick={saveResult}>Save & complete</button></>)}
      </Modal>
      {dialog}
    </>
  );
}
