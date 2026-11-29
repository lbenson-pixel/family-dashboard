import 'dotenv/config';
import fs from 'fs';
import { PoolOptions, createPool } from 'mysql2/promise';

function sslOptions(): PoolOptions['ssl'] {
  if (process.env.DB_CA) {
    return { ca: process.env.DB_CA.replace(/\\n/g, '\n') };
  }
  if (process.env.DB_CA_PATH) {
    return { ca: fs.readFileSync(process.env.DB_CA_PATH) };
  }
  if (process.env.DB_SSL === 'true') {
    return { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  }
  return undefined;
}

export const pool = createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  ssl: sslOptions(),
});