import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, CalendarCheck, BedDouble, Pill } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
        <div className="absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-white/10" />
        <div className="relative"><Logo dark /></div>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight">Complete hospital management, in one smart dashboard.</h2>
          <p className="mt-4 max-w-md text-blue-100">Patients, doctors, appointments, beds, billing, pharmacy and reports — everything your hospital needs.</p>
          <div className="mt-8 grid max-w-md grid-cols-2 gap-3">
            {[[CalendarCheck, 'Smart appointments'], [BedDouble, 'Live bed tracking'], [Pill, 'Pharmacy stock'], [ShieldCheck, 'Role-based access']].map(([I, t]) => (
              <div key={t} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold backdrop-blur"><I size={18} /> {t}</div>
            ))}
          </div>
        </div>
        <p className="relative text-sm text-blue-100">© {new Date().getFullYear()} MediMate. Medical Care, Better Tomorrow.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="mt-1 text-slate-500">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const { user, ready, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  if (ready && user) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(`Welcome back, ${u.name}!`);
      navigate('/dashboard', { replace: true });
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Welcome back 👋" subtitle="Log in to your MediMate hospital account.">
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div>
          <label className="label">Email</label>
          <div className="relative"><Mail size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
            <input type="email" className="input pl-10" placeholder="you@hospital.com" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        </div>
        <div>
          <label className="label">Password</label>
          <div className="relative"><Lock size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
            <input type={show ? 'text' : 'password'} className="input px-10" placeholder="••••••••" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" className="absolute right-3.5 top-3 text-slate-400" onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
        </div>
        <button className="btn btn-primary w-full py-3" disabled={busy}>{busy ? 'Signing in...' : 'Log in'}</button>
        <button type="button" className="btn btn-soft w-full" onClick={() => setForm({ email: 'admin@medimate.com', password: 'admin123' })}>Use demo admin account</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">New staff member? <Link to="/register" className="font-semibold text-blue-600 hover:underline">Create an account</Link></p>
    </AuthShell>
  );
}
