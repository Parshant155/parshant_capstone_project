import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, LogIn, Check, X, CalendarDays } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchBox, Badge, Avatar, FormModal, EmptyState, Pager, usePager, useConfirm } from '../components/ui';
import { todayStr, fmtDate, fmtTime } from '../utils/helpers';

const STATUSES = ['Pending', 'Scheduled', 'Confirmed', 'Checked In', 'Completed', 'Cancelled'];

export default function Appointments() {
  const { db, update, remove, bookAppointment } = useData();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [form, setForm] = useState(null);
  const [ask, dialog] = useConfirm();
  const canBook = ['Admin', 'Receptionist', 'Nurse', 'Doctor'].includes(user.role);

  useEffect(() => {
    if (params.get('new') && canBook) { setForm({ doctorId: params.get('doctor') || '', date: todayStr() }); setParams({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const P = (id) => db.patients.find((p) => p.id === id);
  const D = (id) => db.doctors.find((d) => d.id === id);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.appointments
      .filter((a) => (!status || a.status === status) && (!date || a.date === date) && (!s || `${P(a.patientId)?.name} ${D(a.doctorId)?.name} ${D(a.doctorId)?.specialization}`.toLowerCase().includes(s)))
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, q, status, date]);
  const pager = usePager(list, 8);

  const fields = [
    { name: 'patientId', label: 'Patient', type: 'select', required: true, span: 2, options: db.patients.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` })) },
    { name: 'doctorId', label: 'Doctor', type: 'select', required: true, span: 2, options: db.doctors.map((d) => ({ value: d.id, label: `${d.name} – ${d.specialization}${d.status !== 'Available' ? ' (On Leave)' : ''}` })) },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'time', label: 'Time', type: 'time', required: true },
    { name: 'type', label: 'Type', type: 'select', options: ['Consultation', 'Follow-up', 'Emergency', 'Check-up'], required: true },
    { name: 'status', label: 'Status', type: 'select', options: STATUSES },
    { name: 'notes', label: 'Notes / symptoms', type: 'textarea', span: 2 },
  ];

  const save = (v) => {
    if (!form.id && v.date < todayStr()) return 'Cannot book an appointment in the past';
    const err = bookAppointment({ ...v, status: v.status || 'Scheduled' }, form.id);
    if (!err) toast.success(form.id ? 'Appointment updated' : 'Appointment booked');
    return err || undefined;
  };
  const setSt = (a, st) => { update('appointments', a.id, { status: st }); toast.success(`Marked ${st}`); };
  const del = async (a) => { if (await ask('Delete this appointment?')) { remove('appointments', a.id); toast.success('Appointment deleted'); } };

  return (
    <>
      <PageHeader title="Appointments" subtitle={`${db.appointments.filter((a) => a.date === todayStr()).length} appointments today`}>
        {canBook && <button className="btn btn-primary" onClick={() => setForm({ date: todayStr() })}><Plus size={16} /> Book Appointment</button>}
      </PageHeader>
      <div className="card mb-5 grid gap-3 p-4 md:grid-cols-4">
        <SearchBox value={q} onChange={setQ} placeholder="Search patient or doctor..." className="md:col-span-2" />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <div className="flex gap-2"><input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />{date && <button className="btn btn-outline" onClick={() => setDate('')}>Clear</button>}</div>
      </div>

      <div className="card overflow-hidden">
        {list.length === 0 ? <EmptyState icon={CalendarDays} title="No appointments found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr><th className="th">Patient</th><th className="th">Doctor</th><th className="th">Date & time</th><th className="th">Type</th><th className="th">Status</th><th className="th" /></tr></thead>
              <tbody className="divide-y divide-slate-50">
                {pager.items.map((a) => (
                  <tr key={a.id} className="transition hover:bg-blue-50/40">
                    <td className="td"><div className="flex items-center gap-3"><Avatar name={P(a.patientId)?.name} /><div><p className="font-semibold">{P(a.patientId)?.name || 'Unknown'}</p><p className="text-xs text-slate-500">{P(a.patientId)?.code}</p></div></div></td>
                    <td className="td"><p className="font-medium">{D(a.doctorId)?.name}</p><p className="text-xs text-slate-500">{D(a.doctorId)?.specialization}</p></td>
                    <td className="td"><p className="font-medium">{fmtDate(a.date)}</p><p className="text-xs text-slate-500">{fmtTime(a.time)}</p></td>
                    <td className="td text-slate-600">{a.type}</td>
                    <td className="td"><Badge status={a.status} /></td>
                    <td className="td"><div className="flex justify-end gap-1">
                      {['Pending', 'Scheduled'].includes(a.status) && <button className="icon-btn" title="Confirm" onClick={() => setSt(a, 'Confirmed')}><Check size={17} /></button>}
                      {['Scheduled', 'Confirmed'].includes(a.status) && <button className="icon-btn" title="Check in" onClick={() => setSt(a, 'Checked In')}><LogIn size={17} /></button>}
                      {['Checked In', 'Confirmed'].includes(a.status) && <button className="btn btn-soft btn-sm" onClick={() => setSt(a, 'Completed')}>Complete</button>}
                      {!['Completed', 'Cancelled'].includes(a.status) && <button className="icon-btn hover:!bg-red-50 hover:!text-red-600" title="Cancel" onClick={() => setSt(a, 'Cancelled')}><X size={17} /></button>}
                      {canBook && <button className="icon-btn" title="Edit" onClick={() => setForm(a)}><Pencil size={16} /></button>}
                      {user.role === 'Admin' && <button className="icon-btn hover:!bg-red-50 hover:!text-red-600" title="Delete" onClick={() => del(a)}><Trash2 size={16} /></button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager pager={pager} />
      </div>
      <FormModal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit appointment' : 'Book appointment'} fields={fields} initial={form || {}} onSubmit={save} submitLabel={form?.id ? 'Update' : 'Book'} />
      {dialog}
    </>
  );
}
