import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Eye, Download, Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchBox, Badge, Avatar, FormModal, Modal, EmptyState, Pager, usePager, useConfirm, Tabs } from '../components/ui';
import { todayStr, fmtDate, fmtTime, money, BLOOD_GROUPS, downloadCSV } from '../utils/helpers';

const FIELDS = [
  { name: 'name', label: 'Full name', required: true, span: 2 },
  { name: 'age', label: 'Age', type: 'number', required: true, min: 0, max: 120 },
  { name: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'], required: true },
  { name: 'phone', label: 'Phone', type: 'tel', required: true },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'bloodGroup', label: 'Blood group', type: 'select', options: BLOOD_GROUPS },
  { name: 'condition', label: 'Condition / diagnosis' },
  { name: 'emergencyContact', label: 'Emergency contact', type: 'tel' },
  { name: 'status', label: 'Status', type: 'select', options: ['Outpatient', 'Admitted', 'Discharged'] },
  { name: 'address', label: 'Address', type: 'textarea', span: 2 },
];

function Detail({ patient, onClose }) {
  const { db } = useData();
  const [tab, setTab] = useState('info');
  const doc = (id) => db.doctors.find((d) => d.id === id)?.name;
  const appts = db.appointments.filter((a) => a.patientId === patient.id).sort((a, b) => b.date.localeCompare(a.date));
  const bills = db.invoices.filter((i) => i.patientId === patient.id);
  const labs = db.labTests.filter((l) => l.patientId === patient.id);
  const bed = db.beds.find((b) => b.patientId === patient.id);
  const ward = bed && db.wards.find((w) => w.id === bed.wardId);
  const info = [['Patient ID', patient.code], ['Age / Gender', `${patient.age} / ${patient.gender}`], ['Phone', patient.phone], ['Email', patient.email || '-'], ['Blood group', patient.bloodGroup || '-'], ['Condition', patient.condition || '-'], ['Emergency contact', patient.emergencyContact || '-'], ['Registered on', fmtDate(patient.createdAt)], ['Address', patient.address || '-'], ['Current bed', bed ? `${ward?.name} – ${bed.number}` : 'Not admitted']];
  return (
    <Modal open onClose={onClose} title={patient.name} size="lg">
      <div className="mb-4 flex items-center gap-3"><Avatar name={patient.name} size="h-14 w-14 text-lg" /><div><p className="font-bold">{patient.name}</p><Badge status={patient.status} /></div></div>
      <Tabs value={tab} onChange={setTab} tabs={[['info', 'Overview'], ['appts', `Appointments (${appts.length})`], ['bills', `Bills (${bills.length})`], ['labs', `Lab (${labs.length})`]]} />
      {tab === 'info' && <div className="grid gap-3 sm:grid-cols-2">{info.map(([k, v]) => <div key={k} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{k}</p><p className="text-sm font-semibold">{v}</p></div>)}</div>}
      {tab === 'appts' && (appts.length ? <div className="divide-y rounded-xl border">{appts.map((a) => <div key={a.id} className="flex items-center justify-between p-3 text-sm"><div><p className="font-semibold">{doc(a.doctorId)}</p><p className="text-xs text-slate-500">{fmtDate(a.date)} • {fmtTime(a.time)} • {a.type}</p></div><Badge status={a.status} /></div>)}</div> : <EmptyState title="No appointments" />)}
      {tab === 'bills' && (bills.length ? <div className="divide-y rounded-xl border">{bills.map((i) => <div key={i.id} className="flex items-center justify-between p-3 text-sm"><div><p className="font-semibold">{i.code}</p><p className="text-xs text-slate-500">{fmtDate(i.date)}</p></div><div className="flex items-center gap-3"><span className="font-bold">{money(i.total)}</span><Badge status={i.status} /></div></div>)}</div> : <EmptyState title="No bills" />)}
      {tab === 'labs' && (labs.length ? <div className="divide-y rounded-xl border">{labs.map((l) => <div key={l.id} className="p-3 text-sm"><div className="flex items-center justify-between"><p className="font-semibold">{l.test}</p><Badge status={l.status} /></div><p className="text-xs text-slate-500">{fmtDate(l.date)}{l.result ? ` • ${l.result}` : ''}</p></div>)}</div> : <EmptyState title="No lab tests" />)}
    </Modal>
  );
}

