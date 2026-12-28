// Nạp bản sao lưu NDJSON vào CSDL ĐÃ chạy migration (chỉ dùng cho CSDL cô lập). Chạy từ backend/: BACKUP_DIR=... TARGET_URL=postgresql://localhost... node ../docs/release/ops/logical-restore.mjs
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire(process.cwd() + '/'); const { Client } = require('pg');
const dir = process.env.BACKUP_DIR; const man = JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
const host = new URL(process.env.TARGET_URL).hostname;
if (host !== 'localhost' && host !== '127.0.0.1') { console.error('Từ chối: chỉ nạp vào PostgreSQL localhost (CSDL cô lập).'); process.exit(1); }
const c = new Client({connectionString: process.env.TARGET_URL}); await c.connect();
await c.query('BEGIN'); await c.query("SET LOCAL session_replication_role='replica'");
const order = ['users','auth_tokens','groups','group_members','invitation_links','fixed_events','recurring_rules','tasks','reminders','schedule_proposals','study_slots','kanban_cards','meeting_proposals','meeting_invitations','imported_files','notifications'];
for (const t of order) {
  const f = path.join(dir, t + '.ndjson'); if (!fs.existsSync(f)) continue;
  const lines = fs.readFileSync(f,'utf8').split('\n').filter(Boolean);
  for (const l of lines) await c.query(`INSERT INTO ${t} SELECT * FROM jsonb_populate_record(NULL::${t}, $1::jsonb)`, [l]);
}
await c.query('COMMIT');
let ok = true; const out = {};
for (const [t, v] of Object.entries(man.tables)) { if (t==='pgmigrations') continue;
  const r = await c.query(`SELECT count(*)::int n FROM ${t}`); out[t]=[v.rows, r.rows[0].n]; if (v.rows!==r.rows[0].n) ok=false; }
const mg = await c.query('SELECT name FROM pgmigrations ORDER BY id DESC LIMIT 1');
console.log(JSON.stringify({ok, lastMigration: mg.rows[0].name, counts: out}));
await c.end();
