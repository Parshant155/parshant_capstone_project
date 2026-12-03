import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { AuthShell } from './Login';
import { ROLES } from '../utils/helpers';

export default function Register() {
  const { user, ready, register } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', role: 'Receptionist', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  if (ready && user) return <Navigate to="/dashboard" replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.password.length < 6) return toast.error('Password must be at least 6 characters');
    if (f.password !== f.confirm) return toast.error('Passwords do not match');
    setBusy(true);
    try {
      const { confirm, ...data } = f;
      await register(data);
      toast.success('Account created!');
      navigate('/dashboard', { replace: true });
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Create your account" subtitle="Join MediMate and manage your hospital smarter.">
      <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label">Full name</label><input className="input" required value={f.name} onChange={set('name')} /></div>
        <div><label className="label">Email</label><input type="email" className="input" required value={f.email} onChange={set('email')} /></div>
        <div><label className="label">Phone</label><input className="input" required pattern="[0-9+\-\s]{7,15}" title="Enter a valid phone number" value={f.phone} onChange={set('phone')} /></div>
        <div className="sm:col-span-2">
          <label className="label">Role</label>
          <select className="input" value={f.role} onChange={set('role')}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
          <p className="mt-1 text-xs text-slate-500">Each role sees only the modules it needs (demo setup – no admin approval).</p>
        </div>
        <div><label className="label">Password</label><input type="password" className="input" required value={f.password} onChange={set('password')} /></div>
        <div><label className="label">Confirm password</label><input type="password" className="input" required value={f.confirm} onChange={set('confirm')} /></div>
        <button className="btn btn-primary py-3 sm:col-span-2" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">Already registered? <Link to="/login" className="font-semibold text-blue-600 hover:underline">Log in</Link></p>
    </AuthShell>
  );
}
