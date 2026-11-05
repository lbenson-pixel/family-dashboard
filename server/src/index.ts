import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import choresRouter from './routes/chores';
import membersRouter from './routes/members';
import eventsRouter from './routes/events';
import shoppingRouter from './routes/shopping';
import notesRouter from './routes/notes';

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api/chores', choresRouter);
app.use('/api/family-members', membersRouter);
app.use('/api/events', eventsRouter);
app.use('/api/shopping-items', shoppingRouter);
app.use('/api/notes', notesRouter);

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`API listening on port ${port}`));