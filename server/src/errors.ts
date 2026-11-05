import { Response } from 'express';

export function sendDbError(res: Response, err: unknown): void {
  const code = (err as { code?: string }).code;
  if (code === 'ER_NO_REFERENCED_ROW_2') {
    res.status(400).json({ error: 'Referenced family member does not exist' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Database error' });
}