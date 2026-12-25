import { Router } from 'express';
import db from '../../database/db.js';
import { HttpError, wrap, str, fail, toInt, GENDERS, AGE_GROUPS, likeEscape } from '../utils.js';
import { authenticate, requirePerm } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

export const mapProduct = (p) => ({
  id: p.id, code: p.code, name: p.name, category: p.category, gender: p.gender, ageGroup: p.age_group, material: p.material,
  price: p.price, description: p.description, imageUrl: p.image_url, status: p.status,
  isDeleted: !!p.is_deleted, deletedAt: p.deleted_at, createdAt: p.created_at, updatedAt: p.updated_at,
  ...(p.total_stock !== undefined ? { totalStock: p.total_stock, variantCount: p.variant_count } : {}),
});
export const mapVariant = (v) => ({
  id: v.id, productId: v.product_id, size: v.size, color: v.color, colorHex: v.color_hex, imageUrl: v.image_url || null,
  quantityIn: v.quantity_in, quantityOut: v.quantity_out, quantityStock: v.quantity_stock,
  ...(v.txn_count !== undefined ? { txnCount: v.txn_count } : {}),
});

const VARIANT_SELECT = `SELECT v.*, (SELECT COUNT(*) FROM inventory_transactions t WHERE t.variant_id = v.id) AS txn_count FROM product_variants v`;

function validateVariantInput(b, errors = {}, prefix = '') {
  const size = str(b.size), color = str(b.color), hex = str(b.colorHex || '#CCCCCC');
  if (!size) errors[prefix + 'size'] = 'Vui lòng nhập Size';
  else if (!/^[A-Za-z0-9./ -]{1,10}$/.test(size)) errors[prefix + 'size'] = 'Size tối đa 10 ký tự (chữ, số)';
  if (!color) errors[prefix + 'color'] = 'Vui lòng nhập màu sắc';
  else if (color.length > 30) errors[prefix + 'color'] = 'Tên màu tối đa 30 ký tự';
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) errors[prefix + 'colorHex'] = 'Mã màu phải có dạng #RRGGBB';
  const imageUrl = str(b.imageUrl);
  const uploadedImage = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(imageUrl) && imageUrl.length <= 800000;
  const imageLink = /^(https?:\/\/|\/)[^\s]+$/i.test(imageUrl) && imageUrl.length <= 2000;
  if (imageUrl && !uploadedImage && !imageLink) errors[prefix + 'imageUrl'] = 'Ảnh không hợp lệ hoặc quá lớn';
  return { size: size.toUpperCase(), color, colorHex: hex.toUpperCase(), imageUrl: imageUrl || null };
}

function validateProduct(b, { isCreate }) {
  const errors = {};
  const out = {};
  if (isCreate) {
    out.code = str(b.code).toUpperCase();
    if (!out.code) errors.code = 'Vui lòng nhập mã sản phẩm';
    else if (!/^[A-Z0-9_-]{3,30}$/.test(out.code)) errors.code = 'Mã sản phẩm 3-30 ký tự: chữ, số, gạch ngang/gạch dưới';
  }
  out.name = str(b.name);
  if (!out.name) errors.name = 'Vui lòng nhập tên sản phẩm';
  else if (out.name.length > 150) errors.name = 'Tên sản phẩm tối đa 150 ký tự';
  out.category = str(b.category);
  if (!out.category) errors.category = 'Vui lòng chọn danh mục';
  else if (out.category.length > 60) errors.category = 'Danh mục tối đa 60 ký tự';
  out.gender = str(b.gender) || 'UNISEX';
  if (!GENDERS.includes(out.gender)) errors.gender = 'Giới tính không hợp lệ';
  out.ageGroup = str(b.ageGroup) || 'ADULT';
  if (!AGE_GROUPS.includes(out.ageGroup)) errors.ageGroup = 'Độ tuổi không hợp lệ';
  out.material = str(b.material);
  if (out.material.length > 80) errors.material = 'Chất liệu tối đa 80 ký tự';
  const price = toInt(b.price);
  if (b.price === undefined || b.price === null || b.price === '') errors.price = 'Vui lòng nhập giá';
  else if (Number.isNaN(price) || price < 0 || price > 1_000_000_000) errors.price = 'Giá phải là số nguyên VNĐ từ 0 đến 1.000.000.000';
  else out.price = price;
  out.description = str(b.description);
  if (out.description.length > 1000) errors.description = 'Mô tả tối đa 1000 ký tự';
  const img = str(b.imageUrl);
  const uploadedImage = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(img) && img.length <= 800000;
  const imageLink = /^(https?:\/\/|\/)[^\s]+$/i.test(img) && img.length <= 2000;
  if (img && !uploadedImage && !imageLink) errors.imageUrl = 'Ảnh không hợp lệ hoặc quá lớn';
  out.imageUrl = img || null;
  out.status = str(b.status) || 'ACTIVE';
  if (!['ACTIVE', 'INACTIVE'].includes(out.status)) errors.status = 'Trạng thái không hợp lệ';
  return { out, errors };
}

