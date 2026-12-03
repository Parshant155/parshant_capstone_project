import { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import { Save, Lock, Download, RotateCcw, Upload, Building2, UserCircle, Database } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, Tabs, Avatar, useConfirm } from '../components/ui';

export default function Settings() {
  const { db, updateSettings, reset, replaceAll } = useData();
  const { user, updateProfile, changePassword } = useAuth();
  const [tab, setTab] = useState('profile');
  const [p, setP] = useState({ name: user.name, phone: user.phone || '' });
  const [pw, setPw] = useState({ old: '', next: '' });
  const [h, setH] = useState(db.settings);
  const [ask, dialog] = useConfirm();
  const file = useRef();
  const isAdmin = user.role === 'Admin';

  const saveProfile = (e) => { e.preventDefault(); updateProfile(p); toast.success('Profile updated'); };
  const savePw = async (e) => {
    e.preventDefault();
    if (pw.next.length < 6) return toast.error('New password must be at least 6 characters');
    try { await changePassword(pw.old, pw.next); toast.success('Password changed'); setPw({ old: '', next: '' }); } catch (err) { toast.error(err.message); }
  };
  const saveHospital = (e) => { e.preventDefault(); updateSettings(h); toast.success('Hospital details saved'); };

  const backup = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
    a.download = `medimate-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  const restore = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { const data = JSON.parse(r.result); if (!data.patients || !data.doctors) throw new Error(); replaceAll(data); toast.success('Backup restored'); } catch { toast.error('Invalid backup file'); } };
    r.readAsText(f); e.target.value = '';
  };
  const doReset = async () => { if (await ask('Reset ALL hospital data to the demo data? This cannot be undone.', 'Reset')) { reset(); toast.success('Demo data restored'); } };

  const tabs = [['profile', 'My profile'], ...(isAdmin ? [['hospital', 'Hospital'], ['data', 'Data & backup']] : [])];

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your account and hospital preferences." />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'profile' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card flex flex-col items-center p-6 text-center"><Avatar name={user.name} size="h-24 w-24 text-3xl" /><p className="mt-3 text-lg font-bold">{user.name}</p><p className="text-sm text-slate-500">{user.role} • {user.email}</p></div>
          <div className="space-y-6 lg:col-span-2">
            <form onSubmit={saveProfile} className="card p-6"><h3 className="mb-4 flex items-center gap-2 font-bold"><UserCircle size={18} /> Personal information</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label">Name</label><input className="input" required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></div>
                <div><label className="label">Phone</label><input className="input" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} /></div>
                <div className="sm:col-span-2"><label className="label">Email (login)</label><input className="input bg-slate-50" disabled value={user.email} /></div>
              </div><button className="btn btn-primary mt-5"><Save size={16} /> Save changes</button></form>
            <form onSubmit={savePw} className="card p-6"><h3 className="mb-4 flex items-center gap-2 font-bold"><Lock size={18} /> Change password</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label">Current password</label><input type="password" className="input" required value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} /></div>
                <div><label className="label">New password</label><input type="password" className="input" required value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></div>
              </div><button className="btn btn-outline mt-5">Update password</button></form>
          </div>
        </div>
      )}
      {tab === 'hospital' && isAdmin && (
        <form onSubmit={saveHospital} className="card max-w-2xl p-6"><h3 className="mb-1 flex items-center gap-2 font-bold"><Building2 size={18} /> Hospital details</h3><p className="mb-4 text-sm text-slate-500">Shown on printed invoices.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label">Hospital name</label><input className="input" required value={h.name} onChange={(e) => setH({ ...h, name: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label">Address</label><input className="input" value={h.address} onChange={(e) => setH({ ...h, address: e.target.value })} /></div>
            <div><label className="label">Phone</label><input className="input" value={h.phone} onChange={(e) => setH({ ...h, phone: e.target.value })} /></div>
            <div><label className="label">Email</label><input type="email" className="input" value={h.email} onChange={(e) => setH({ ...h, email: e.target.value })} /></div>
          </div><button className="btn btn-primary mt-5"><Save size={16} /> Save</button></form>
      )}
      {tab === 'data' && isAdmin && (
        <div className="card max-w-2xl space-y-4 p-6"><h3 className="flex items-center gap-2 font-bold"><Database size={18} /> Data & backup</h3>
          <p className="text-sm text-slate-500">All data is stored in this browser (localStorage). Download a backup regularly.</p>
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-outline" onClick={backup}><Download size={16} /> Download backup</button>
            <button className="btn btn-outline" onClick={() => file.current.click()}><Upload size={16} /> Restore backup</button>
            <input ref={file} type="file" accept="application/json" hidden onChange={restore} />
            <button className="btn btn-danger" onClick={doReset}><RotateCcw size={16} /> Reset to demo data</button>
          </div>
        </div>
      )}
      {dialog}
    </>
  );
}
