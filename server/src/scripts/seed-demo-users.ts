import 'dotenv/config';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import { hashPassword } from '../password';

// Edit these to match your family members' names. .test addresses can never be real emails.
const DEMO_USERS = [
  { email: 'alex@family.test', role: 'parent', member: 'Alex' },
  { email: 'sam@family.test', role: 'child', member: 'Sam' },
];

async function main(): Promise<void> {
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 10) {
    console.error('Set DEMO_PASSWORD in .env (10+ characters).');
    process.exit(1);
  }
  const hash = await hashPassword(password);

  for (const u of DEMO_USERS) {
    const [members] = await pool.execute<RowDataPacket[]>(
      'SELECT id FROM family_members WHERE name = ?',
      [u.member]
    );
    const memberId = members[0]?.id ?? null;
    await pool.execute(
      `INSERT INTO users (email, password_hash, role, member_id) VALUES (?, ?, ?, ?) AS new
       ON DUPLICATE KEY UPDATE password_hash = new.password_hash, role = new.role, member_id = new.member_id`,
      [u.email, hash, u.role, memberId]
    );
    console.log(`${u.role.padEnd(6)} ${u.email}${memberId ? '' : '  (no matching family member name)'}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());