// So sánh không phân biệt hoa/thường theo Unicode (NOCASE của SQLite chỉ xử lý ASCII)
function variantExists(productId, size, color, exceptId = 0) {
  return db.prepare('SELECT size, color FROM product_variants WHERE product_id = ? AND id <> ?').all(productId, exceptId)
    .some((r) => r.size.toLowerCase() === size.toLowerCase() && r.color.toLowerCase() === color.toLowerCase());
}

function getProductOr404(id) {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!p) throw new HttpError(404, 'Không tìm thấy sản phẩm');
  return p;
}
const getEditable = (id) => {
  const p = getProductOr404(id);
  if (p.is_deleted) throw new HttpError(409, 'Sản phẩm đã bị xóa. Hãy khôi phục trước khi chỉnh sửa');
  return p;
};

// Metadata cho bộ lọc (US-07)
router.get('/meta', requirePerm('PRODUCT_VIEW', 'STOCK_IN', 'STOCK_OUT', 'INVENTORY_VIEW', 'PRODUCT_MANAGE'), wrap((_req, res) => {
  const col = (sql) => db.prepare(sql).all().map((r) => r.v);
  res.json({
    categories: col('SELECT name v FROM product_categories ORDER BY name'),
    categoryGroups: db.prepare('SELECT name, group_name AS groupName FROM product_categories ORDER BY name').all(),
    materials: col("SELECT DISTINCT material v FROM products WHERE is_deleted = 0 AND material <> '' ORDER BY material"),
    sizes: col('SELECT DISTINCT v.size v FROM product_variants v JOIN products p ON p.id = v.product_id WHERE p.is_deleted = 0 ORDER BY v.size'),
    colors: col('SELECT DISTINCT v.color v FROM product_variants v JOIN products p ON p.id = v.product_id WHERE p.is_deleted = 0 ORDER BY v.color'),
    // Các tổ hợp thực tế để bộ lọc liên kết không đưa ra lựa chọn không tồn tại.
    facets: db.prepare(`SELECT p.category, p.material, p.status, p.price, p.name, p.code,
      v.size, v.color FROM products p LEFT JOIN product_variants v ON v.product_id = p.id
      WHERE p.is_deleted = 0`).all(),
    genders: GENDERS, ageGroups: AGE_GROUPS,
  });
}));

// Thêm danh mục vào một trong năm nhóm sản phẩm.
router.post('/categories', requirePerm('PRODUCT_MANAGE'), wrap((req, res) => {
  const name = str(req.body?.name), groupName = str(req.body?.groupName);
  if (!name || name.length > 60) throw new HttpError(400, 'Tên danh mục cần từ 1 đến 60 ký tự');
  if (!['Áo', 'Quần', 'Váy', 'Đồ ngủ', 'Khác'].includes(groupName)) throw new HttpError(400, 'Nhóm sản phẩm không hợp lệ');
  const existing = db.prepare('SELECT name, group_name AS groupName FROM product_categories').all()
    .find((c) => c.name.toLocaleLowerCase('vi') === name.toLocaleLowerCase('vi'));
  if (existing) throw new HttpError(409, 'Danh mục đã tồn tại');
  db.prepare('INSERT INTO product_categories (name, group_name) VALUES (?, ?)').run(name, groupName);
  res.status(201).json({ category: { name, groupName } });
}));

