import { useState, useEffect, useRef, useMemo } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Home, Users, Stethoscope, CalendarDays, BedDouble, FlaskConical, Wallet, Pill, UserCog, BarChart3, Settings as SettingsIcon,
  Menu, Search, Bell, LogOut, ChevronDown, X, AlertTriangle, CalendarClock, Receipt,
} from 'lucide-react';
import Logo from './Logo';
import { Avatar } from './ui';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { todayStr, diffDays } from '../utils/helpers';

const NAV = [
  ['dashboard', '/dashboard', 'Dashboard', Home], ['patients', '/patients', 'Patients', Users], ['doctors', '/doctors', 'Doctors', Stethoscope],
  ['appointments', '/appointments', 'Appointments', CalendarDays], ['beds', '/beds', 'Beds & Wards', BedDouble], ['laboratory', '/laboratory', 'Laboratory', FlaskConical],
  ['billing', '/billing', 'Billing & Payments', Wallet], ['pharmacy', '/pharmacy', 'Pharmacy', Pill], ['staff', '/staff', 'Staff Management', UserCog],
  ['reports', '/reports', 'Reports & Analytics', BarChart3], ['settings', '/settings', 'Settings', SettingsIcon],
];

function useOutside(cb) {
  const ref = useRef();
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && cb();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  });
  return ref;
}

