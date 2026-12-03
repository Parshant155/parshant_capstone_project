// Protected admin seed:  npm run seed
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Specialization from '../models/Specialization.js';

const specs = [
  ['Cardiology', 'Heart and blood vessels'], ['Dermatology', 'Skin, hair and nails'], ['Neurology', 'Brain and nervous system'],
  ['Pediatrics', 'Child health'], ['Orthopedics', 'Bones and joints'], ['Gynecology', "Women's health"],
  ['General Medicine', 'Primary care'], ['ENT', 'Ear, nose and throat'], ['Psychiatry', 'Mental health'], ['Dentistry', 'Oral health'],
];

await connectDB();

for (const [name, description] of specs) {
  await Specialization.updateOne({ name }, { $setOnInsert: { name, description } }, { upsert: true });
}
console.log(`Specializations ready (${specs.length})`);

const { ADMIN_NAME = 'MediMate Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.log('ADMIN_EMAIL / ADMIN_PASSWORD not set – skipped admin creation');
} else if (await User.findOne({ email: ADMIN_EMAIL.toLowerCase() })) {
  console.log('Admin already exists');
} else {
  await User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });
  console.log(`Admin created: ${ADMIN_EMAIL}`);
}

await mongoose.disconnect();
