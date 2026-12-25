// Xóa file DB và nạp lại schema.sql + seed.sql
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = process.env.DB_FILE || path.join(path.dirname(fileURLToPath(import.meta.url)), 'noeliq.db');
for (const f of [file, file + '-wal', file + '-shm']) {
  try { fs.rmSync(f); } catch { /* ignore */ }
}
const { default: db } = await import('./db.js');
console.log('Đã reset database:', db.prepare('SELECT COUNT(*) n FROM products').get().n, 'sản phẩm');