export default function Patients() {
  const { db, add, update, deletePatient } = useData();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [status, setStatus] = useState('');
  const [gender, setGender] = useState('');
  const [form, setForm] = useState(null); // null | {} | patient
  const [view, setView] = useState(null);
  const [ask, dialog] = useConfirm();
  const canEdit = ['Admin', 'Receptionist', 'Nurse', 'Doctor'].includes(user.role);
  const canDelete = user.role === 'Admin';

  useEffect(() => {
    if (params.get('new') && canEdit) { setForm({}); setParams({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.patients.filter((p) => (!s || `${p.name} ${p.code} ${p.phone} ${p.condition}`.toLowerCase().includes(s)) && (!status || p.status === status) && (!gender || p.gender === gender));
  }, [db.patients, q, status, gender]);
  const pager = usePager(list, 8);

  const save = (v) => {
    const data = { ...v, age: Number(v.age), status: v.status || 'Outpatient' };
    if (form.id) { update('patients', form.id, data); toast.success('Patient updated'); }
    else { add('patients', { ...data, createdAt: todayStr() }); toast.success('Patient registered'); }
  };
  const del = async (p) => {
    if (await ask(`Delete ${p.name}? Their appointments and lab tests will also be removed and any bed freed.`)) { deletePatient(p.id); toast.success('Patient deleted'); }
  };

  return (
    <>
      <PageHeader title="Patients" subtitle={`${db.patients.length} registered patients`}>
        <button className="btn btn-outline" onClick={() => downloadCSV('patients.csv', list.map(({ id, ...r }) => r)) || toast.error('Nothing to export')}><Download size={16} /> Export</button>
        {canEdit && <button className="btn btn-primary" onClick={() => setForm({})}><Plus size={16} /> Add Patient</button>}
      </PageHeader>

      <div className="card mb-5 grid gap-3 p-4 md:grid-cols-4">
        <SearchBox value={q} onChange={setQ} placeholder="Search name, ID, phone..." className="md:col-span-2" />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>Outpatient</option><option>Admitted</option><option>Discharged</option></select>
        <select className="input" value={gender} onChange={(e) => setGender(e.target.value)}><option value="">All genders</option><option>Male</option><option>Female</option><option>Other</option></select>
      </div>

      <div className="card overflow-hidden">
        {list.length === 0 ? <EmptyState icon={Users} title="No patients found" text="Try a different search or add a new patient." /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr><th className="th">Patient</th><th className="th">Age / Gender</th><th className="th">Phone</th><th className="th">Blood</th><th className="th">Condition</th><th className="th">Status</th><th className="th" /></tr></thead>
              <tbody className="divide-y divide-slate-50">
                {pager.items.map((p) => (
                  <tr key={p.id} className="transition hover:bg-blue-50/40">
                    <td className="td"><div className="flex items-center gap-3"><Avatar name={p.name} /><div><p className="font-semibold">{p.name}</p><p className="text-xs text-slate-500">{p.code}</p></div></div></td>
                    <td className="td">{p.age} / {p.gender}</td><td className="td">{p.phone}</td><td className="td">{p.bloodGroup || '-'}</td><td className="td text-slate-600">{p.condition || '-'}</td>
                    <td className="td"><Badge status={p.status} /></td>
                    <td className="td"><div className="flex justify-end">
                      <button className="icon-btn" title="View" onClick={() => setView(p)}><Eye size={17} /></button>
                      {canEdit && <button className="icon-btn" title="Edit" onClick={() => setForm(p)}><Pencil size={17} /></button>}
                      {canDelete && <button className="icon-btn hover:!bg-red-50 hover:!text-red-600" title="Delete" onClick={() => del(p)}><Trash2 size={17} /></button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager pager={pager} />
      </div>

      <FormModal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit patient' : 'Register new patient'} fields={FIELDS} initial={form || {}} onSubmit={save} submitLabel={form?.id ? 'Update' : 'Register'} />
      {view && <Detail patient={view} onClose={() => setView(null)} />}
      {dialog}
    </>
  );
}
