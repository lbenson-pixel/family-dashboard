import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { sendDbError } from '../errors';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM shopping_items ORDER BY is_bought, id'
    );
    res.json(rows);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.post('/', async (req, res) => {
  const { name, quantity } = req.body ?? {};
  if (typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO shopping_items (name, quantity) VALUES (?, ?)',
      [name.trim(), quantity ?? null]
    );
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM shopping_items WHERE id = ?', [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.put('/:id', async (req, res) => {
  const { name, quantity, is_bought } = req.body ?? {};
  if (typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  const id = Number(req.params.id);
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE shopping_items SET name = ?, quantity = ?, is_bought = ? WHERE id = ?',
      [name.trim(), quantity ?? null, is_bought ? 1 : 0, id]
    );
    if (result.affectedRows === 0) { res.status(404).json({ error: 'Item not found' }); return; }
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM shopping_items WHERE id = ?', [id]
    );
    res.json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM shopping_items WHERE id = ?', [Number(req.params.id)]
    );
    if (result.affectedRows === 0) { res.status(404).json({ error: 'Item not found' }); return; }
    res.status(204).send();
  } catch (err) {
    sendDbError(res, err);
  }
});

export default router;