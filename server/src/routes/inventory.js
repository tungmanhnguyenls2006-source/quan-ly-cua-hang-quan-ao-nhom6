import { Router } from 'express';
import db from '../../database/db.js';
import { HttpError, wrap, str, fail, toInt, isValidDate, todayLocal, likeEscape } from '../utils.js';
import { authenticate, requirePerm } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// ---- US-15: Tồn kho theo biến thể + tổng theo sản phẩm -------------------
router.get('/stock', requirePerm('INVENTORY_VIEW', 'STOCK_IN', 'STOCK_OUT'), wrap((req, res) => {
  const where = ['p.is_deleted = 0'], args = [];
  const q = str(req.query.q);
  if (q) {
    where.push("(p.name LIKE ? ESCAPE '\\' OR p.code LIKE ? ESCAPE '\\')");
    args.push(`%${likeEscape(q)}%`, `%${likeEscape(q)}%`);
  }
  if (str(req.query.productId)) { where.push('p.id = ?'); args.push(toInt(req.query.productId)); }
  if (req.query.lowStock === 'true') where.push('v.quantity_stock <= 10');

  const items = db.prepare(`
    SELECT v.id AS variantId, v.product_id AS productId, p.code AS productCode, p.name AS productName,
           p.category, p.status AS productStatus, v.size, v.color, v.color_hex AS colorHex,
           v.quantity_in AS quantityIn, v.quantity_out AS quantityOut, v.quantity_stock AS quantityStock
    FROM product_variants v JOIN products p ON p.id = v.product_id
    WHERE ${where.join(' AND ')}
    ORDER BY p.name, v.color, v.size`).all(...args);

  // Tổng tồn sản phẩm = SUM tồn các biến thể (tính bằng SQL, không phải số lưu riêng)
  const products = db.prepare(`
    SELECT p.id AS productId, p.code AS productCode, p.name AS productName, p.category,
           COUNT(v.id) AS variantCount, COALESCE(SUM(v.quantity_in),0) AS quantityIn,
           COALESCE(SUM(v.quantity_out),0) AS quantityOut, COALESCE(SUM(v.quantity_stock),0) AS totalStock
    FROM products p JOIN product_variants v ON v.product_id = p.id
    WHERE ${where.join(' AND ')}
    GROUP BY p.id ORDER BY p.name`).all(...args);
  res.json({ items, products });
}));

// Danh sách biến thể để chọn khi lập phiếu (không cần quyền xem sản phẩm)
router.get('/variants', requirePerm('STOCK_IN', 'STOCK_OUT', 'INVENTORY_VIEW'), wrap((req, res) => {
  const items = db.prepare(`
    SELECT v.id AS variantId, p.id AS productId, p.code AS productCode, p.name AS productName,
           v.size, v.color, v.quantity_stock AS quantityStock
    FROM product_variants v JOIN products p ON p.id = v.product_id
    WHERE p.is_deleted = 0 ORDER BY p.name, v.color, v.size`).all();
  res.json({ items });
}));

// ---- US-13 / US-14: lập phiếu nhập / xuất trong SQL TRANSACTION -----------
function parseSlip(body, type) {
  const errors = {};
  const variantId = toInt(body.variantId);
  if (Number.isNaN(variantId)) errors.variantId = 'Vui lòng chọn sản phẩm và biến thể';
  const quantity = toInt(body.quantity);
  if (body.quantity === undefined || body.quantity === '' || body.quantity === null) errors.quantity = 'Vui lòng nhập số lượng';
  else if (Number.isNaN(quantity) || quantity <= 0) errors.quantity = 'Số lượng phải là số nguyên dương';
  else if (quantity > 1_000_000) errors.quantity = 'Số lượng tối đa 1.000.000 mỗi phiếu';
  const date = str(body.date) || todayLocal();
  if (!isValidDate(date)) errors.date = type === 'IN' ? 'Ngày nhập không hợp lệ (YYYY-MM-DD)' : 'Ngày xuất không hợp lệ (YYYY-MM-DD)';
  else if (date > todayLocal()) errors.date = 'Ngày không được ở tương lai';
  const partner = str(body.partner);
  if (partner.length > 120) errors.partner = 'Tối đa 120 ký tự';
  if (!partner) errors.partner = type === 'IN' ? 'Vui lòng nhập nhà cung cấp / nguồn nhập' : 'Vui lòng nhập nơi nhận hoặc lý do xuất';
  const note = str(body.note);
  if (note.length > 300) errors.note = 'Ghi chú tối đa 300 ký tự';
  if (Object.keys(errors).length) fail(errors);
  return { variantId, quantity, date, partner, note };
}

