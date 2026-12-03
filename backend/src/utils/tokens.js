import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export const signAccess = (id) =>
  jwt.sign({ id }, process.env.JWT_ACCESS_SECRET, { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' });

export const signRefresh = (id) =>
  jwt.sign({ id, jti: crypto.randomUUID() }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
  });

export const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');
