import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, UserCheck, UserX, UsersRound, Phone, Sun, Moon, Sunset } from 'lucide-react';
import { useData } from '../context/DataContext';
import { PageHeader, SearchBox, Badge, Avatar, FormModal, StatTile, EmptyState, useConfirm } from '../components/ui';
import { todayStr, money } from '../utils/helpers';

const ROLES = ['Nurse', 'Receptionist', 'Pharmacist', 'Lab Technician', 'Accountant', 'Radiologist', 'Ward Boy', 'Housekeeping', 'Security', 'Ambulance Driver', 'Administrator'];
const FIELDS = [
  { name: 'name', label: 'Full name', required: true, span: 2 },
  { name: 'role', label: 'Role', type: 'select', options: ROLES, required: true },
  { name: 'department', label: 'Department', required: true },
  { name: 'phone', label: 'Phone', type: 'tel', required: true },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'shift', label: 'Shift', type: 'select', options: ['Morning', 'Evening', 'Night'], required: true },
  { name: 'salary', label: 'Monthly salary (₹)', type: 'number', min: 0, required: true },
  { name: 'status', label: 'Status', type: 'select', options: ['Active', 'On Leave'], required: true },
];

export default function Staff() {
  const { db, add, update, remove } = useData();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [form, setForm] = useState(null);
  const [ask, dialog] = useConfirm();
  const today = todayStr();

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.staff.filter((m) => (!s || `${m.name} ${m.code} ${m.department}`.toLowerCase().includes(s)) && (!role || m.role === role));
  }, [db.staff, q, role]);

  const present = db.staff.filter((m) => m.presentOn === today).length;
  const shifts = { Morning: Sun, Evening: Sunset, Night: Moon };

  const save = (v) => {
    const data = { ...v, salary: Number(v.salary) };
    if (form.id) { update('staff', form.id, data); toast.success('Staff updated'); } else { add('staff', { ...data, presentOn: null }); toast.success('Staff added'); }
  };
  const toggle = (m) => {
    if (m.status === 'On Leave') return toast.error(`${m.name} is on leave`);
    update('staff', m.id, { presentOn: m.presentOn === today ? null : today });
  };
  const del = async (m) => { if (await ask(`Remove ${m.name} from staff?`)) { remove('staff', m.id); toast.success('Staff removed'); } };

  return (
    <>
      <PageHeader title="Staff Management" subtitle="Manage staff, shifts and daily attendance.">
        <button className="btn btn-primary" onClick={() => setForm({ status: 'Active' })}><Plus size={16} /> Add Staff</button>
      </PageHeader>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={UsersRound} label="Total staff" value={db.staff.length} />
        <StatTile icon={UserCheck} label="Present today" value={present} tone="green" />
        <StatTile icon={UserX} label="On leave" value={db.staff.filter((m) => m.status === 'On Leave').length} tone="orange" />
        <StatTile icon={Sun} label="Morning / Evening / Night" value={['Morning', 'Evening', 'Night'].map((s) => db.staff.filter((m) => m.shift === s).length).join(' / ')} tone="purple" />
      </div>
      <div className="card mb-5 grid gap-3 p-4 md:grid-cols-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search name, ID, department..." className="md:col-span-2" />
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{[...new Set(db.staff.map((m) => m.role))].map((r) => <option key={r}>{r}</option>)}</select>
      </div>
      {list.length === 0 ? <div className="card"><EmptyState icon={UsersRound} title="No staff found" /></div> : (
        <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full">
          <thead className="bg-slate-50"><tr><th className="th">Staff</th><th className="th">Role / Dept</th><th className="th">Phone</th><th className="th">Shift</th><th className="th">Salary</th><th className="th">Status</th><th className="th">Today</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-slate-50">
            {list.map((m) => { const S = shifts[m.shift]; const here = m.presentOn === today; return (
              <tr key={m.id} className="transition hover:bg-blue-50/40">
                <td className="td"><div className="flex items-center gap-3"><Avatar name={m.name} /><div><p className="font-semibold">{m.name}</p><p className="text-xs text-slate-500">{m.code}</p></div></div></td>
                <td className="td"><p className="font-medium">{m.role}</p><p className="text-xs text-slate-500">{m.department}</p></td>
                <td className="td"><span className="flex items-center gap-1.5"><Phone size={13} /> {m.phone}</span></td>
                <td className="td"><span className="flex items-center gap-1.5"><S size={14} className="text-orange-500" /> {m.shift}</span></td>
                <td className="td">{money(m.salary)}</td><td className="td"><Badge status={m.status} /></td>
                <td className="td"><button onClick={() => toggle(m)} className={`btn btn-sm ${here ? 'bg-emerald-100 text-emerald-700' : 'btn-outline'}`}>{here ? <><UserCheck size={14} /> Present</> : 'Mark present'}</button></td>
                <td className="td"><div className="flex justify-end"><button className="icon-btn" onClick={() => setForm(m)}><Pencil size={16} /></button><button className="icon-btn hover:!bg-red-50 hover:!text-red-600" onClick={() => del(m)}><Trash2 size={16} /></button></div></td>
              </tr>); })}
          </tbody></table></div></div>
      )}
      <FormModal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit staff' : 'Add staff'} fields={FIELDS} initial={form || {}} onSubmit={save} />
      {dialog}
    </>
  );
}