// US-05, 06, 07, 12: danh sách + tìm kiếm + lọc (deleted=true -> thùng rác)
router.get('/', requirePerm('PRODUCT_VIEW'), wrap((req, res) => {
  const { q, category, material, size, color, status, gender, ageGroup, group } = req.query;
  const showDeleted = req.query.deleted === 'true';
  if (showDeleted && !req.perms.includes('PRODUCT_MANAGE')) throw new HttpError(403, 'Bạn không có quyền xem sản phẩm đã xóa');
  const where = ['p.is_deleted = ?'], args = [showDeleted ? 1 : 0];
  if (str(q)) {
    where.push("(p.name LIKE ? ESCAPE '\\' OR p.code LIKE ? ESCAPE '\\')");
    const like = `%${likeEscape(str(q))}%`;
    args.push(like, like);
  }
  if (str(group)) { where.push('p.category IN (SELECT name FROM product_categories WHERE group_name = ?)'); args.push(str(group)); }
  if (str(category)) { where.push('p.category = ?'); args.push(str(category)); }
  if (str(material)) { where.push('p.material = ?'); args.push(str(material)); }
  if (str(gender)) { where.push('p.gender = ?'); args.push(str(gender)); }
  if (str(ageGroup)) { where.push('p.age_group = ?'); args.push(str(ageGroup)); }
  if (str(status)) {
    if (!['ACTIVE', 'INACTIVE'].includes(str(status))) throw new HttpError(400, 'Trạng thái lọc không hợp lệ');
    where.push('p.status = ?'); args.push(str(status));
  }
  if (str(size) || str(color)) {
    const variant = ['x.product_id = p.id'];
    if (str(size)) { variant.push('x.size = ?'); args.push(str(size)); }
    if (str(color)) { variant.push('x.color = ?'); args.push(str(color)); }
    where.push(`EXISTS (SELECT 1 FROM product_variants x WHERE ${variant.join(' AND ')})`);
  }
  const minP = req.query.minPrice === undefined || req.query.minPrice === '' ? null : toInt(req.query.minPrice);
  const maxP = req.query.maxPrice === undefined || req.query.maxPrice === '' ? null : toInt(req.query.maxPrice);
  if (Number.isNaN(minP) || Number.isNaN(maxP)) throw new HttpError(400, 'Khoảng giá không hợp lệ');
  if (minP !== null && maxP !== null && minP > maxP) throw new HttpError(400, 'Giá tối thiểu không được lớn hơn giá tối đa');
  if (minP !== null) { where.push('p.price >= ?'); args.push(minP); }
  if (maxP !== null) { where.push('p.price <= ?'); args.push(maxP); }

  const rows = db.prepare(`
    SELECT p.*, COALESCE(SUM(v.quantity_stock), 0) AS total_stock, COUNT(v.id) AS variant_count
    FROM products p LEFT JOIN product_variants v ON v.product_id = p.id
    WHERE ${where.join(' AND ')}
    GROUP BY p.id ORDER BY p.id DESC`).all(...args);
  res.json({ items: rows.map(mapProduct), total: rows.length });
}));

// Chi tiết + biến thể (US-09, 10)
router.get('/:id', requirePerm('PRODUCT_VIEW', 'STOCK_IN', 'STOCK_OUT', 'INVENTORY_VIEW'), wrap((req, res) => {
  const p = getProductOr404(req.params.id);
  if (p.is_deleted && !req.perms.includes('PRODUCT_MANAGE')) throw new HttpError(404, 'Không tìm thấy sản phẩm');
  const variants = db.prepare(`${VARIANT_SELECT} WHERE v.product_id = ? ORDER BY v.color, v.id`).all(p.id);
  const totalStock = variants.reduce((s, v) => s + v.quantity_stock, 0);
  res.json({ product: { ...mapProduct(p), totalStock, variantCount: variants.length }, variants: variants.map(mapVariant) });
}));

