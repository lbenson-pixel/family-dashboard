import 'dotenv/config';
import { pool } from '../db';
import { hashPassword } from '../password';

async function main(): Promise<void> {
  const [email, password] = process.argv.slice(2);
  if (!email || !password || password.length < 10) {
    console.error('Usage: npm run create-user -- <email> <password of 10+ characters>');
    process.exit(1);
  }
  const hash = await hashPassword(password);
  await pool.execute('INSERT INTO users (email, password_hash) VALUES (?, ?)', [
    email.trim().toLowerCase(),
    hash,
  ]);
  console.log(`Created user ${email}`);
}

main()
  .catch((err) => {
    console.error(err.code === 'ER_DUP_ENTRY' ? 'That email already exists' : err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());