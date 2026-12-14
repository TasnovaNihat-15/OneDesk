// Applies db/schema.sql
//  The schema file creates and selects the `onedesk` database itself, so this connects without one.
// It drops and recreates every table, so it is for development only.
// Run with:  npm run db:init
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mysql from 'mysql2/promise';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run db:init in production: it drops every table.');
  process.exit(1);
}
if (process.env.DB_NAME && process.env.DB_NAME !== 'onedesk') {
  console.error(`schema.sql creates the database "onedesk" but .env has DB_NAME=${process.env.DB_NAME}. Set DB_NAME=onedesk.`);
  process.exit(1);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(here, '../../../db/schema.sql');
const sql = await readFile(schemaPath, 'utf8');

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  multipleStatements: true,
});

try {
  await conn.query(sql);
  console.log(`Schema applied from ${schemaPath}`);
} finally {
  await conn.end();
}