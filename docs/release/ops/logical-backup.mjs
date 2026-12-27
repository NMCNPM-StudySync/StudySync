// Sao lưu logic CSDL (chỉ đọc). Chạy từ thư mục backend/: DIRECT_URL=... OUT_DIR=... node ../docs/release/ops/logical-backup.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/');
const { Client } = require('pg');

const url = process.env.DIRECT_URL;
const out = process.env.OUT_DIR;
if (!url || !out) { console.error('Thiếu DIRECT_URL hoặc OUT_DIR'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

const c = new Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
await c.connect();
await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
const host = new URL(url).hostname;
const user = new URL(url).username;
const startedAt = new Date().toISOString();
const tablesRes = await c.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
const tables = tablesRes.rows.map(r => r.tablename);
const manifest = { startedAt, host, dbUser: user, tables: {}, migrations: [] };
const mig = await c.query('SELECT name, run_on FROM public.pgmigrations ORDER BY id');
manifest.migrations = mig.rows.map(r => ({ name: r.name, run_on: r.run_on }));
for (const t of tables) {
  const q = await c.query(`SELECT to_jsonb(t) AS row FROM public."${t}" t`);
  const file = path.join(out, `${t}.ndjson`);
  const body = q.rows.map(r => JSON.stringify(r.row)).join('\n') + (q.rows.length ? '\n' : '');
  fs.writeFileSync(file, body);
  manifest.tables[t] = { rows: q.rows.length, sha256: crypto.createHash('sha256').update(body).digest('hex') };
}
await c.query('COMMIT');
await c.end();
manifest.finishedAt = new Date().toISOString();
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ host, dbUser: user, startedAt, finishedAt: manifest.finishedAt, lastMigration: manifest.migrations.at(-1)?.name, rows: Object.fromEntries(Object.entries(manifest.tables).map(([k,v])=>[k,v.rows])) }, null, 2));
