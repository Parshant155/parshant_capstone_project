import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import { BedDouble, Plus, Trash2, Wrench, LogOut as Out, User } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, Modal, FormModal, Badge, StatTile, useConfirm } from '../components/ui';
import { fmtDate, diffDays, todayStr, money, uid } from '../utils/helpers';

const BED_STYLE = {
  Available: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  Occupied: 'border-blue-200 bg-blue-600 text-white hover:bg-blue-700',
  Maintenance: 'border-orange-200 bg-orange-50 text-orange-600 hover:bg-orange-100',
};

function BedModal({ bed, onClose }) {
  const { db, admitPatient, dischargeBed, update } = useData();
  const [pid, setPid] = useState('');
  const [note, setNote] = useState('');
  const [bill, setBill] = useState(true);
  const ward = db.wards.find((w) => w.id === bed.wardId);
  const patient = db.patients.find((p) => p.id === bed.patientId);
  const admittedIds = new Set(db.beds.map((b) => b.patientId).filter(Boolean));
  const candidates = db.patients.filter((p) => !admittedIds.has(p.id));
  const days = bed.admittedOn ? Math.max(1, diffDays(bed.admittedOn, todayStr())) : 0;

  const admit = (e) => {
    e.preventDefault();
    const err = admitPatient(bed.id, pid, note);
    if (err) return toast.error(err);
    toast.success('Patient admitted'); onClose();
  };
  const discharge = () => { const d = dischargeBed(bed.id, bill); toast.success(`Discharged after ${d} day(s)${bill ? ' – bill generated' : ''}`); onClose(); };

  return (
    <Modal open onClose={onClose} title={`${ward?.name} – Bed ${bed.number}`} size="sm">
      <div className="mb-4 flex items-center justify-between"><Badge status={bed.status} /><span className="text-sm text-slate-500">{money(ward?.rate)} / day</span></div>

      {bed.status === 'Occupied' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-blue-50 p-4">
            <p className="flex items-center gap-2 font-bold"><User size={16} /> {patient?.name || 'Unknown patient'}</p>
            <p className="mt-1 text-sm text-slate-600">{patient?.code} • {patient?.condition}</p>
            <p className="mt-2 text-sm">Admitted: <b>{fmtDate(bed.admittedOn)}</b> ({days} day{days > 1 ? 's' : ''}) • Est. charge <b>{money(days * (ward?.rate || 0))}</b></p>
            {bed.note && <p className="mt-1 text-xs text-slate-500">Note: {bed.note}</p>}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={bill} onChange={(e) => setBill(e.target.checked)} /> Generate bed-charge bill on discharge</label>
          <button className="btn btn-danger w-full" onClick={discharge}><Out size={16} /> Discharge patient</button>
        </div>
      )}

      {bed.status === 'Available' && (
        <form onSubmit={admit} className="space-y-4">
          <div><label className="label">Admit patient</label>
            <select className="input" required value={pid} onChange={(e) => setPid(e.target.value)}><option value="">Select patient...</option>{candidates.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}</select></div>
          <div><label className="label">Admission note</label><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason / diagnosis" /></div>
          <button className="btn btn-primary w-full">Admit to this bed</button>
          <button type="button" className="btn btn-outline w-full" onClick={() => { update('beds', bed.id, { status: 'Maintenance' }); onClose(); }}><Wrench size={16} /> Mark under maintenance</button>
        </form>
      )}

      {bed.status === 'Maintenance' && <button className="btn btn-primary w-full" onClick={() => { update('beds', bed.id, { status: 'Available' }); toast.success('Bed is available again'); onClose(); }}>Mark as available</button>}
    </Modal>
  );
}

