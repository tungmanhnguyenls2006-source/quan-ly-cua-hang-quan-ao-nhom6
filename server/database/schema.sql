-- =====================================================================
-- NOELIQ - Database schema (SQLite dialect, written in standard SQL so
-- it can be ported easily to MySQL / SQL Server).
--   * Port notes: INTEGER PRIMARY KEY AUTOINCREMENT -> AUTO_INCREMENT / IDENTITY
--                 TEXT -> VARCHAR/NVARCHAR, datetime('now') -> CURRENT_TIMESTAMP / GETDATE()
-- 5 tables: users, password_resets, products, product_variants, inventory_transactions
-- =====================================================================
PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------
-- users: tai khoan Quan ly (ADMIN) va Nhan vien (STAFF)   [US-01..04, 17..20]
-- permissions: danh sach quyen phan cong cho STAFF, ngan cach bang dau phay
--   PRODUCT_VIEW, PRODUCT_MANAGE, STOCK_IN, STOCK_OUT, INVENTORY_VIEW
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  phone         TEXT    UNIQUE,
  full_name     TEXT    NOT NULL,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'STAFF' CHECK (role IN ('ADMIN', 'STAFF')),
  status        TEXT    NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'LOCKED')),
  permissions   TEXT    NOT NULL DEFAULT '',
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  CHECK (length(username) >= 4),
  CHECK (email LIKE '%_@_%._%')
);

-- ---------------------------------------------------------------------
-- password_resets: ma xac minh khoi phuc mat khau (co han, dung 1 lan)  [US-04]
-- Chi luu hash cua ma, khong luu ma goc.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_resets (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL,
  code_hash   TEXT    NOT NULL,
  channel     TEXT    NOT NULL CHECK (channel IN ('EMAIL', 'PHONE')),
  attempts    INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  expires_at  TEXT    NOT NULL,
  used_at     TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets (user_id);

-- ---------------------------------------------------------------------
-- products: san pham (xoa mem bang is_deleted/deleted_at)            [US-05..12]
-- status: ACTIVE = dang ban, INACTIVE = ngung ban
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  code         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  name         TEXT    NOT NULL,
  category     TEXT    NOT NULL,
  gender       TEXT    NOT NULL DEFAULT 'UNISEX' CHECK (gender IN ('WOMEN', 'MEN', 'KIDS', 'BABY', 'UNISEX')),
  material     TEXT    NOT NULL DEFAULT '',
  price        INTEGER NOT NULL CHECK (price >= 0),
  description  TEXT    NOT NULL DEFAULT '',
  image_url    TEXT,
  status       TEXT    NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  is_deleted   INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
  deleted_at   TEXT,
  deleted_by   INTEGER,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (deleted_by) REFERENCES users (id),
  CHECK ((is_deleted = 0 AND deleted_at IS NULL) OR (is_deleted = 1 AND deleted_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_products_deleted  ON products (is_deleted);
CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);

-- ---------------------------------------------------------------------
-- product_variants: bien the = to hop (size, mau) duy nhat trong 1 san pham [US-10, 15]
-- quantity_in / quantity_out / quantity_stock duoc cap nhat TRONG CUNG
-- transaction voi inventory_transactions. CHECK dam bao ton khong am.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_variants (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id     INTEGER NOT NULL,
  size           TEXT    NOT NULL COLLATE NOCASE,
  color          TEXT    NOT NULL COLLATE NOCASE,
  color_hex      TEXT    NOT NULL DEFAULT '#CCCCCC',
  image_url      TEXT,
  quantity_in    INTEGER NOT NULL DEFAULT 0 CHECK (quantity_in >= 0),
  quantity_out   INTEGER NOT NULL DEFAULT 0 CHECK (quantity_out >= 0),
  quantity_stock INTEGER NOT NULL DEFAULT 0 CHECK (quantity_stock >= 0),
  created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (product_id) REFERENCES products (id),
  UNIQUE (product_id, size, color),
  CHECK (quantity_stock = quantity_in - quantity_out)
);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants (product_id);

-- ---------------------------------------------------------------------
-- inventory_transactions: phieu nhap (IN) / xuat (OUT) theo bien the   [US-13, 14, 16]
-- Khong bao gio xoa / sua phieu -> lich su luon day du.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  code        TEXT    NOT NULL UNIQUE,
  type        TEXT    NOT NULL CHECK (type IN ('IN', 'OUT')),
  variant_id  INTEGER NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  txn_date    TEXT    NOT NULL,
  partner     TEXT    NOT NULL DEFAULT '',   -- nha cung cap (nhap) / noi nhan hoac ly do (xuat)
  note        TEXT    NOT NULL DEFAULT '',
  created_by  INTEGER,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (variant_id) REFERENCES product_variants (id),
  FOREIGN KEY (created_by) REFERENCES users (id)
);
CREATE INDEX IF NOT EXISTS idx_txn_variant ON inventory_transactions (variant_id);
CREATE INDEX IF NOT EXISTS idx_txn_date    ON inventory_transactions (txn_date);

-- Nhóm và danh mục sản phẩm (dùng chung cho form và bộ lọc)
CREATE TABLE IF NOT EXISTS product_categories (
  name TEXT PRIMARY KEY,
  group_name TEXT NOT NULL CHECK (group_name IN ('Áo', 'Quần', 'Váy', 'Đồ ngủ', 'Khác'))
);
INSERT OR IGNORE INTO product_categories (name, group_name) VALUES
('Áo khoác lông vũ','Áo'),('Áo len','Áo'),('Áo nỉ & hoodie','Áo'),('Áo Heattech','Áo'),
('Áo khoác fleece','Áo'),('Áo khoác gió','Áo'),('Áo sơ mi','Áo'),('Áo thun dài tay','Áo'),('Áo thun Giáng sinh','Áo'),
('Quần jeans','Quần'),('Quần kaki','Quần'),('Quần legging ấm','Quần'),('Váy len','Váy'),
('Đồ ngủ Giáng sinh','Đồ ngủ'),('Khăn quàng','Khác'),('Mũ len','Khác'),('Găng tay','Khác'),('Tất & vớ','Khác');
-- Giữ các danh mục đã nhập trước đó, chưa có nhóm thì xếp vào Khác.
INSERT OR IGNORE INTO product_categories (name, group_name) SELECT DISTINCT category, 'Khác' FROM products WHERE category <> '';
