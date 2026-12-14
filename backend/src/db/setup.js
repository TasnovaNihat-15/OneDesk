// First-time setup. Safe to run again: it never drops anything.
//   npm run db:setup        (creates the schema if missing, migrates, seeds)
// Works with any DB_NAME, so it also fits a hosted database (db:init does not).
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mysql from 'mysql2/promise';

const name = process.env.DB_NAME;

if (!name) {
    console.error('DB_NAME is not set.');
    process.exit(1);
}

const connection = (database) => mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database,
    multipleStatements: true,
});

// Create the database if it is missing. A hosted database usually exists already
// and may not allow CREATE DATABASE, so a failure here is only a warning.
const root = await connection(undefined);
try {
    await root.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4`);
} catch (err) {
    console.warn(`Could not create database "${name}" (${err.code}). Assuming it exists.`);
} finally {
    await root.end();
}

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(here, '../../../db/schema.sql');

const conn = await connection(name);
try {
    const [found] = await conn.query(
        "SELECT 1 FROM information_schema.tables WHERE table_schema = ? AND table_name = 'users'",
        [name],
    );

    if (found.length) {
        console.log('Tables already exist: schema skipped.');
    } else {
        // schema.sql also creates and selects the "onedesk" database and drops tables.
        // Those lines are removed here, so the target database name is never hard-coded.
        const sql = (await readFile(schemaPath, 'utf8'))
            .split(/\r?\n/)
            .filter((line) => !/^\s*(DROP TABLE IF EXISTS|CREATE DATABASE|USE\s+\w+)/i.test(line))
            .join('\n');

        await conn.query(sql);
        console.log(`Schema created in "${name}".`);
    }
} finally {
    await conn.end();
}

// Adds anything an older database is missing. Does nothing on a fresh one.
await import('./migrate.js');