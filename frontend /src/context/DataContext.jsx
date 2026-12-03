import { createContext, useContext, useEffect, useState } from 'react';
import { buildSeed } from '../data/seed';
import { uid, todayStr, nextCode, calcInvoice, diffDays } from '../utils/helpers';

const Ctx = createContext(null);
export const useData = () => useContext(Ctx);
const KEY = 'hms_data_v1';
const PREFIX = { patients: ['PT', 1001], doctors: ['DR', 101], staff: ['ST', 501], medicines: ['MD', 301], invoices: ['INV', 2001], labTests: ['LB', 701] };

const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.patients) return s;
  } catch { /* ignore */ }
  return buildSeed();
};

export function DataProvider({ children }) {
  const [db, setDb] = useState(load);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(db)), [db]);

  // ---------- generic CRUD ----------
  const add = (col, item) => {
    const rec = { id: uid(col.slice(0, 3)), ...item };
    if (PREFIX[col] && !rec.code) rec.code = nextCode(PREFIX[col][0], db[col], PREFIX[col][1]);
    setDb((d) => ({ ...d, [col]: [rec, ...d[col]] }));
    return rec;
  };
  const update = (col, id, patch) => setDb((d) => ({ ...d, [col]: d[col].map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const remove = (col, id) => setDb((d) => ({ ...d, [col]: d[col].filter((x) => x.id !== id) }));
  const updateSettings = (patch) => setDb((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  const reset = () => setDb(buildSeed());
  const replaceAll = (data) => setDb(data);

  // ---------- patients ----------
  const deletePatient = (id) =>
    setDb((d) => ({
      ...d,
      patients: d.patients.filter((p) => p.id !== id),
      appointments: d.appointments.filter((a) => a.patientId !== id),
      labTests: d.labTests.filter((l) => l.patientId !== id),
      beds: d.beds.map((b) => (b.patientId === id ? { ...b, status: 'Available', patientId: null, admittedOn: null } : b)),
    }));
  const deleteDoctor = (id) => setDb((d) => ({ ...d, doctors: d.doctors.filter((x) => x.id !== id), appointments: d.appointments.filter((a) => a.doctorId !== id) }));

  // ---------- appointments ----------
  const bookAppointment = (a, ignoreId) => {
    const doctor = db.doctors.find((d) => d.id === a.doctorId);
    if (!doctor) return 'Select a doctor';
    if (doctor.status !== 'Available') return `${doctor.name} is on leave`;
    const clash = db.appointments.find((x) => x.id !== ignoreId && x.doctorId === a.doctorId && x.date === a.date && x.time === a.time && !['Cancelled'].includes(x.status));
    if (clash) return 'This doctor already has an appointment at that date & time';
    if (ignoreId) update('appointments', ignoreId, a);
    else add('appointments', { ...a, status: a.status || 'Scheduled' });
    return null;
  };

  // ---------- beds ----------
  const admitPatient = (bedId, patientId, note) => {
    if (!patientId) return 'Select a patient';
    if (db.beds.some((b) => b.patientId === patientId)) return 'This patient is already admitted to a bed';
    setDb((d) => ({
      ...d,
      beds: d.beds.map((b) => (b.id === bedId ? { ...b, status: 'Occupied', patientId, admittedOn: todayStr(), note } : b)),
      patients: d.patients.map((p) => (p.id === patientId ? { ...p, status: 'Admitted' } : p)),
    }));
    return null;
  };
  const dischargeBed = (bedId, createBill) => {
    const bed = db.beds.find((b) => b.id === bedId);
    const ward = db.wards.find((w) => w.id === bed.wardId);
    const days = Math.max(1, diffDays(bed.admittedOn, todayStr()));
    setDb((d) => {
      const next = {
        ...d,
        beds: d.beds.map((b) => (b.id === bedId ? { ...b, status: 'Available', patientId: null, admittedOn: null, note: '' } : b)),
        patients: d.patients.map((p) => (p.id === bed.patientId ? { ...p, status: 'Discharged' } : p)),
      };
      if (createBill) {
        const items = [{ desc: `${ward.name} – bed ${bed.number} (${days} day${days > 1 ? 's' : ''})`, qty: days, price: ward.rate }];
        next.invoices = [{ id: uid('inv'), code: nextCode('INV', d.invoices, 2001), patientId: bed.patientId, date: todayStr(), items, discount: 0, tax: 0, total: calcInvoice(items).total, status: 'Pending', method: '', paidOn: null }, ...d.invoices];
      }
      return next;
    });
    return days;
  };

  // ---------- billing ----------
  const saveInvoice = (inv) => {
    const total = calcInvoice(inv.items, inv.discount, inv.tax).total;
    if (inv.id) update('invoices', inv.id, { ...inv, total });
    else add('invoices', { ...inv, total });
  };
  const billLabTest = (labId) => {
    const l = db.labTests.find((x) => x.id === labId);
    add('invoices', { patientId: l.patientId, date: todayStr(), items: [{ desc: l.test, qty: 1, price: l.price }], discount: 0, tax: 0, total: l.price, status: 'Pending', method: '', paidOn: null });
    update('labTests', labId, { billed: true });
  };

  // ---------- pharmacy ----------
  const dispense = (patientId, items, addToBill) => {
    for (const it of items) {
      const m = db.medicines.find((x) => x.id === it.medicineId);
      if (!m) return 'Select a medicine for every row';
      if (it.qty < 1) return 'Quantity must be at least 1';
      if (m.stock < it.qty) return `Only ${m.stock} units of ${m.name} in stock`;
    }
    const lines = items.map((it) => {
      const m = db.medicines.find((x) => x.id === it.medicineId);
      return { medicineId: m.id, desc: m.name, qty: Number(it.qty), price: m.price };
    });
    const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
    setDb((d) => {
      const next = {
        ...d,
        medicines: d.medicines.map((m) => { const l = lines.find((x) => x.medicineId === m.id); return l ? { ...m, stock: m.stock - l.qty } : m; }),
        sales: [{ id: uid('sal'), patientId, date: todayStr(), items: lines, total }, ...d.sales],
      };
      if (addToBill) next.invoices = [{ id: uid('inv'), code: nextCode('INV', d.invoices, 2001), patientId, date: todayStr(), items: lines.map(({ desc, qty, price }) => ({ desc, qty, price })), discount: 0, tax: 0, total, status: 'Pending', method: '', paidOn: null }, ...d.invoices];
      return next;
    });
    return null;
  };

  const value = { db, add, update, remove, updateSettings, reset, replaceAll, deletePatient, deleteDoctor, bookAppointment, admitPatient, dischargeBed, saveInvoice, billLabTest, dispense };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
