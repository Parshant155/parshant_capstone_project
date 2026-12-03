import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Doctor, { defaultSchedule } from '../models/Doctor.js';
import Specialization from '../models/Specialization.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { signAccess, signRefresh, hashToken } from '../utils/tokens.js';
import { notifyAdmins } from '../services/notificationService.js';
import { sendEmail } from '../services/emailService.js';

// user + (for doctors) a small summary of the doctor profile
export async function userPayload(user) {
  const obj = user.toJSON();
  if (user.role === 'doctor') {
    const d = await Doctor.findOne({ user: user._id }).select('verificationStatus');
    obj.doctor = d ? { _id: d._id, verificationStatus: d.verificationStatus } : null;
  }
  return obj;
}

async function issueTokens(user) {
  const accessToken = signAccess(user._id);
  const refreshToken = signRefresh(user._id);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });
  return { accessToken, refreshToken };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'patient', phone, specialization } = req.body;
  // Admins can never be created through public registration
  if (!['patient', 'doctor'].includes(role)) throw new AppError('Role must be patient or doctor', 400);
  if (await User.findOne({ email: email.toLowerCase() })) throw new AppError('Email is already registered', 409);

  let spec;
  if (role === 'doctor') {
    spec = await Specialization.findById(specialization);
    if (!spec) throw new AppError('Please select a valid specialization', 400);
  }

  const user = await User.create({ name, email, password, role, phone });
  if (role === 'doctor') {
    try {
      await Doctor.create({ user: user._id, specialization: spec._id, schedule: defaultSchedule() });
    } catch (err) {
      await User.findByIdAndDelete(user._id);
      throw err;
    }
    notifyAdmins('New doctor verification request', `Dr. ${name} registered and is waiting for approval.`, 'verification');
  }

  sendEmail(user.email, 'Welcome to MediMate', `Hi ${name}, your ${role} account has been created.${role === 'doctor' ? ' An admin will verify your profile shortly.' : ''}`);
  const tokens = await issueTokens(user);
  res.status(201).json({ user: await userPayload(user), ...tokens });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +refreshTokenHash');
  if (!user || !(await user.comparePassword(password))) throw new AppError('Invalid email or password', 401);
  if (!user.isActive) throw new AppError('Your account has been deactivated. Contact support.', 403);
  const tokens = await issueTokens(user);
  res.json({ user: await userPayload(user), ...tokens });
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new AppError('Refresh token required', 401);
  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  const user = await User.findById(decoded.id).select('+refreshTokenHash');
  if (!user || !user.isActive || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw new AppError('Session expired, please log in again', 401);
  }
  res.json(await issueTokens(user)); // rotation: old refresh token stops working
});

export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $unset: { refreshTokenHash: 1 } });
  res.json({ message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ data: await userPayload(req.user) });
});
