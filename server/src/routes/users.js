import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../../database/db.js';
import { HttpError, wrap, str, fail, passwordError, isEmail, canonPhone, isPhone, PERMISSIONS } from '../utils.js';
import { authenticate, requireRole, publicUser } from '../middleware/auth.js';

const router = Router();
// US-17..20: TOÀN BỘ nhóm route này chỉ dành cho Quản lý - kiểm tra ở backend
router.use(authenticate, requireRole('ADMIN'));

const view = (u) => ({
  ...publicUser(u),
  txnCount: db.prepare('SELECT COUNT(*) n FROM inventory_transactions WHERE created_by = ?').get(u.id).n,
});

function parsePerms(input, errors) {
  if (input === undefined) return null;
  if (!Array.isArray(input)) { errors.permissions = 'Danh sách quyền không hợp lệ'; return null; }
  const bad = input.filter((p) => !PERMISSIONS.includes(p));
  if (bad.length) { errors.permissions = `Quyền không hợp lệ: ${bad.join(', ')}`; return null; }
  return [...new Set(input)];
}

// US-17: danh sách
router.get('/', wrap((req, res) => {
  const q = str(req.query.q).toLowerCase();
  let items = db.prepare("SELECT * FROM users ORDER BY CASE role WHEN 'ADMIN' THEN 0 ELSE 1 END, id").all();
  if (q) items = items.filter((u) => [u.username, u.email, u.full_name, u.phone || ''].some((s) => s.toLowerCase().includes(q)));
  res.json({ items: items.map(view), total: items.length });
}));

// US-18: tạo tài khoản nhân viên (role luôn là STAFF)
router.post('/', wrap(async (req, res) => {
  const b = req.body || {};
  const errors = {};
  const username = str(b.username), email = str(b.email), fullName = str(b.fullName);
  const phone = str(b.phone) ? canonPhone(b.phone) : null;
  if (!username) errors.username = 'Vui lòng nhập tên đăng nhập';
  else if (!/^[A-Za-z0-9_.]{4,30}$/.test(username)) errors.username = 'Tên đăng nhập 4-30 ký tự: chữ, số, dấu chấm, gạch dưới';
  if (!email) errors.email = 'Vui lòng nhập email';
  else if (!isEmail(email)) errors.email = 'Email không hợp lệ';
  if (!fullName) errors.fullName = 'Vui lòng nhập họ tên';
  else if (fullName.length > 100) errors.fullName = 'Họ tên tối đa 100 ký tự';
  if (phone && !isPhone(phone)) errors.phone = 'Số điện thoại không hợp lệ';
  if (!b.password) errors.password = 'Vui lòng nhập mật khẩu';
  else if (passwordError(b.password)) errors.password = passwordError(b.password);
  const perms = parsePerms(b.permissions ?? ['PRODUCT_VIEW', 'INVENTORY_VIEW'], errors);
  if (!errors.username && db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) errors.username = 'Tên đăng nhập đã tồn tại';
  if (!errors.email && db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) errors.email = 'Email đã được sử dụng';
  if (phone && !errors.phone && db.prepare('SELECT 1 FROM users WHERE phone = ?').get(phone)) errors.phone = 'Số điện thoại đã được sử dụng';
  if (Object.keys(errors).length) fail(errors);

  const hash = await bcrypt.hash(b.password, 10);
  const r = db.prepare(`INSERT INTO users (username, email, phone, full_name, password_hash, role, status, permissions)
    VALUES (?, ?, ?, ?, ?, 'STAFF', 'ACTIVE', ?)`).run(username, email, phone, fullName, hash, perms.join(','));
  res.status(201).json({ user: view(db.prepare('SELECT * FROM users WHERE id = ?').get(r.lastInsertRowid)) });
}));

function getStaff(id) {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!u) throw new HttpError(404, 'Không tìm thấy tài khoản');
  return u;
}

// Cập nhật họ tên / SĐT / phân quyền cho nhân viên
router.patch('/:id', wrap((req, res) => {
  const u = getStaff(req.params.id);
  if (u.role !== 'STAFF') throw new HttpError(403, 'Không thể chỉnh sửa tài khoản Quản lý tại đây');
  const b = req.body || {};
  const errors = {};
  const fullName = b.fullName === undefined ? u.full_name : str(b.fullName);
  if (!fullName) errors.fullName = 'Họ tên không được để trống';
  let phone = u.phone;
  if (b.phone !== undefined) {
    phone = str(b.phone) ? canonPhone(b.phone) : null;
    if (phone && !isPhone(phone)) errors.phone = 'Số điện thoại không hợp lệ';
    else if (phone && db.prepare('SELECT 1 FROM users WHERE phone = ? AND id <> ?').get(phone, u.id)) errors.phone = 'Số điện thoại đã được sử dụng';
  }
  const perms = parsePerms(b.permissions, errors);
  if (Object.keys(errors).length) fail(errors);
  db.prepare("UPDATE users SET full_name = ?, phone = ?, permissions = ?, updated_at = datetime('now') WHERE id = ?")
    .run(fullName, phone, perms ? perms.join(',') : u.permissions, u.id);
  res.json({ user: view(getStaff(u.id)) });
}));

// US-19: khóa / mở khóa (cần xác nhận)
function setStatus(status) {
  return wrap((req, res) => {
    const u = getStaff(req.params.id);
    if (u.role !== 'STAFF') throw new HttpError(403, 'Không thể khóa tài khoản Quản lý');
    if (u.id === req.user.id) throw new HttpError(400, 'Bạn không thể tự khóa tài khoản của mình');
    if (req.body?.confirm !== true) throw new HttpError(400, 'Cần xác nhận trước khi thực hiện thao tác này');
    db.prepare("UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, u.id);
    res.json({ message: status === 'LOCKED' ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản', user: view(getStaff(u.id)) });
  });
}
router.post('/:id/lock', setStatus('LOCKED'));
router.post('/:id/unlock', setStatus('ACTIVE'));

export default router;
