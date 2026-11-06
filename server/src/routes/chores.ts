import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db';

const router = Router();

// get
router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM chores ORDER BY due_date, id'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// create
router.post('/', async (req, res) => {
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
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// update
router.put('/:id', async (req, res) => {
  const { title, assigned_to, due_date, is_done } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ error: 'title is required' });
    return;
  }
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE chores SET title = ?, assigned_to = ?, due_date = ?, is_done = ? WHERE id = ?',
      [title.trim(), assigned_to ?? null, due_date ?? null, is_done ? 1 : 0, Number(req.params.id)]
    );
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Chore not found' });
      return;
    }
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM chores WHERE id = ?',
      [Number(req.params.id)]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// delete
router.delete('/:id', async (req, res) => {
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
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
