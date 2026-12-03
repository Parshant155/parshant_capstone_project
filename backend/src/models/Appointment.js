import mongoose from 'mongoose';

export const ACTIVE_STATUSES = ['pending', 'confirmed', 'completed'];

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    time: { type: String, required: true }, // HH:mm
    reason: { type: String, trim: true, maxlength: 500, default: '' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'],
      default: 'pending',
    },
    statusNote: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

// Database-level protection against double booking: one active appointment per doctor/date/time
appointmentSchema.index(
  { doctor: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ACTIVE_STATUSES } } }
);
appointmentSchema.index({ patient: 1, date: -1 });

export default mongoose.model('Appointment', appointmentSchema);
