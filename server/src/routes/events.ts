import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { requireRole } from '../auth';
import { sendDbError } from '../errors';

const router = Router();

function validate(body: any): string | null {
  if (typeof body?.title !== 'string' || !body.title.trim()) return 'title is required';
  if (typeof body?.starts_at !== 'string' || !body.starts_at.trim()) {
    return 'starts_at is required (e.g. 2026-11-10 18:00:00)';
  }
  return null;
}

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM events ORDER BY starts_at');
    res.json(rows);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.post('/', requireRole('parent'), async (req, res) => {
  const problem = validate(req.body);
  if (problem) { res.status(400).json({ error: problem }); return; }
  const { title, starts_at, ends_at, location, created_by } = req.body;
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO events (title, starts_at, ends_at, location, created_by) VALUES (?, ?, ?, ?, ?)',
      [title.trim(), starts_at, ends_at ?? null, location ?? null, created_by ?? null]
    );
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM events WHERE id = ?', [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.put('/:id', requireRole('parent'), async (req, res) => {
  const problem = validate(req.body);
  if (problem) { res.status(400).json({ error: problem }); return; }
  const { title, starts_at, ends_at, location, created_by } = req.body;
  const id = Number(req.params.id);
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE events SET title = ?, starts_at = ?, ends_at = ?, location = ?, created_by = ? WHERE id = ?',
      [title.trim(), starts_at, ends_at ?? null, location ?? null, created_by ?? null, id]
    );
    if (result.affectedRows === 0) { res.status(404).json({ error: 'Event not found' }); return; }
    const [rows] = await pool.execute<RowDataPacket[]>('SELECT * FROM events WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.delete('/:id', requireRole('parent'), async (req, res) => {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM events WHERE id = ?', [Number(req.params.id)]
    );
    if (result.affectedRows === 0) { res.status(404).json({ error: 'Event not found' }); return; }
    res.status(204).send();
  } catch (err) {
    sendDbError(res, err);
  }
});

export default router;