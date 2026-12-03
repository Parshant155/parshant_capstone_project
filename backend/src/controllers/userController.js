import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { uploadImage } from '../services/cloudinaryService.js';
import { userPayload } from './authController.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone', 'gender', 'dob', 'address', 'bloodGroup'];
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) req.user[f] = req.body[f] === '' && f === 'dob' ? undefined : req.body[f];
  });
  await req.user.save();
  res.json({ data: await userPayload(req.user), message: 'Profile updated' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) throw new AppError('Current password is incorrect', 400);
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password changed successfully' });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please choose an image', 400);
  const result = await uploadImage(req.file.buffer);
  req.user.avatar = result.secure_url;
  await req.user.save();
  res.json({ data: await userPayload(req.user), message: 'Profile picture updated' });
});
