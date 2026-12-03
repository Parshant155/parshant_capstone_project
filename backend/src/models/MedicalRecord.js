import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true, unique: true },
    diagnosis: { type: String, required: [true, 'Diagnosis is required'], trim: true },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

schema.index({ patient: 1, createdAt: -1 });

export default mongoose.model('MedicalRecord', schema);