// US-08: Thêm sản phẩm
router.post('/', requirePerm('PRODUCT_MANAGE'), wrap((req, res) => {
  const { out, errors } = validateProduct(req.body || {}, { isCreate: true });
  const variantsIn = Array.isArray(req.body?.variants) ? req.body.variants : [];
  const variants = [];
  const seen = new Set();
  variantsIn.forEach((v, i) => {
    const vv = validateVariantInput(v || {}, errors, `variants.${i}.`);
    const key = `${vv.size}|${vv.color.toLowerCase()}`;
    if (seen.has(key)) errors[`variants.${i}.size`] = 'Trùng tổ hợp Size và màu sắc';
    seen.add(key);
    variants.push(vv);
  });
  if (!errors.code && db.prepare('SELECT 1 FROM products WHERE code = ?').get(out.code)) errors.code = 'Mã sản phẩm đã tồn tại';
  if (Object.keys(errors).length) fail(errors);

  const id = db.transaction(() => {
    db.prepare("INSERT OR IGNORE INTO product_categories (name, group_name) VALUES (?, 'Khác')").run(out.category);
    const r = db.prepare(`INSERT INTO products (code, name, category, gender, age_group, material, price, description, image_url, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(out.code, out.name, out.category, out.gender, out.ageGroup, out.material, out.price, out.description, out.imageUrl, out.status);
    for (const v of variants) {
      db.prepare('INSERT INTO product_variants (product_id, size, color, color_hex, image_url) VALUES (?, ?, ?, ?, ?)').run(r.lastInsertRowid, v.size, v.color, v.colorHex, v.imageUrl);
    }
    return r.lastInsertRowid;
  })();
  res.status(201).json({ product: mapProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(id)) });
}));

// US-09: Cập nhật sản phẩm (mã sản phẩm không được đổi)
router.put('/:id', requirePerm('PRODUCT_MANAGE'), wrap((req, res) => {
  const p = getEditable(req.params.id);
  const { out, errors } = validateProduct(req.body || {}, { isCreate: false });
  if (Object.keys(errors).length) fail(errors);
  db.prepare("INSERT OR IGNORE INTO product_categories (name, group_name) VALUES (?, 'Khác')").run(out.category);
  db.prepare(`UPDATE products SET name=?, category=?, gender=?, age_group=?, material=?, price=?, description=?, image_url=?, status=?, updated_at=datetime('now') WHERE id=?`)
    .run(out.name, out.category, out.gender, out.ageGroup, out.material, out.price, out.description, out.imageUrl, out.status, p.id);
  res.json({ product: mapProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(p.id)) });
}));

// US-11: Xóa mềm (yêu cầu confirm = true)
router.delete('/:id', requirePerm('PRODUCT_MANAGE'), wrap((req, res) => {
  const p = getEditable(req.params.id);
  if (req.body?.confirm !== true && req.query.confirm !== 'true') throw new HttpError(400, 'Cần xác nhận trước khi xóa sản phẩm');
  db.prepare("UPDATE products SET is_deleted = 1, deleted_at = datetime('now'), deleted_by = ?, updated_at = datetime('now') WHERE id = ?").run(req.user.id, p.id);
  res.json({ message: 'Đã chuyển sản phẩm vào danh sách đã xóa. Dữ liệu biến thể và lịch sử vẫn được giữ lại.' });
}));

// US-12: Khôi phục
router.post('/:id/restore', requirePerm('PRODUCT_MANAGE'), wrap((req, res) => {
  const p = getProductOr404(req.params.id);
  if (!p.is_deleted) throw new HttpError(409, 'Sản phẩm đang hoạt động');
  db.prepare("UPDATE products SET is_deleted = 0, deleted_at = NULL, deleted_by = NULL, updated_at = datetime('now') WHERE id = ?").run(p.id);
  res.json({ message: 'Đã khôi phục sản phẩm', product: mapProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(p.id)) });
}));

// US-10: Biến thể
router.post('/:id/variants', requirePerm('PRODUCT_MANAGE'), wrap((req, res) => {
  const p = getEditable(req.params.id);
  const errors = {};
  const v = validateVariantInput(req.body || {}, errors);
  if (Object.keys(errors).length) fail(errors);
  if (variantExists(p.id, v.size, v.color)) {
    throw new HttpError(409, 'Biến thể này (Size + màu sắc) đã tồn tại trong sản phẩm', { size: 'Trùng tổ hợp Size và màu sắc' });
  }
  const inheritedImage = v.imageUrl || db.prepare('SELECT image_url FROM product_variants WHERE product_id = ? AND color = ? AND image_url IS NOT NULL LIMIT 1').get(p.id, v.color)?.image_url || null;
  const r = db.prepare('INSERT INTO product_variants (product_id, size, color, color_hex, image_url) VALUES (?, ?, ?, ?, ?)').run(p.id, v.size, v.color, v.colorHex, inheritedImage);
  res.status(201).json({ variant: mapVariant(db.prepare(`${VARIANT_SELECT} WHERE v.id = ?`).get(r.lastInsertRowid)) });
}));

router.put('/:id/variants/:vid', requirePerm('PRODUCT_MANAGE'), wrap((req, res) => {
  const p = getEditable(req.params.id);
  const cur = db.prepare(`${VARIANT_SELECT} WHERE v.id = ? AND v.product_id = ?`).get(req.params.vid, p.id);
  if (!cur) throw new HttpError(404, 'Không tìm thấy biến thể');
  const errors = {};
  const v = validateVariantInput(req.body || {}, errors);
  if (Object.keys(errors).length) fail(errors);
  const identityChanged = v.size.toLowerCase() !== cur.size.toLowerCase() || v.color.toLowerCase() !== cur.color.toLowerCase();
  if (identityChanged && cur.txn_count > 0) {
    throw new HttpError(409, 'Biến thể đã phát sinh giao dịch kho nên không thể đổi Size/màu sắc (chỉ đổi được mã màu hiển thị)');
  }
  const dup = variantExists(p.id, v.size, v.color, cur.id);
  if (dup) throw new HttpError(409, 'Biến thể này (Size + màu sắc) đã tồn tại trong sản phẩm', { size: 'Trùng tổ hợp Size và màu sắc' });
  db.prepare("UPDATE product_variants SET size=?, color=?, color_hex=?, updated_at=datetime('now') WHERE id=?").run(v.size, v.color, v.colorHex, cur.id);
  if (v.imageUrl) db.prepare("UPDATE product_variants SET image_url=?, updated_at=datetime('now') WHERE product_id=? AND color=?").run(v.imageUrl, p.id, v.color);
  else if (cur.color.toLowerCase() !== v.color.toLowerCase()) {
    const inherited = db.prepare('SELECT image_url FROM product_variants WHERE product_id=? AND color=? AND image_url IS NOT NULL LIMIT 1').get(p.id, v.color)?.image_url || null;
    db.prepare('UPDATE product_variants SET image_url=? WHERE id=?').run(inherited, cur.id);
  }
  res.json({ variant: mapVariant(db.prepare(`${VARIANT_SELECT} WHERE v.id = ?`).get(cur.id)) });
}));

router.delete('/:id/variants/:vid', requirePerm('PRODUCT_MANAGE'), wrap((req, res) => {
  const p = getEditable(req.params.id);
  const cur = db.prepare(`${VARIANT_SELECT} WHERE v.id = ? AND v.product_id = ?`).get(req.params.vid, p.id);
  if (!cur) throw new HttpError(404, 'Không tìm thấy biến thể');
  if (cur.txn_count > 0) throw new HttpError(409, 'Biến thể đã có lịch sử nhập/xuất nên không thể xóa (để bảo toàn dữ liệu lịch sử)');
  db.prepare('DELETE FROM product_variants WHERE id = ?').run(cur.id);
  res.json({ message: 'Đã xóa biến thể' });
}));

export default router;
