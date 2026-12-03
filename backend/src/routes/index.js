import { Router } from 'express';
import { body, param } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect, authorize, withDoctorProfile } from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import * as auth from '../controllers/authController.js';
import * as users from '../controllers/userController.js';
import * as spec from '../controllers/specializationController.js';
import * as doctors from '../controllers/doctorController.js';
import * as appts from '../controllers/appointmentController.js';
import * as clinical from '../controllers/clinicalController.js';
import * as notif from '../controllers/notificationController.js';
import * as admin from '../controllers/adminController.js';

const r = Router();
const mongoId = (field, where = param) => where(field).isMongoId().withMessage(`Invalid ${field}`);
const pwd = (field) => body(field).isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  .matches(/[A-Za-z]/).withMessage('Password must contain a letter').matches(/\d/).withMessage('Password must contain a number');

// ---------- auth ----------
r.post('/auth/register', [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }),
  body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
  pwd('password'),
  body('role').optional().isIn(['patient', 'doctor']).withMessage('Role must be patient or doctor'),
  body('phone').optional({ checkFalsy: true }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Enter a valid phone number'),
  body('specialization').if(body('role').equals('doctor')).isMongoId().withMessage('Select a specialization'),
], validate, auth.register);
r.post('/auth/login', [body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(), body('password').notEmpty().withMessage('Password is required')], validate, auth.login);
r.post('/auth/refresh', auth.refresh);
r.post('/auth/logout', protect, auth.logout);
r.get('/auth/me', protect, auth.me);

// ---------- profile ----------
r.put('/users/profile', protect, [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('phone').optional({ checkFalsy: true }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Enter a valid phone number'),
  body('gender').optional().isIn(['male', 'female', 'other', '']).withMessage('Invalid gender'),
], validate, users.updateProfile);
r.put('/users/password', protect, [body('currentPassword').notEmpty().withMessage('Current password is required'), pwd('newPassword')], validate, users.changePassword);
r.post('/users/avatar', protect, upload.single('avatar'), users.uploadAvatar);

// ---------- specializations ----------
r.get('/specializations', spec.list);
const specRules = [body('name').trim().notEmpty().withMessage('Name is required')];
r.post('/specializations', protect, authorize('admin'), specRules, validate, spec.create);
r.put('/specializations/:id', protect, authorize('admin'), mongoId('id'), specRules, validate, spec.update);
r.delete('/specializations/:id', protect, authorize('admin'), mongoId('id'), validate, spec.remove);

// ---------- doctors (order matters: /me before /:id) ----------
r.get('/doctors', protect, doctors.listDoctors);
r.get('/doctors/me/profile', protect, authorize('doctor'), withDoctorProfile, doctors.myProfile);
r.put('/doctors/me/profile', protect, authorize('doctor'), withDoctorProfile, doctors.updateMyProfile);
r.get('/doctors/me/patients', protect, authorize('doctor'), withDoctorProfile, doctors.myPatients);
r.get('/doctors/:id', protect, mongoId('id'), validate, doctors.getDoctor);
r.get('/doctors/:id/slots', protect, mongoId('id'), validate, doctors.getSlots);

// ---------- appointments ----------
r.post('/appointments', protect, authorize('patient'), [
  mongoId('doctorId', body), body('date').notEmpty().withMessage('Date is required'), body('time').notEmpty().withMessage('Time is required'),
  body('reason').optional().isLength({ max: 500 }),
], validate, appts.createAppointment);
r.get('/appointments/mine', protect, authorize('patient'), appts.myAppointments);
r.get('/appointments/doctor', protect, authorize('doctor'), withDoctorProfile, appts.doctorAppointments);
r.patch('/appointments/:id/status', protect, authorize('patient', 'doctor'), mongoId('id'),
  body('status').isIn(['confirmed', 'rejected', 'completed', 'cancelled']).withMessage('Invalid status'), validate, appts.updateStatus);
r.put('/appointments/:id/diagnosis', protect, authorize('doctor'), withDoctorProfile, mongoId('id'),
  body('diagnosis').trim().notEmpty().withMessage('Diagnosis is required'), validate, appts.saveDiagnosis);

// ---------- prescriptions & records ----------
r.post('/prescriptions', protect, authorize('doctor'), withDoctorProfile, [
  mongoId('appointmentId', body), body('medicines').isArray({ min: 1 }).withMessage('Add at least one medicine'),
], validate, clinical.createPrescription);
r.get('/prescriptions/mine', protect, authorize('patient'), clinical.myPrescriptions);
r.get('/prescriptions/doctor', protect, authorize('doctor'), withDoctorProfile, clinical.doctorPrescriptions);
r.get('/records/mine', protect, authorize('patient'), clinical.myRecords);
r.get('/records/patient/:patientId', protect, authorize('doctor'), withDoctorProfile, mongoId('patientId'), validate, clinical.patientHistory);

// ---------- notifications ----------
r.get('/notifications', protect, notif.list);
r.patch('/notifications/read-all', protect, notif.markAllRead);
r.patch('/notifications/:id/read', protect, mongoId('id'), validate, notif.markRead);

// ---------- admin ----------
const adm = [protect, authorize('admin')];
r.get('/admin/stats', ...adm, admin.stats);
r.get('/admin/users', ...adm, admin.listUsers);
r.patch('/admin/users/:id/status', ...adm, mongoId('id'), validate, admin.setUserStatus);
r.delete('/admin/users/:id', ...adm, mongoId('id'), validate, admin.deleteUser);
r.get('/admin/doctors', ...adm, admin.listDoctors);
r.post('/admin/doctors', ...adm, [
  body('name').trim().notEmpty().withMessage('Name is required'), body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
  pwd('password'), mongoId('specialization', body),
], validate, admin.createDoctor);
r.put('/admin/doctors/:id', ...adm, mongoId('id'), validate, admin.updateDoctor);
r.delete('/admin/doctors/:id', ...adm, mongoId('id'), validate, admin.deleteDoctor);
r.patch('/admin/doctors/:id/verification', ...adm, mongoId('id'),
  body('status').isIn(['approved', 'rejected', 'pending']).withMessage('Invalid status'), validate, admin.verifyDoctor);
r.get('/admin/appointments', ...adm, admin.listAppointments);

export default r;
