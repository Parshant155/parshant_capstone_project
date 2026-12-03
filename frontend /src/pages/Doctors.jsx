import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Phone, Mail, Briefcase, Clock, CalendarPlus, Stethoscope } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchBox, Badge, Avatar, FormModal, EmptyState, useConfirm } from '../components/ui';
import { SPECIALIZATIONS, money } from '../utils/helpers';

const FIELDS = [
  { name: 'name', label: 'Full name (with Dr.)', required: true, span: 2, placeholder: 'Dr. Ravi Kumar' },
  { name: 'specialization', label: 'Specialization', type: 'select', options: SPECIALIZATIONS, required: true },
  { name: 'qualification', label: 'Qualification', placeholder: 'MBBS, MD' },
  { name: 'phone', label: 'Phone', type: 'tel', required: true },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'experience', label: 'Experience (years)', type: 'number', min: 0, required: true },
  { name: 'fee', label: 'Consultation fee (₹)', type: 'number', min: 0, required: true },
  { name: 'days', label: 'Working days', type: 'select', options: ['Mon - Fri', 'Mon - Sat', 'Mon, Wed, Fri', 'Tue, Thu, Sat', 'All days'], required: true },
  { name: 'timing', label: 'Timing', type: 'select', options: ['09:00 AM - 05:00 PM', '10:00 AM - 06:00 PM', '08:00 AM - 02:00 PM', '02:00 PM - 10:00 PM'], required: true },
  { name: 'status', label: 'Status', type: 'select', options: ['Available', 'On Leave'], required: true },
];

export default function Doctors() {
  const { db, add, update, deleteDoctor } = useData();
  const { user, can } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [spec, setSpec] = useState('');
  const [form, setForm] = useState(null);
  const [ask, dialog] = useConfirm();
  const admin = user.role === 'Admin';

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.doctors.filter((d) => (!s || `${d.name} ${d.specialization} ${d.code}`.toLowerCase().includes(s)) && (!spec || d.specialization === spec));
  }, [db.doctors, q, spec]);

  const save = (v) => {
    const data = { ...v, experience: Number(v.experience), fee: Number(v.fee) };
    if (form.id) { update('doctors', form.id, data); toast.success('Doctor updated'); }
    else { add('doctors', data); toast.success('Doctor added'); }
  };
  const del = async (d) => {
    if (await ask(`Delete ${d.name}? Their appointments will also be removed.`)) { deleteDoctor(d.id); toast.success('Doctor deleted'); }
  };

  return (
    <>
      <PageHeader title="Doctors" subtitle={`${db.doctors.length} doctors across ${new Set(db.doctors.map((d) => d.specialization)).size} departments`}>
        {admin && <button className="btn btn-primary" onClick={() => setForm({ status: 'Available' })}><Plus size={16} /> Add Doctor</button>}
      </PageHeader>
      <div className="card mb-5 grid gap-3 p-4 md:grid-cols-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search doctor or specialization..." className="md:col-span-2" />
        <select className="input" value={spec} onChange={(e) => setSpec(e.target.value)}><option value="">All specializations</option>{[...new Set(db.doctors.map((d) => d.specialization))].map((s) => <option key={s}>{s}</option>)}</select>
      </div>

      {list.length === 0 ? <div className="card"><EmptyState icon={Stethoscope} title="No doctors found" /></div> : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((d) => (
            <div key={d.id} className="card fade-up p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lg">
              <div className="flex items-start gap-4">
                <Avatar name={d.name} size="h-14 w-14 text-lg" />
                <div className="min-w-0 flex-1"><p className="truncate font-bold">{d.name}</p><p className="text-sm font-medium text-blue-600">{d.specialization}</p><p className="text-xs text-slate-500">{d.code} • {d.qualification}</p></div>
                <Badge status={d.status} />
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                <p className="flex items-center gap-2"><Briefcase size={14} /> {d.experience} yrs experience • <b>{money(d.fee)}</b></p>
                <p className="flex items-center gap-2"><Clock size={14} /> {d.days}, {d.timing}</p>
                <p className="flex items-center gap-2"><Phone size={14} /> {d.phone}</p>
                {d.email && <p className="flex items-center gap-2"><Mail size={14} /> {d.email}</p>}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                {can('appointments') && <button className="btn btn-soft btn-sm flex-1" disabled={d.status !== 'Available'} onClick={() => navigate(`/appointments?new=1&doctor=${d.id}`)}><CalendarPlus size={14} /> Book</button>}
                {admin && <><button className="icon-btn" onClick={() => setForm(d)}><Pencil size={17} /></button><button className="icon-btn hover:!bg-red-50 hover:!text-red-600" onClick={() => del(d)}><Trash2 size={17} /></button></>}
              </div>
            </div>
          ))}
        </div>
      )}
      <FormModal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit doctor' : 'Add doctor'} fields={FIELDS} initial={form || {}} onSubmit={save} size="lg" />
      {dialog}
    </>
  );
}
