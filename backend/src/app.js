import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(','), credentials: true }));
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

// Brute-force protection on login / register
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: { message: 'Too many attempts, try again later' } }));
app.use('/api/auth/register', rateLimit({ windowMs: 60 * 60 * 1000, max: 30, message: { message: 'Too many attempts, try again later' } }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'MediMate API' }));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
