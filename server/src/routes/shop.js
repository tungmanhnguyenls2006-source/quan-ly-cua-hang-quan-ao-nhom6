import { Router } from 'express';
import db from '../../database/db.js';
import { wrap, str, likeEscape, toInt } from '../utils.js';

// API công khai cho storefront: chỉ trả sản phẩm đang bán, chưa xóa mềm
const router = Router();

function attach(products) {
  if (!products.length) return [];
  const ids = products.map((p) => p.id);
  const vs = db.prepare(`SELECT product_id, size, color, color_hex, image_url, quantity_stock FROM product_variants WHERE product_id IN (${ids.map(() => '?').join(',')}) ORDER BY color, id`).all(...ids);
  const by = new Map();
  for (const v of vs) {
    if (!by.has(v.product_id)) by.set(v.product_id, new Map());
    const colors = by.get(v.product_id);
    if (!colors.has(v.color)) colors.set(v.color, { name: v.color, hex: v.color_hex, imageUrl: v.image_url || null, sizes: [] });
    colors.get(v.color).sizes.push({ size: v.size, inStock: v.quantity_stock > 0 });
  }
  return products.map((p) => {
    const colors = [...(by.get(p.id)?.values() || [])].map((c) => ({ ...c, inStock: c.sizes.some((s) => s.inStock) }));
    return {
      id: p.id, code: p.code, name: p.name, category: p.category, gender: p.gender, ageGroup: p.age_group, material: p.material,
      price: p.price, description: p.description, imageUrl: p.image_url, colors, inStock: colors.some((c) => c.inStock),
    };
  });
}

router.get('/products', wrap((req, res) => {
  const where = ["is_deleted = 0", "status = 'ACTIVE'"], args = [];
  if (str(req.query.gender)) {
    // Unisex xuất hiện khi lọc Nam hoặc Nữ.
    if (['MEN', 'WOMEN'].includes(str(req.query.gender))) {
      where.push("(gender = ? OR gender = 'UNISEX')"); args.push(str(req.query.gender));
    } else { where.push('gender = ?'); args.push(str(req.query.gender)); }
  }
  if (str(req.query.ageGroup)) { where.push('age_group = ?'); args.push(str(req.query.ageGroup)); }
  if (str(req.query.group)) { where.push('category IN (SELECT name FROM product_categories WHERE group_name = ?)'); args.push(str(req.query.group)); }
  if (str(req.query.category)) { where.push('category = ?'); args.push(str(req.query.category)); }
  if (str(req.query.q)) {
    where.push("(name LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\' OR code LIKE ? ESCAPE '\\')");
    const l = `%${likeEscape(str(req.query.q))}%`;
    args.push(l, l, l);
  }
  const sort = { 'price-asc': 'price ASC', 'price-desc': 'price DESC', new: 'id DESC' }[str(req.query.sort)] || 'id ASC';
  const limit = Math.min(toInt(req.query.limit) || 200, 200);
  const rows = db.prepare(`SELECT * FROM products WHERE ${where.join(' AND ')} ORDER BY ${sort} LIMIT ?`).all(...args, limit);
  res.json({ items: attach(rows) });
}));

router.get('/products/:code', wrap((req, res) => {
  const p = db.prepare("SELECT * FROM products WHERE code = ? AND is_deleted = 0 AND status = 'ACTIVE'").get(req.params.code);
  if (!p) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  res.json({ product: attach([p])[0] });
}));

router.get('/categories', wrap((req, res) => {
  const gender = str(req.query.gender), age = str(req.query.ageGroup);
  const conditions = ["is_deleted = 0", "status = 'ACTIVE'"], args = [];
  if (gender) {
    conditions.push(['MEN', 'WOMEN'].includes(gender) ? "(gender = ? OR gender = 'UNISEX')" : 'gender = ?'); args.push(gender);
  }
  if (age) { conditions.push('age_group = ?'); args.push(age); }
  res.json({ items: db.prepare(`SELECT category AS name, COALESCE((SELECT group_name FROM product_categories WHERE name = products.category), 'Khác') AS groupName, COUNT(*) AS count FROM products WHERE ${conditions.join(' AND ')} GROUP BY category ORDER BY category`).all(...args) });
}));

export default router;
