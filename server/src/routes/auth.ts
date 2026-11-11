import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { requireAuth } from '../auth';
import { verifyPassword } from '../password';
import { sendDbError } from '../errors';

const router = Router();

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    res.status(400).json({ error: 'email and password are required' });
    return;
  }
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id, email, password_hash, role FROM users WHERE email = ?',
      [email.trim().toLowerCase()]
    );
    const user = rows[0];
    const matches = await verifyPassword(password, user ? user.password_hash : DUMMY_HASH);
    if (!user || !matches) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: (process.env.JWT_EXPIRES_IN ?? '8h') as jwt.SignOptions['expiresIn'] }
    );
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    sendDbError(res, err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;