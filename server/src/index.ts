import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { requireAuth } from './auth';
import authRouter from './routes/auth';
import choresRouter from './routes/chores';
import membersRouter from './routes/members';
import eventsRouter from './routes/events';
import shoppingRouter from './routes/shopping';
import notesRouter from './routes/notes';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set in .env and be at least 32 characters long');
}
if (!process.env.PASSWORD_PEPPER || process.env.PASSWORD_PEPPER.length < 32) {
  throw new Error('PASSWORD_PEPPER must be set in .env and be at least 32 characters long');
}

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }));
app.use('/api/auth', authRouter);

app.use('/api/chores', requireAuth, choresRouter);
app.use('/api/family-members', requireAuth, membersRouter);
app.use('/api/events', requireAuth, eventsRouter);
app.use('/api/shopping-items', requireAuth, shoppingRouter);
app.use('/api/notes', requireAuth, notesRouter);

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`API listening on port ${port}`));