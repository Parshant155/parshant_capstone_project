import mongoose from 'mongoose';

const scheduleSchema = new mongoose.Schema(
  {
    day: { type: Number, min: 0, max: 6, required: true }, // 0 = Sunday
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true },
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialization: { type: mongoose.Schema.Types.ObjectId, ref: 'Specialization', required: true },
    qualifications: [{ type: String, trim: true }],
    experience: { type: Number, min: 0, default: 0 },
    consultationFee: { type: Number, min: 0, default: 0 },
    location: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 1000, default: '' },
    slotDuration: { type: Number, enum: [15, 20, 30, 45, 60], default: 30 },
    schedule: { type: [scheduleSchema], default: [] },
    verificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  },
  { timestamps: true }
);

export const defaultSchedule = () =>
  [1, 2, 3, 4, 5].map((day) => ({ day, startTime: '09:00', endTime: '17:00' }));

export default mongoose.model('Doctor', doctorSchema);
