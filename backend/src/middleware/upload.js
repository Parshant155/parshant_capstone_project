import multer from 'multer';
import AppError from '../utils/AppError.js';

export default multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    file.mimetype.startsWith('image/') ? cb(null, true) : cb(new AppError('Only image files are allowed', 400)),
});
