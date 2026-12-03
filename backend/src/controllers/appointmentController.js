import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import MedicalRecord from '../models/MedicalRecord.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getAvailableSlots } from '../utils/slots.js';
import { getPage, paginated, isDateStr, isTimeStr } from '../utils/helpers.js';
import { notify } from '../services/notificationService.js';

const populate = [
  { path: 'patient', select: 'name email phone avatar gender dob bloodGroup' },
  { path: 'doctor', populate: [{ path: 'user', select: 'name avatar' }, { path: 'specialization', select: 'name' }] },
];

// ---- booking ----
export const createAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, time, reason } = req.body;
  if (!isDateStr(date) || !isTimeStr(time)) throw new AppError('Valid date and time are required', 400);

  const doctor = await Doctor.findById(doctorId).populate('user', 'name isActive');
  // Only verified doctors can be booked
  if (!doctor || doctor.verificationStatus !== 'approved' || !doctor.user?.isActive) {
    throw new AppError('This doctor is not verified for bookings', 403);
  }

  const free = await getAvailableSlots(doctor, date);
  if (!free.includes(time)) throw new AppError('This time slot is no longer available', 409);

  let appt;
  try {
    appt = await Appointment.create({ patient: req.user._id, doctor: doctor._id, date, time, reason });
  } catch (err) {
    if (err.code === 11000) throw new AppError('This time slot was just booked by someone else', 409);
    throw err;
  }

  notify(doctor.user._id, 'New appointment request', `${req.user.name} requested ${date} at ${time}.`, 'appointment', { email: true });
  notify(req.user._id, 'Appointment requested', `Your request with Dr. ${doctor.user.name} for ${date} at ${time} is pending.`, 'appointment', { email: true });

  res.status(201).json({ data: await appt.populate(populate), message: 'Appointment requested' });
});

// ---- lists ----
export const myAppointments = asyncHandler(async (req, res) => {
  const filter = { patient: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const appts = await Appointment.find(filter).populate(populate).sort('-date -time').limit(200);
  res.json({ data: appts });
});

export const doctorAppointments = asyncHandler(async (req, res) => {
  const filter = { doctor: req.doctor._id };
  if (req.query.status) filter.status = req.query.status;
  const appts = await Appointment.find(filter).populate(populate).sort('-date -time').limit(300);
  res.json({ data: appts });
});

// ---- status updates ----
const TRANSITIONS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
};

export const updateStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const appt = await Appointment.findById(req.params.id).populate(populate);
  if (!appt) throw new AppError('Appointment not found', 404);

  const isPatient = req.user.role === 'patient';
  if (isPatient) {
    if (String(appt.patient._id) !== String(req.user._id)) throw new AppError('Not your appointment', 403);
    if (status !== 'cancelled') throw new AppError('Patients can only cancel appointments', 403);
  } else {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor || String(appt.doctor._id) !== String(doctor._id)) throw new AppError('Not your appointment', 403);
  }

  if (!TRANSITIONS[appt.status]?.includes(status)) {
    throw new AppError(`Cannot change an appointment from ${appt.status} to ${status}`, 400);
  }

  appt.status = status;
  if (note) appt.statusNote = note;
  await appt.save();

  const when = `${appt.date} at ${appt.time}`;
  const docName = `Dr. ${appt.doctor.user.name}`;
  if (isPatient) {
    notify(appt.doctor.user._id, 'Appointment cancelled', `${appt.patient.name} cancelled the appointment on ${when}.`, 'appointment', { email: true });
  } else {
    notify(appt.patient._id, `Appointment ${status}`, `Your appointment with ${docName} on ${when} was ${status}.${note ? ' Note: ' + note : ''}`, 'appointment', { email: true });
  }
  res.json({ data: appt, message: `Appointment ${status}` });
});

// ---- diagnosis (stored as a medical record) ----
export const saveDiagnosis = asyncHandler(async (req, res) => {
  const { diagnosis, notes } = req.body;
  const appt = await Appointment.findById(req.params.id);
  if (!appt) throw new AppError('Appointment not found', 404);
  if (String(appt.doctor) !== String(req.doctor._id)) throw new AppError('Not your appointment', 403);
  if (!['confirmed', 'completed'].includes(appt.status)) {
    throw new AppError('Diagnosis can only be added to confirmed or completed appointments', 400);
  }
  const record = await MedicalRecord.findOneAndUpdate(
    { appointment: appt._id },
    { patient: appt.patient, doctor: appt.doctor, diagnosis, notes },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  notify(appt.patient, 'Diagnosis added', 'Your doctor added a diagnosis to your medical records.', 'general');
  res.json({ data: record, message: 'Diagnosis saved' });
});
