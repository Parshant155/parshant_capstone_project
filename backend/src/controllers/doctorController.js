import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import Specialization from '../models/Specialization.js';
import Appointment from '../models/Appointment.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex, getPage, paginated, isDateStr, isTimeStr } from '../utils/helpers.js';
import { getAvailableSlots } from '../utils/slots.js';

export const doctorPopulate = [
  { path: 'user', select: 'name email phone avatar gender' },
  { path: 'specialization', select: 'name' },
];

// Public (logged-in) doctor search: only verified doctors with active accounts
export const listDoctors = asyncHandler(async (req, res) => {
  const { search, specialization, location } = req.query;
  const pg = getPage(req, 9);

  const userFilter = { role: 'doctor', isActive: true };
  if (search) userFilter.name = new RegExp(escapeRegex(search), 'i');
  const filter = { verificationStatus: 'approved' };

  if (search) {
    // match doctor name OR specialization name
    const specIds = await Specialization.find({ name: new RegExp(escapeRegex(search), 'i') }).distinct('_id');
    const nameUserIds = await User.find(userFilter).distinct('_id');
    filter.$or = [{ user: { $in: nameUserIds } }, { specialization: { $in: specIds } }];
    // also restrict by active users
    const activeIds = await User.find({ role: 'doctor', isActive: true }).distinct('_id');
    filter.user = { $in: activeIds };
  } else {
    filter.user = { $in: await User.find({ role: 'doctor', isActive: true }).distinct('_id') };
  }
  if (specialization) filter.specialization = specialization;
  if (location) filter.location = new RegExp(escapeRegex(location), 'i');

  const [doctors, total] = await Promise.all([
    Doctor.find(filter).populate(doctorPopulate).sort('-createdAt').skip(pg.skip).limit(pg.limit),
    Doctor.countDocuments(filter),
  ]);
  res.json(paginated(doctors, total, pg));
});

export const getDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate(doctorPopulate);
  if (!doctor || (doctor.verificationStatus !== 'approved' && req.user.role === 'patient')) {
    throw new AppError('Doctor not found', 404);
  }
  res.json({ data: doctor });
});

export const getSlots = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!isDateStr(date)) throw new AppError('Provide a valid date (YYYY-MM-DD)', 400);
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor || doctor.verificationStatus !== 'approved') throw new AppError('Doctor not found or not verified', 404);
  res.json({ data: await getAvailableSlots(doctor, date) });
});

// ---------- doctor's own profile ----------
export const myProfile = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.doctor._id).populate(doctorPopulate);
  res.json({ data: doctor });
});

export function validateSchedule(schedule) {
  if (!Array.isArray(schedule)) throw new AppError('Schedule must be a list', 400);
  schedule.forEach((s) => {
    if (!Number.isInteger(s.day) || s.day < 0 || s.day > 6) throw new AppError('Invalid day in schedule', 400);
    if (!isTimeStr(s.startTime) || !isTimeStr(s.endTime)) throw new AppError('Schedule times must be HH:mm', 400);
    if (s.startTime >= s.endTime) throw new AppError('Schedule end time must be after start time', 400);
  });
}

export function applyDoctorFields(doctor, body) {
  const { specialization, qualifications, experience, consultationFee, location, bio, slotDuration, schedule } = body;
  if (specialization) doctor.specialization = specialization;
  if (qualifications !== undefined) {
    doctor.qualifications = (Array.isArray(qualifications) ? qualifications : String(qualifications).split(','))
      .map((q) => q.trim())
      .filter(Boolean);
  }
  if (experience !== undefined) doctor.experience = Number(experience) || 0;
  if (consultationFee !== undefined) doctor.consultationFee = Number(consultationFee) || 0;
  if (location !== undefined) doctor.location = location;
  if (bio !== undefined) doctor.bio = bio;
  if (slotDuration !== undefined) doctor.slotDuration = Number(slotDuration);
  if (schedule !== undefined) {
    validateSchedule(schedule);
    doctor.schedule = schedule;
  }
}

export const updateMyProfile = asyncHandler(async (req, res) => {
  const doctor = req.doctor;
  if (req.body.specialization && !(await Specialization.exists({ _id: req.body.specialization }))) {
    throw new AppError('Invalid specialization', 400);
  }
  applyDoctorFields(doctor, req.body);
  await doctor.save();
  res.json({ data: await doctor.populate(doctorPopulate), message: 'Profile updated' });
});

// Patients who have booked this doctor
export const myPatients = asyncHandler(async (req, res) => {
  const rows = await Appointment.aggregate([
    { $match: { doctor: req.doctor._id } },
    { $group: { _id: '$patient', visits: { $sum: 1 }, lastVisit: { $max: '$date' } } },
    { $sort: { lastVisit: -1 } },
  ]);
  await User.populate(rows, { path: '_id', select: 'name email phone avatar gender bloodGroup' });
  res.json({ data: rows.filter((r) => r._id).map((r) => ({ patient: r._id, visits: r.visits, lastVisit: r.lastVisit })) });
});
