import 'dotenv/config';
import fs from 'fs';
import { createPool } from 'mysql2/promise';

export const pool = createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: ['DATE'],
  ssl: process.env.DB_CA_PATH
    ? { ca: fs.readFileSync(process.env.DB_CA_PATH) }
    : undefined,
});