export default function Beds() {
  const { db, add, remove, update } = useData();
  const { user } = useAuth();
  const [bed, setBed] = useState(null);
  const [wardForm, setWardForm] = useState(null);
  const [ask, dialog] = useConfirm();
  const admin = user.role === 'Admin';
  const live = bed && db.beds.find((b) => b.id === bed.id);

  const stats = useMemo(() => ({
    total: db.beds.length, occ: db.beds.filter((b) => b.status === 'Occupied').length,
    av: db.beds.filter((b) => b.status === 'Available').length, mt: db.beds.filter((b) => b.status === 'Maintenance').length,
  }), [db.beds]);

  const addWard = (v) => {
    const count = Number(v.count);
    if (count < 1 || count > 50) return 'Bed count must be between 1 and 50';
    const w = add('wards', { name: v.name, prefix: v.prefix.toUpperCase().slice(0, 3), count, rate: Number(v.rate) });
    // create beds for the new ward
    const newBeds = Array.from({ length: count }, (_, i) => ({ id: uid('bed'), wardId: w.id, number: `${w.prefix}-${String(i + 1).padStart(2, '0')}`, status: 'Available', patientId: null, admittedOn: null }));
    newBeds.forEach((b) => add('beds', b));
    toast.success('Ward created');
  };
  const delWard = async (w) => {
    if (db.beds.some((b) => b.wardId === w.id && b.status === 'Occupied')) return toast.error('Discharge all patients in this ward first');
    if (await ask(`Delete ${w.name} and all its beds?`)) {
      db.beds.filter((b) => b.wardId === w.id).forEach((b) => remove('beds', b.id));
      remove('wards', w.id); toast.success('Ward deleted');
    }
  };
  const addBed = (w) => {
    const n = db.beds.filter((b) => b.wardId === w.id).length + 1;
    add('beds', { wardId: w.id, number: `${w.prefix}-${String(n).padStart(2, '0')}`, status: 'Available', patientId: null, admittedOn: null });
    update('wards', w.id, { count: n });
  };

  return (
    <>
      <PageHeader title="Beds & Wards" subtitle="Click any bed to admit, discharge or change its status.">
        {admin && <button className="btn btn-primary" onClick={() => setWardForm({})}><Plus size={16} /> Add Ward</button>}
      </PageHeader>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={BedDouble} label="Total beds" value={stats.total} />
        <StatTile icon={BedDouble} label="Occupied" value={stats.occ} tone="red" hint={`${stats.total ? Math.round((stats.occ / stats.total) * 100) : 0}% occupancy`} />
        <StatTile icon={BedDouble} label="Available" value={stats.av} tone="green" />
        <StatTile icon={Wrench} label="Maintenance" value={stats.mt} tone="orange" />
      </div>

      <div className="space-y-5">
        {db.wards.map((w) => {
          const beds = db.beds.filter((b) => b.wardId === w.id);
          const occ = beds.filter((b) => b.status === 'Occupied').length;
          const pct = beds.length ? Math.round((occ / beds.length) * 100) : 0;
          return (
            <div key={w.id} className="card p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div><h3 className="text-lg font-bold">{w.name}</h3><p className="text-xs text-slate-500">{money(w.rate)} per day • {occ}/{beds.length} occupied</p></div>
                <div className="flex items-center gap-3">
                  <div className="hidden w-40 sm:block"><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${pct > 85 ? 'bg-red-500' : 'bg-blue-600'}`} style={{ width: `${pct}%` }} /></div><p className="mt-1 text-right text-xs text-slate-500">{pct}%</p></div>
                  {admin && <><button className="btn btn-soft btn-sm" onClick={() => addBed(w)}><Plus size={14} /> Bed</button><button className="icon-btn hover:!bg-red-50 hover:!text-red-600" onClick={() => delWard(w)}><Trash2 size={17} /></button></>}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-8 xl:grid-cols-10">
                {beds.map((b) => (
                  <button key={b.id} onClick={() => setBed(b)} className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-bold transition hover:-translate-y-0.5 ${BED_STYLE[b.status]}`}>
                    <BedDouble size={22} />{b.number}
                    <span className="max-w-full truncate text-[10px] font-medium opacity-90">{b.status === 'Occupied' ? (db.patients.find((p) => p.id === b.patientId)?.name.split(' ')[0] || '—') : b.status}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {live && <BedModal bed={live} onClose={() => setBed(null)} />}
      <FormModal open={!!wardForm} onClose={() => setWardForm(null)} title="Add ward" size="sm" onSubmit={addWard} submitLabel="Create ward"
        fields={[{ name: 'name', label: 'Ward name', required: true, span: 2 }, { name: 'prefix', label: 'Bed prefix (1-3 letters)', required: true }, { name: 'count', label: 'Number of beds', type: 'number', required: true, min: 1, max: 50 }, { name: 'rate', label: 'Charge per day (₹)', type: 'number', required: true, min: 0, span: 2 }]} />
      {dialog}
    </>
  );
}
