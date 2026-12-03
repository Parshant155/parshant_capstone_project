import Appointment, { ACTIVE_STATUSES } from '../models/Appointment.js';

const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// All slots a doctor works on a given date (YYYY-MM-DD), before removing booked ones
export function generateSlots(doctor, date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const dur = doctor.slotDuration || 30;
  const slots = new Set();
  doctor.schedule
    .filter((s) => s.day === day)
    .forEach((s) => {
      for (let m = toMin(s.startTime); m + dur <= toMin(s.endTime); m += dur) slots.add(toTime(m));
    });
  return [...slots].sort();
}

// Slots that are free: not booked and not in the past (server time)
export async function getAvailableSlots(doctor, date) {
  const all = generateSlots(doctor, date);
  const booked = await Appointment.find({ doctor: doctor._id, date, status: { $in: ACTIVE_STATUSES } }).select('time');
  const taken = new Set(booked.map((b) => b.time));
  const now = new Date();
  return all.filter((t) => !taken.has(t) && new Date(`${date}T${t}:00`) > now);
}