const createTxn = db.transaction((type, s, userId) => {
  const v = db.prepare(`SELECT v.*, p.is_deleted FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?`).get(s.variantId);
  if (!v) throw new HttpError(404, 'Không tìm thấy biến thể', { variantId: 'Biến thể không tồn tại' });
  if (v.is_deleted) throw new HttpError(409, 'Sản phẩm đã bị xóa, không thể lập phiếu', { variantId: 'Sản phẩm đã bị xóa' });

  let r;
  if (type === 'IN') {
    r = db.prepare("UPDATE product_variants SET quantity_in = quantity_in + ?, quantity_stock = quantity_stock + ?, updated_at = datetime('now') WHERE id = ?")
      .run(s.quantity, s.quantity, s.variantId);
  } else {
    // Điều kiện quantity_stock >= ? nằm trong chính câu UPDATE -> không thể xuất vượt tồn kể cả khi có yêu cầu đồng thời
    r = db.prepare("UPDATE product_variants SET quantity_out = quantity_out + ?, quantity_stock = quantity_stock - ?, updated_at = datetime('now') WHERE id = ? AND quantity_stock >= ?")
      .run(s.quantity, s.quantity, s.variantId, s.quantity);
  }
  if (r.changes !== 1) {
    const cur = db.prepare('SELECT quantity_stock FROM product_variants WHERE id = ?').get(s.variantId).quantity_stock;
    throw new HttpError(409, `Không đủ tồn kho để xuất. Tồn hiện tại: ${cur}, yêu cầu xuất: ${s.quantity}`, { quantity: `Tồn khả dụng chỉ còn ${cur}` });
  }
  const prefix = `${type === 'IN' ? 'PN' : 'PX'}-${s.date.replace(/-/g, '')}`;
  const n = db.prepare('SELECT COUNT(*) n FROM inventory_transactions WHERE code LIKE ?').get(`${prefix}-%`).n + 1;
  const code = `${prefix}-${String(n).padStart(3, '0')}`;
  const ins = db.prepare(`INSERT INTO inventory_transactions (code, type, variant_id, quantity, txn_date, partner, note, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(code, type, s.variantId, s.quantity, s.date, s.partner, s.note, userId);
  const stock = db.prepare('SELECT quantity_stock FROM product_variants WHERE id = ?').get(s.variantId).quantity_stock;
  return { id: ins.lastInsertRowid, code, type, variantId: s.variantId, quantity: s.quantity, date: s.date, quantityStock: stock };
});

router.post('/receipts', requirePerm('STOCK_IN'), wrap((req, res) => {
  const slip = createTxn('IN', parseSlip(req.body || {}, 'IN'), req.user.id);
  res.status(201).json({ message: 'Đã lập phiếu nhập kho', receipt: slip });
}));

router.post('/issues', requirePerm('STOCK_OUT'), wrap((req, res) => {
  const slip = createTxn('OUT', parseSlip(req.body || {}, 'OUT'), req.user.id);
  res.status(201).json({ message: 'Đã lập phiếu xuất kho', issue: slip });
}));

// ---- US-16: Lịch sử nhập - xuất ------------------------------------------
router.get('/transactions', requirePerm('INVENTORY_VIEW'), wrap((req, res) => {
  const where = ['1=1'], args = [];
  const { from, to, type, productId, variantId, q } = req.query;
  if (str(from)) { if (!isValidDate(str(from))) throw new HttpError(400, 'Ngày bắt đầu không hợp lệ'); where.push('t.txn_date >= ?'); args.push(str(from)); }
  if (str(to)) { if (!isValidDate(str(to))) throw new HttpError(400, 'Ngày kết thúc không hợp lệ'); where.push('t.txn_date <= ?'); args.push(str(to)); }
  if (str(from) && str(to) && str(from) > str(to)) throw new HttpError(400, 'Khoảng thời gian không hợp lệ: từ ngày phải trước đến ngày');
  if (str(type)) { if (!['IN', 'OUT'].includes(str(type))) throw new HttpError(400, 'Loại giao dịch không hợp lệ'); where.push('t.type = ?'); args.push(str(type)); }
  if (str(productId)) { where.push('p.id = ?'); args.push(toInt(productId)); }
  if (str(variantId)) { where.push('v.id = ?'); args.push(toInt(variantId)); }
  if (str(q)) {
    where.push("(t.code LIKE ? ESCAPE '\\' OR p.name LIKE ? ESCAPE '\\' OR p.code LIKE ? ESCAPE '\\')");
    const l = `%${likeEscape(str(q))}%`;
    args.push(l, l, l);
  }
  const limit = Math.min(Math.max(toInt(req.query.limit) || 100, 1), 500);
  const page = Math.max(toInt(req.query.page) || 1, 1);
  const base = `FROM inventory_transactions t
    JOIN product_variants v ON v.id = t.variant_id JOIN products p ON p.id = v.product_id
    LEFT JOIN users u ON u.id = t.created_by WHERE ${where.join(' AND ')}`;
  const total = db.prepare(`SELECT COUNT(*) n ${base}`).get(...args).n;
  const sums = db.prepare(`SELECT COALESCE(SUM(CASE WHEN t.type='IN' THEN t.quantity END),0) inQty, COALESCE(SUM(CASE WHEN t.type='OUT' THEN t.quantity END),0) outQty ${base}`).get(...args);
  const items = db.prepare(`
    SELECT t.id, t.code, t.type, t.quantity, t.txn_date AS date, t.created_at AS createdAt, t.partner, t.note,
           p.id AS productId, p.code AS productCode, p.name AS productName, p.is_deleted AS productDeleted,
           v.id AS variantId, v.size, v.color, v.color_hex AS colorHex,
           u.full_name AS createdByName, u.username AS createdByUsername
    ${base} ORDER BY t.txn_date DESC, t.id DESC LIMIT ? OFFSET ?`).all(...args, limit, (page - 1) * limit);
  res.json({ items, total, page, limit, totals: sums });
}));

export default router;
