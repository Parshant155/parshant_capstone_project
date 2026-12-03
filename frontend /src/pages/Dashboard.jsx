import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Stethoscope, CalendarDays, BedDouble, ArrowUp, CalendarCheck, Wallet, Pill, BarChart3, UserPlus, CalendarPlus, Receipt, ArrowRight, Activity, IndianRupee, AlertTriangle, ClipboardList } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Badge, Avatar, EmptyState } from '../components/ui';
import { todayStr, addDays, weekStartDate, fmtTime, fmtDate, money } from '../utils/helpers';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function GradientCard({ icon: Icon, label, value, sub, grad }) {
  return (
    <div className={`fade-up relative overflow-hidden rounded-2xl bg-gradient-to-br ${grad} p-5 text-white shadow-lg transition duration-300 hover:-translate-y-1`}>
      <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10" />
      <div className="relative flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/20"><Icon size={30} /></div>
        <div>
          <p className="text-sm font-medium text-white/90">{label}</p>
          <p className="text-3xl font-extrabold leading-tight">{value}</p>
          <p className="flex items-center gap-1 text-xs font-semibold text-white/90"><ArrowUp size={12} /> {sub}</p>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { db } = useData();
  const { user, can } = useAuth();
  const navigate = useNavigate();
  const today = todayStr();
  const [date, setDate] = useState(today);
  const [range, setRange] = useState('week');

  const s = useMemo(() => {
    const occupied = db.beds.filter((b) => b.status === 'Occupied').length;
    const available = db.beds.filter((b) => b.status === 'Available').length;
    const maintenance = db.beds.filter((b) => b.status === 'Maintenance').length;
    const total = db.beds.length;
    return {
      occupied, available, maintenance, total, pct: total ? Math.round((occupied / total) * 100) : 0,
      newPatients: db.patients.filter((p) => p.createdAt >= addDays(-7)).length,
      docsAvail: db.doctors.filter((d) => d.status === 'Available').length,
      todayAppts: db.appointments.filter((a) => a.date === today).length,
      admitted: db.patients.filter((p) => p.status === 'Admitted').length,
      todayRevenue: db.invoices.filter((i) => i.status === 'Paid' && i.paidOn === today).reduce((x, i) => x + i.total, 0),
      pendingAmt: db.invoices.filter((i) => i.status === 'Pending').reduce((x, i) => x + i.total, 0),
      lowStock: db.medicines.filter((m) => m.stock <= m.reorderLevel).length,
    };
  }, [db]);

  const rows = useMemo(
    () => db.appointments.filter((a) => a.date === date).sort((a, b) => a.time.localeCompare(b.time)).slice(0, 6),
    [db, date]
  );
  const P = (id) => db.patients.find((p) => p.id === id);
  const D = (id) => db.doctors.find((d) => d.id === id);

  const chart = useMemo(() => {
    const count = (col, key, a, b) => db[col].filter((x) => x[key] >= a && x[key] <= b).length;
    if (range === 'week') {
      const start = weekStartDate();
      return DAYS.map((label, i) => { const d = addDays(i, start); return { label, Patients: count('patients', 'createdAt', d, d), Appointments: count('appointments', 'date', d, d) }; });
    }
    return [3, 2, 1, 0].map((w) => { const from = addDays(-(w * 7 + 6)); const to = addDays(-w * 7); return { label: w === 0 ? 'This week' : `${w}w ago`, Patients: count('patients', 'createdAt', from, to), Appointments: count('appointments', 'date', from, to) }; });
  }, [db, range]);

  const donut = [
    { name: 'Occupied', value: s.occupied, color: '#2563EB' },
    { name: 'Available', value: s.available, color: '#93C5FD' },
    { name: 'Maintenance', value: s.maintenance, color: '#CBD5E1' },
  ];

  const quick = [
    ['patients', 'Add Patient', UserPlus, 'bg-blue-50 text-blue-600', '/patients?new=1'],
    ['appointments', 'Book Appointment', CalendarPlus, 'bg-emerald-50 text-emerald-600', '/appointments?new=1'],
    ['beds', 'Manage Beds', BedDouble, 'bg-orange-50 text-orange-500', '/beds'],
    ['billing', 'Billing', Receipt, 'bg-sky-50 text-sky-600', '/billing?new=1'],
    ['pharmacy', 'Pharmacy', Pill, 'bg-violet-50 text-violet-600', '/pharmacy'],
    ['reports', 'Reports', BarChart3, 'bg-indigo-50 text-indigo-600', '/reports'],
  ].filter(([k]) => can(k));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-lg text-slate-500">Welcome back, {user.name}! 👋</p>
        </div>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm">
          <CalendarDays size={18} className="text-blue-600" /> Today: {fmtDate(today)}
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <GradientCard icon={Users} label="Total Patients" value={db.patients.length.toLocaleString('en-IN')} sub={`${s.newPatients} new this week`} grad="from-blue-500 to-blue-600" />
        <GradientCard icon={Stethoscope} label="Doctors" value={db.doctors.length} sub={`${s.docsAvail} available now`} grad="from-emerald-500 to-green-500" />
        <GradientCard icon={CalendarDays} label="Appointments" value={db.appointments.length} sub={`${s.todayAppts} scheduled today`} grad="from-violet-500 to-purple-500" />
        <GradientCard icon={BedDouble} label="Available Beds" value={s.available} sub={`${100 - s.pct}% beds free`} grad="from-amber-400 to-orange-500" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          [Activity, 'Admitted patients', s.admitted, 'bg-blue-50 text-blue-600'],
          [IndianRupee, "Today's collection", money(s.todayRevenue), 'bg-emerald-50 text-emerald-600'],
          [ClipboardList, 'Pending bills', money(s.pendingAmt), 'bg-orange-50 text-orange-500'],
          [AlertTriangle, 'Low-stock medicines', s.lowStock, 'bg-red-50 text-red-500'],
        ].map(([I, l, v, c]) => (
          <div key={l} className="card flex items-center gap-4 p-4">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${c}`}><I size={20} /></div>
            <div><p className="text-xs text-slate-500">{l}</p><p className="text-lg font-extrabold">{v}</p></div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="card p-5 xl:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-lg font-bold"><CalendarCheck className="text-blue-600" size={22} /> {date === today ? "Today's Appointments" : `Appointments – ${fmtDate(date)}`}</h3>
            <div className="flex items-center gap-3">
              <input type="date" className="input !w-auto !py-1.5 text-xs" value={date} onChange={(e) => setDate(e.target.value || today)} />
              {can('appointments') && <button onClick={() => navigate('/appointments')} className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline">View All <ArrowRight size={14} /></button>}
            </div>
          </div>
          {rows.length === 0 ? <EmptyState icon={CalendarDays} title="No appointments on this day" /> : (
            <div className="overflow-x-auto rounded-xl">
              <table className="w-full">
                <thead className="bg-slate-50"><tr><th className="th">Patient</th><th className="th">Doctor</th><th className="th">Time</th><th className="th">Status</th></tr></thead>
                <tbody className="divide-y divide-slate-50">
                  {rows.map((a) => (
                    <tr key={a.id} className="transition hover:bg-blue-50/40">
                      <td className="td"><div className="flex items-center gap-3"><Avatar name={P(a.patientId)?.name} /><span className="font-semibold">{P(a.patientId)?.name || 'Unknown'}</span></div></td>
                      <td className="td text-slate-600">{D(a.doctorId)?.specialization}</td>
                      <td className="td font-medium">{fmtTime(a.time)}</td>
                      <td className="td"><Badge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-5 xl:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg font-bold"><BedDouble className="text-blue-600" size={22} /> Bed Availability</h3>
            {can('beds') && <button onClick={() => navigate('/beds')} className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline">View Details <ArrowRight size={14} /></button>}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <div className="relative h-52 w-52">
              <ResponsiveContainer>
                <PieChart><Pie data={donut} dataKey="value" innerRadius={62} outerRadius={90} startAngle={90} endAngle={-270} stroke="none">{donut.map((d) => <Cell key={d.name} fill={d.color} />)}</Pie></PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><p className="text-3xl font-extrabold">{s.pct}%</p><p className="text-sm text-slate-500">Occupied</p></div>
            </div>
            <div className="space-y-3 text-sm">
              {[['Occupied', s.occupied, '#2563EB'], ['Available', s.available, '#93C5FD'], ['Maintenance', s.maintenance, '#CBD5E1'], ['Total', s.total, '#E2E8F0']].map(([l, v, c]) => (
                <div key={l} className="flex items-center gap-3"><span className="h-3.5 w-3.5 rounded" style={{ background: c }} /><span className="w-24 text-slate-600">{l}</span><span className="font-bold">{v}</span></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="card p-5 xl:col-span-3">
          <h3 className="mb-4 text-lg font-bold">Quick Access</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {quick.map(([k, label, I, c, to]) => (
              <button key={k} onClick={() => navigate(to)} className={`group flex flex-col items-center gap-2 rounded-2xl p-4 text-center text-xs font-semibold transition duration-200 hover:-translate-y-1 hover:shadow-md ${c}`}>
                <I size={30} className="transition group-hover:scale-110" /> <span className="text-slate-700">{label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="card p-5 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-bold">Overview Analytics</h3>
            <select className="input !w-auto !py-1.5 text-xs" value={range} onChange={(e) => setRange(e.target.value)}><option value="week">This Week</option><option value="month">Last 4 Weeks</option></select>
          </div>
          <div className="h-48">
            <ResponsiveContainer>
              <AreaChart data={chart} margin={{ left: -20, right: 10 }}>
                <defs>
                  <linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563EB" stopOpacity={0.25} /><stop offset="100%" stopColor="#2563EB" stopOpacity={0} /></linearGradient>
                  <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.25} /><stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="Patients" stroke="#2563EB" strokeWidth={2.5} fill="url(#gp)" />
                <Area type="monotone" dataKey="Appointments" stroke="#8B5CF6" strokeWidth={2.5} fill="url(#ga)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
