import crypto from 'crypto';
import bcrypt from 'bcryptjs';

function prehash(password: string): string {
  return crypto
    .createHmac('sha256', process.env.PASSWORD_PEPPER as string)
    .update(password)
    .digest('base64');
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(prehash(password), 12);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(prehash(password), hash);
}