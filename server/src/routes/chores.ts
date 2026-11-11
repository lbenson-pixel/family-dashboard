import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { requireRole } from '../auth';
import { sendDbError } from '../errors';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM chores ORDER BY due_date, id'
    );
    res.json(rows);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.post('/', requireRole('parent'), async (req, res) => {
  const { title, assigned_to, due_date } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ error: 'title is required' });
    return;
  }
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO chores (title, assigned_to, due_date) VALUES (?, ?, ?)',
      [title.trim(), assigned_to ?? null, due_date ?? null]
    );
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM chores WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const isChild = req.user?.role !== 'parent';
  try {
    let result: ResultSetHeader;

    if (isChild) {
      // Children may only change the done flag. Any other field in the body is ignored.
      const { is_done } = req.body ?? {};
      if (typeof is_done !== 'boolean') {
        res.status(400).json({ error: 'is_done (true or false) is required' });
        return;
      }
      [result] = await pool.execute<ResultSetHeader>(
        'UPDATE chores SET is_done = ? WHERE id = ?',
        [is_done ? 1 : 0, id]
      );
    } else {
      const { title, assigned_to, due_date, is_done } = req.body ?? {};
      if (typeof title !== 'string' || !title.trim()) {
        res.status(400).json({ error: 'title is required' });
        return;
      }
      [result] = await pool.execute<ResultSetHeader>(
        'UPDATE chores SET title = ?, assigned_to = ?, due_date = ?, is_done = ? WHERE id = ?',
        [title.trim(), assigned_to ?? null, due_date ?? null, is_done ? 1 : 0, id]
      );
    }

    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Chore not found' });
      return;
    }
    const [rows] = await pool.execute<RowDataPacket[]>('SELECT * FROM chores WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.delete('/:id', requireRole('parent'), async (req, res) => {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM chores WHERE id = ?',
      [Number(req.params.id)]
    );
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Chore not found' });
      return;
    }
    res.status(204).send();
  } catch (err) {
    sendDbError(res, err);
  }
});

export default router;