export default function Layout() {
  const { user, logout, can } = useAuth();
  const { db } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [q, setQ] = useState('');
  const [bell, setBell] = useState(false);
  const [menu, setMenu] = useState(false);
  const searchRef = useOutside(() => setQ(''));
  const bellRef = useOutside(() => setBell(false));
  const menuRef = useOutside(() => setMenu(false));

  useEffect(() => { setMobile(false); window.scrollTo(0, 0); }, [location.pathname]);

  // ---------- global search ----------
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out = [];
    if (can('patients')) db.patients.filter((p) => `${p.name} ${p.code} ${p.phone}`.toLowerCase().includes(s)).slice(0, 4).forEach((p) => out.push({ k: p.id, label: p.name, sub: `Patient • ${p.code}`, to: `/patients?q=${encodeURIComponent(p.name)}` }));
    if (can('doctors')) db.doctors.filter((d) => `${d.name} ${d.specialization}`.toLowerCase().includes(s)).slice(0, 3).forEach((d) => out.push({ k: d.id, label: d.name, sub: `Doctor • ${d.specialization}`, to: `/doctors?q=${encodeURIComponent(d.name)}` }));
    if (can('pharmacy')) db.medicines.filter((m) => m.name.toLowerCase().includes(s)).slice(0, 3).forEach((m) => out.push({ k: m.id, label: m.name, sub: `Medicine • ${m.stock} in stock`, to: `/pharmacy?q=${encodeURIComponent(m.name)}` }));
    return out;
  }, [q, db, user]);

  // ---------- notifications (derived from live data) ----------
  const alerts = useMemo(() => {
    const a = [];
    const t = todayStr();
    const low = db.medicines.filter((m) => m.stock <= m.reorderLevel).length;
    const exp = db.medicines.filter((m) => diffDays(t, m.expiry) <= 30).length;
    const pend = db.appointments.filter((x) => x.date === t && x.status === 'Pending').length;
    const unpaid = db.invoices.filter((i) => i.status === 'Pending').length;
    const full = db.wards.filter((w) => { const b = db.beds.filter((x) => x.wardId === w.id); return b.length && b.filter((x) => x.status === 'Occupied').length / b.length >= 0.9; });
    if (can('pharmacy') && low) a.push({ icon: AlertTriangle, text: `${low} medicine(s) are low on stock`, to: '/pharmacy' });
    if (can('pharmacy') && exp) a.push({ icon: AlertTriangle, text: `${exp} medicine(s) expired or expiring within 30 days`, to: '/pharmacy' });
    if (can('appointments') && pend) a.push({ icon: CalendarClock, text: `${pend} appointment(s) pending confirmation today`, to: '/appointments' });
    if (can('billing') && unpaid) a.push({ icon: Receipt, text: `${unpaid} invoice(s) awaiting payment`, to: '/billing' });
    full.forEach((w) => can('beds') && a.push({ icon: AlertTriangle, text: `${w.name} is almost full`, to: '/beds' }));
    return a;
  }, [db, user]);

  const items = NAV.filter(([k]) => can(k));
  const w = collapsed ? 'lg:w-[84px]' : 'lg:w-64';
  const pad = collapsed ? 'lg:pl-[84px]' : 'lg:pl-64';

  return (
    <div className="min-h-screen">
      {mobile && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setMobile(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-100 bg-white transition-all duration-300 ${w} ${mobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className={`flex h-[72px] items-center justify-between px-5 ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}>
          <Logo small={collapsed} />
          <button className="lg:hidden" onClick={() => setMobile(false)}><X size={20} /></button>
        </div>
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-2">
          {items.map(([k, to, label, Icon]) => (
            <NavLink key={k} to={to} title={label}
              className={({ isActive }) => `flex items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-semibold transition ${collapsed ? 'lg:justify-center lg:px-0' : ''} ${isActive ? 'bg-blue-600 text-white shadow-md shadow-blue-200' : 'text-slate-600 hover:bg-blue-50 hover:text-blue-600'}`}>
              <Icon size={20} className="shrink-0" />
              <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
            </NavLink>
          ))}
        </nav>
        {!collapsed && (
          <div className="m-4 hidden rounded-2xl bg-blue-50 p-4 lg:block">
            <p className="text-sm font-semibold leading-snug text-slate-700">Medical Care<br />Better Tomorrow</p>
            <svg viewBox="0 0 120 30" className="mt-2 w-full" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="0,16 30,16 38,16 44,4 52,28 58,10 64,16 120,16" />
            </svg>
          </div>
        )}
      </aside>

      <div className={`transition-all duration-300 ${pad}`}>
        <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-slate-100 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="icon-btn" onClick={() => (window.innerWidth >= 1024 ? setCollapsed(!collapsed) : setMobile(true))} aria-label="Menu"><Menu size={22} /></button>

          <div ref={searchRef} className="relative hidden max-w-xl flex-1 sm:block">
            <Search size={18} className="absolute left-4 top-3 text-slate-400" />
            <input className="input rounded-2xl bg-slate-50 pl-11" placeholder="Search patients, doctors, medicines..." value={q} onChange={(e) => setQ(e.target.value)} />
            {q.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-14 z-50 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl">
                {results.length === 0 && <p className="px-4 py-6 text-center text-sm text-slate-500">No results for “{q}”</p>}
                {results.map((r) => (
                  <button key={r.k} className="block w-full px-4 py-3 text-left hover:bg-blue-50" onClick={() => { navigate(r.to); setQ(''); }}>
                    <p className="text-sm font-semibold">{r.label}</p><p className="text-xs text-slate-500">{r.sub}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div ref={bellRef} className="relative">
              <button className="icon-btn relative" onClick={() => setBell(!bell)} aria-label="Notifications">
                <Bell size={22} />
                {alerts.length > 0 && <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{alerts.length}</span>}
              </button>
              {bell && (
                <div className="absolute right-0 top-12 z-50 w-80 max-w-[88vw] overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl">
                  <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold">Notifications</p>
                  {alerts.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-500">You're all caught up 🎉</p>}
                  {alerts.map((a, i) => (
                    <button key={i} onClick={() => { navigate(a.to); setBell(false); }} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-blue-50">
                      <a.icon size={18} className="mt-0.5 shrink-0 text-orange-500" /><span className="text-sm">{a.text}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div ref={menuRef} className="relative">
              <button className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 hover:bg-slate-50" onClick={() => setMenu(!menu)}>
                <Avatar name={user.name} size="h-10 w-10 text-sm" />
                <div className="hidden text-left leading-tight sm:block"><p className="text-sm font-bold">{user.role}</p><p className="max-w-[110px] truncate text-xs text-slate-500">{user.name}</p></div>
                <ChevronDown size={16} className="hidden text-slate-400 sm:block" />
              </button>
              {menu && (
                <div className="absolute right-0 top-14 z-50 w-52 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl">
                  <div className="border-b border-slate-100 px-4 py-3"><p className="truncate text-sm font-bold">{user.name}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
                  <button className="flex w-full items-center gap-2 px-4 py-3 text-sm hover:bg-blue-50" onClick={() => { navigate('/settings'); setMenu(false); }}><SettingsIcon size={16} /> Settings</button>
                  <button className="flex w-full items-center gap-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50" onClick={() => { logout(); navigate('/login'); }}><LogOut size={16} /> Logout</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
