import { useMemo } from 'react';
import toast from 'react-hot-toast';
import { Download, IndianRupee, Users, CalendarDays, BedDouble } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { useData } from '../context/DataContext';
import { PageHeader, StatTile } from '../components/ui';
import { addDays, money, downloadCSV, todayStr, fmtDate } from '../utils/helpers';

const COLORS = ['#2563EB', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899', '#64748B'];
const Box = ({ title, children, className = '' }) => (
  <div className={`card p-5 ${className}`}><h3 className="mb-4 text-lg font-bold">{title}</h3><div className="h-64">{children}</div></div>
);

export default function Reports() {
  const { db } = useData();
  const P = (id) => db.patients.find((p) => p.id === id);
  const D = (id) => db.doctors.find((d) => d.id === id);

  const d = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => { const dt = new Date(); dt.setDate(1); dt.setMonth(dt.getMonth() - (5 - i)); return { key: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`, label: dt.toLocaleString('en', { month: 'short' }) }; });
    const paid = db.invoices.filter((i) => i.status === 'Paid');
    const revenue = months.map((m) => ({ label: m.label, Revenue: paid.filter((i) => (i.paidOn || i.date).startsWith(m.key)).reduce((s, i) => s + i.total, 0) }));
    const count = (arr, fn) => { const m = {}; arr.forEach((x) => { const k = fn(x); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).map(([name, value]) => ({ name, value })); };
    const byDept = count(db.appointments, (a) => D(a.doctorId)?.specialization || 'Other');
    const gender = count(db.patients, (p) => p.gender);
    const ages = [['0-17', 0, 17], ['18-30', 18, 30], ['31-45', 31, 45], ['46-60', 46, 60], ['60+', 61, 200]].map(([name, a, b]) => ({ name, Patients: db.patients.filter((p) => p.age >= a && p.age <= b).length }));
    const wards = db.wards.map((w) => { const b = db.beds.filter((x) => x.wardId === w.id); return { name: w.name.replace(' Ward', ''), Occupied: b.filter((x) => x.status === 'Occupied').length, Free: b.filter((x) => x.status !== 'Occupied').length }; });
    const status = count(db.appointments, (a) => a.status);
    return { revenue, byDept, gender, ages, wards, status, total: paid.reduce((s, i) => s + i.total, 0) };
  }, [db]);

  const exp = (name, rows) => (downloadCSV(name, rows) ? toast.success('Report downloaded') : toast.error('No data to export'));

  return (
    <>
      <PageHeader title="Reports & Analytics" subtitle="Insights across revenue, patients, appointments and beds.">
        <button className="btn btn-outline" onClick={() => exp('patients.csv', db.patients.map(({ id, ...r }) => r))}><Download size={16} /> Patients</button>
        <button className="btn btn-outline" onClick={() => exp('appointments.csv', db.appointments.map((a) => ({ date: a.date, time: a.time, patient: P(a.patientId)?.name, doctor: D(a.doctorId)?.name, department: D(a.doctorId)?.specialization, type: a.type, status: a.status })))}><Download size={16} /> Appointments</button>
        <button className="btn btn-outline" onClick={() => exp('revenue.csv', db.invoices.map((i) => ({ invoice: i.code, patient: P(i.patientId)?.name, date: i.date, total: i.total, status: i.status, method: i.method })))}><Download size={16} /> Revenue</button>
      </PageHeader>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={IndianRupee} label="Total revenue" value={money(d.total)} tone="green" />
        <StatTile icon={Users} label="Patients" value={db.patients.length} />
        <StatTile icon={CalendarDays} label="Appointments" value={db.appointments.length} tone="purple" />
        <StatTile icon={BedDouble} label="Occupancy" value={`${db.beds.length ? Math.round((db.beds.filter((b) => b.status === 'Occupied').length / db.beds.length) * 100) : 0}%`} tone="orange" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Box title="Monthly revenue (last 6 months)">
          <ResponsiveContainer><BarChart data={d.revenue}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" /><XAxis dataKey="label" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v / 1000}k`} /><Tooltip formatter={(v) => money(v)} cursor={{ fill: '#EFF6FF' }} /><Bar dataKey="Revenue" fill="#2563EB" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer>
        </Box>
        <Box title="Appointments by department">
          <ResponsiveContainer><BarChart data={d.byDept} layout="vertical" margin={{ left: 40 }}><XAxis type="number" allowDecimals={false} hide /><YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} fontSize={12} /><Tooltip cursor={{ fill: '#EFF6FF' }} /><Bar dataKey="value" name="Appointments" fill="#8B5CF6" radius={[0, 8, 8, 0]} /></BarChart></ResponsiveContainer>
        </Box>
        <Box title="Patients by gender">
          <ResponsiveContainer><PieChart><Pie data={d.gender} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>{d.gender.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>
        </Box>
        <Box title="Patients by age group">
          <ResponsiveContainer><BarChart data={d.ages}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} /><Tooltip cursor={{ fill: '#ECFDF5' }} /><Bar dataKey="Patients" fill="#10B981" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer>
        </Box>
        <Box title="Bed occupancy by ward">
          <ResponsiveContainer><BarChart data={d.wards}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" /><XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} /><Tooltip /><Legend /><Bar dataKey="Occupied" stackId="a" fill="#2563EB" /><Bar dataKey="Free" stackId="a" fill="#BFDBFE" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer>
        </Box>
        <Box title="Appointment status">
          <ResponsiveContainer><PieChart><Pie data={d.status} dataKey="value" nameKey="name" outerRadius={90} label>{d.status.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>
        </Box>
      </div>
      <p className="mt-6 text-center text-xs text-slate-400">Report generated on {fmtDate(todayStr())}</p>
    </>
  );
}
