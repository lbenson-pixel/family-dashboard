import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { requireRole } from '../auth';
import { sendDbError } from '../errors';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM notes ORDER BY created_at DESC, id DESC'
    );
    res.json(rows);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.post('/', async (req, res) => {
  const { body } = req.body ?? {};
  if (typeof body !== 'string' || !body.trim()) {
    res.status(400).json({ error: 'body is required' });
    return;
  }
  try {
    // The author is the family member linked to the logged-in account, never taken from the request.
    const [users] = await pool.execute<RowDataPacket[]>(
      'SELECT member_id FROM users WHERE id = ?',
      [req.user?.userId ?? null]
    );
    const authorId = users[0]?.member_id ?? null;

    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO notes (body, author_id) VALUES (?, ?)',
      [body.trim(), authorId]
    );
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM notes WHERE id = ?', [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.put('/:id', requireRole('parent'), async (req, res) => {
  const { body } = req.body ?? {};
  if (typeof body !== 'string' || !body.trim()) {
    res.status(400).json({ error: 'body is required' });
    return;
  }
  const id = Number(req.params.id);
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE notes SET body = ? WHERE id = ?',
      [body.trim(), id]
    );
    if (result.affectedRows === 0) { res.status(404).json({ error: 'Note not found' }); return; }
    const [rows] = await pool.execute<RowDataPacket[]>('SELECT * FROM notes WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.delete('/:id', requireRole('parent'), async (req, res) => {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM notes WHERE id = ?', [Number(req.params.id)]
    );
    if (result.affectedRows === 0) { res.status(404).json({ error: 'Note not found' }); return; }
    res.status(204).send();
  } catch (err) {
    sendDbError(res, err);
  }
});

export default router;