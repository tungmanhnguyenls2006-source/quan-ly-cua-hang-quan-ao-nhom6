import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_DIR = __dirname;
export const DB_FILE = process.env.DB_FILE || path.join(DB_DIR, 'noeliq.db');

const read = (f) => fs.readFileSync(path.join(DB_DIR, f), 'utf8');

export function openDb(file = DB_FILE) {
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(read('schema.sql'));
  const hasUsers = db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0;
  if (!hasUsers) {
    db.exec(read('seed.sql'));
    console.log('[db] Đã nạp dữ liệu mẫu từ seed.sql');
  }
  // Nâng cấp dữ liệu cũ: bổ sung ảnh riêng cho từng màu sản phẩm.
  const variantCols = db.prepare('PRAGMA table_info(product_variants)').all();
  if (!variantCols.some((c) => c.name === 'image_url')) {
    db.exec('ALTER TABLE product_variants ADD COLUMN image_url TEXT');
  }
  // Nâng cấp dữ liệu cũ: KIDS/BABY trước đây nằm chung cột gender.
  const cols = db.prepare('PRAGMA table_info(products)').all();
  if (!cols.some((c) => c.name === 'age_group')) {
    db.transaction(() => {
      db.exec("ALTER TABLE products ADD COLUMN age_group TEXT NOT NULL DEFAULT 'ADULT' CHECK (age_group IN ('ADULT','KIDS','BABY'))");
      db.exec("UPDATE products SET age_group = CASE gender WHEN 'KIDS' THEN 'KIDS' WHEN 'BABY' THEN 'BABY' ELSE 'ADULT' END, gender = CASE WHEN gender IN ('KIDS','BABY') THEN 'UNISEX' ELSE gender END");
    })();
  }
  return db;
}

const db = openDb();
export default db;
