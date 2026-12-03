import { createContext, useContext, useEffect, useState } from 'react';
import { uid } from '../utils/helpers';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const USERS = 'hms_users';
const SESSION = 'hms_session';

// Which sidebar pages each role may open
export const ACCESS = {
  Admin: ['dashboard', 'patients', 'doctors', 'appointments', 'beds', 'laboratory', 'billing', 'pharmacy', 'staff', 'reports', 'settings'],
  Doctor: ['dashboard', 'patients', 'appointments', 'beds', 'laboratory', 'settings'],
  Nurse: ['dashboard', 'patients', 'appointments', 'beds', 'laboratory', 'settings'],
  Receptionist: ['dashboard', 'patients', 'doctors', 'appointments', 'beds', 'billing', 'settings'],
  Pharmacist: ['dashboard', 'patients', 'pharmacy', 'settings'],
  Accountant: ['dashboard', 'billing', 'reports', 'settings'],
};

async function hash(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return btoa(text); // fallback when crypto.subtle is unavailable (non-secure context)
  }
}

const readUsers = () => { try { return JSON.parse(localStorage.getItem(USERS)) || []; } catch { return []; } };
const strip = ({ passwordHash, ...u }) => u;

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    (async () => {
      let users = readUsers();
      if (!users.find((u) => u.email === 'admin@medimate.com')) {
        users = [{ id: 'usr_admin', name: 'Admin', email: 'admin@medimate.com', phone: '9876543210', role: 'Admin', passwordHash: await hash('admin123') }, ...users];
        localStorage.setItem(USERS, JSON.stringify(users));
      }
      const sid = localStorage.getItem(SESSION);
      const u = users.find((x) => x.id === sid);
      if (u) setUser(strip(u));
      setReady(true);
    })();
  }, []);

  const start = (u) => { localStorage.setItem(SESSION, u.id); setUser(strip(u)); return strip(u); };

  const login = async (email, password) => {
    const u = readUsers().find((x) => x.email === email.trim().toLowerCase());
    if (!u || u.passwordHash !== (await hash(password))) throw new Error('Invalid email or password');
    return start(u);
  };

  const register = async ({ name, email, phone, role, password }) => {
    const users = readUsers();
    const mail = email.trim().toLowerCase();
    if (users.some((u) => u.email === mail)) throw new Error('This email is already registered');
    const u = { id: uid('usr'), name: name.trim(), email: mail, phone, role, passwordHash: await hash(password) };
    localStorage.setItem(USERS, JSON.stringify([...users, u]));
    return start(u);
  };

  const logout = () => { localStorage.removeItem(SESSION); setUser(null); };

  const updateProfile = (patch) => {
    const users = readUsers().map((u) => (u.id === user.id ? { ...u, ...patch } : u));
    localStorage.setItem(USERS, JSON.stringify(users));
    setUser((u) => ({ ...u, ...patch }));
  };

  const changePassword = async (oldPw, newPw) => {
    const users = readUsers();
    const me = users.find((u) => u.id === user.id);
    if (me.passwordHash !== (await hash(oldPw))) throw new Error('Current password is incorrect');
    me.passwordHash = await hash(newPw);
    localStorage.setItem(USERS, JSON.stringify(users));
  };

  const can = (page) => !!user && ACCESS[user.role]?.includes(page);

  return <Ctx.Provider value={{ user, ready, login, register, logout, updateProfile, changePassword, can }}>{children}</Ctx.Provider>;
}
