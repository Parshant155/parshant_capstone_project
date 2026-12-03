import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendEmail } from './emailService.js';

// Creates an in-app notification and (optionally) sends an email
export async function notify(userId, title, message, type = 'general', { email = false } = {}) {
  try {
    await Notification.create({ user: userId, title, message, type });
    if (email) {
      const user = await User.findById(userId).select('email');
      if (user) sendEmail(user.email, title, message);
    }
  } catch (err) {
    console.error('Notify error:', err.message);
  }
}

export async function notifyAdmins(title, message, type = 'general') {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await Promise.all(admins.map((a) => notify(a._id, title, message, type)));
}
