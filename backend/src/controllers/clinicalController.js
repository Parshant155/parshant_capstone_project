import Prescription from '../models/Prescription.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Appointment from '../models/Appointment.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { notify } from '../services/notificationService.js';

const docPop = { path: 'doctor', populate: [{ path: 'user', select: 'name' }, { path: 'specialization', select: 'name' }] };

// ---- prescriptions ----
export const createPrescription = asyncHandler(async (req, res) => {
  const { appointmentId, diagnosis, medicines, notes } = req.body;
  const appt = await Appointment.findById(appointmentId);
  if (!appt) throw new AppError('Appointment not found', 404);
  if (String(appt.doctor) !== String(req.doctor._id)) throw new AppError('Not your appointment', 403);
  if (!['confirmed', 'completed'].includes(appt.status)) {
    throw new AppError('Prescriptions can only be created for confirmed or completed appointments', 400);
  }
  const clean = (medicines || []).filter((m) => m.name && m.name.trim());
  const rx = await Prescription.create({
    appointment: appt._id, doctor: appt.doctor, patient: appt.patient, diagnosis, medicines: clean, notes,
  });
  notify(appt.patient, 'New prescription', 'Your doctor created a digital prescription for you.', 'prescription', { email: true });
  res.status(201).json({ data: rx, message: 'Prescription created' });
});

export const myPrescriptions = asyncHandler(async (req, res) => {
  const data = await Prescription.find({ patient: req.user._id })
    .populate(docPop).populate('appointment', 'date time').sort('-createdAt');
  res.json({ data });
});

export const doctorPrescriptions = asyncHandler(async (req, res) => {
  const data = await Prescription.find({ doctor: req.doctor._id })
    .populate('patient', 'name email').populate('appointment', 'date time').sort('-createdAt').limit(200);
  res.json({ data });
});

// ---- medical records ----
export const myRecords = asyncHandler(async (req, res) => {
  const data = await MedicalRecord.find({ patient: req.user._id })
    .populate(docPop).populate('appointment', 'date time reason').sort('-createdAt');
  res.json({ data });
});

// A doctor may view the history of patients who have booked them
export const patientHistory = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  if (!(await Appointment.exists({ doctor: req.doctor._id, patient: patientId }))) {
    throw new AppError('You have no appointments with this patient', 403);
  }
  const [records, prescriptions] = await Promise.all([
    MedicalRecord.find({ patient: patientId }).populate(docPop).populate('appointment', 'date time').sort('-createdAt'),
    Prescription.find({ patient: patientId }).populate(docPop).populate('appointment', 'date time').sort('-createdAt'),
  ]);
  res.json({ data: { records, prescriptions } });
});
