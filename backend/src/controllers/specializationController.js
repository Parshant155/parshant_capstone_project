import Specialization from '../models/Specialization.js';
import Doctor from '../models/Doctor.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const list = asyncHandler(async (req, res) => {
  res.json({ data: await Specialization.find().sort('name') });
});

export const create = asyncHandler(async (req, res) => {
  const spec = await Specialization.create({ name: req.body.name, description: req.body.description });
  res.status(201).json({ data: spec });
});

export const update = asyncHandler(async (req, res) => {
  const spec = await Specialization.findByIdAndUpdate(
    req.params.id,
    { name: req.body.name, description: req.body.description },
    { new: true, runValidators: true }
  );
  if (!spec) throw new AppError('Specialization not found', 404);
  res.json({ data: spec });
});

export const remove = asyncHandler(async (req, res) => {
  if (await Doctor.exists({ specialization: req.params.id })) {
    throw new AppError('Cannot delete: doctors are using this specialization', 400);
  }
  const spec = await Specialization.findByIdAndDelete(req.params.id);
  if (!spec) throw new AppError('Specialization not found', 404);
  res.json({ message: 'Specialization deleted' });
});
