import { Router } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { requireRole } from '../auth';
import { sendDbError } from '../errors';

const router = Router();
const COLOR = /^#[0-9A-Fa-f]{6}$/;
const DEFAULT_COLOR = '#4F8EF7';

function validate(body: any): string | null {
  if (typeof body?.name !== 'string' || !body.name.trim()) return 'name is required';
  if (body.color !== undefined && (typeof body.color !== 'string' || !COLOR.test(body.color))) {
    return 'color must look like #4F8EF7';
  }
  return null;
}

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM family_members ORDER BY name');
    res.json(rows);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.post('/', requireRole('parent'), async (req, res) => {
  const problem = validate(req.body);
  if (problem) { res.status(400).json({ error: problem }); return; }
  const { name, color } = req.body;
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO family_members (name, color) VALUES (?, ?)',
      [name.trim(), color ?? DEFAULT_COLOR]
    );
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM family_members WHERE id = ?', [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.put('/:id', requireRole('parent'), async (req, res) => {
  const problem = validate(req.body);
  if (problem) { res.status(400).json({ error: problem }); return; }
  const { name, color } = req.body;
  const id = Number(req.params.id);
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE family_members SET name = ?, color = ? WHERE id = ?',
      [name.trim(), color ?? DEFAULT_COLOR, id]
    );
    if (result.affectedRows === 0) { res.status(404).json({ error: 'Member not found' }); return; }
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM family_members WHERE id = ?', [id]
    );
    res.json(rows[0]);
  } catch (err) {
    sendDbError(res, err);
  }
});

router.delete('/:id', requireRole('parent'), async (req, res) => {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM family_members WHERE id = ?', [Number(req.params.id)]
    );
    if (result.affectedRows === 0) { res.status(404).json({ error: 'Member not found' }); return; }
    res.status(204).send();
  } catch (err) {
    sendDbError(res, err);
  }
});

export default router;