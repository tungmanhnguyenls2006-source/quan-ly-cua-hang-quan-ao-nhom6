import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import db from '../../database/db.js';
import { HttpError, wrap, str, passwordError, isEmail, canonPhone, isPhone, sha256, fail } from '../utils.js';
import { authenticate, issueToken, revokeToken, publicUser, COOKIE } from '../middleware/auth.js';

const router = Router();
const EXPOSE_DEV_CODE = process.env.NODE_ENV !== 'production' || process.env.EXPOSE_DEV_CODE === 'true';

// ---- Giới hạn đăng nhập sai (chống dò mật khẩu) -------------------------
const attempts = new Map();
const MAX_FAILS = 8, WINDOW_MS = 10 * 60_000;
function checkLimit(key) {
  const a = attempts.get(key);
  if (a && a.until > Date.now() && a.n >= MAX_FAILS) {
    throw new HttpError(429, 'Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút');
  }
}
function recordFail(key) {
  const now = Date.now();
  const a = attempts.get(key);
  if (!a || a.until < now) attempts.set(key, { n: 1, until: now + WINDOW_MS });
  else a.n++;
}

// US-01: Đăng nhập
router.post('/login', wrap(async (req, res) => {
  const identifier = str(req.body?.identifier ?? req.body?.email ?? req.body?.username);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const errors = {};
  if (!identifier) errors.identifier = 'Vui lòng nhập tên đăng nhập hoặc email';
  if (!password) errors.password = 'Vui lòng nhập mật khẩu';
  if (Object.keys(errors).length) fail(errors, 'Vui lòng nhập đầy đủ thông tin đăng nhập');

  const key = identifier.toLowerCase();
  checkLimit(key);
  const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(identifier, identifier);
  const ok = user ? await bcrypt.compare(password, user.password_hash) : (await bcrypt.compare(password, '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi'), false);
  if (!ok) {
    recordFail(key);
    throw new HttpError(401, 'Tên đăng nhập/email hoặc mật khẩu không đúng');
  }
  if (user.status !== 'ACTIVE') throw new HttpError(403, 'Tài khoản đã bị khóa. Vui lòng liên hệ Quản lý');
  attempts.delete(key);
  issueToken(res, user);
  res.json({ user: publicUser(user) });
}));

// US-02: Đăng xuất
router.post('/logout', wrap((req, res) => {
  const token = req.cookies?.[COOKIE] || (req.headers.authorization || '').replace(/^Bearer /, '');
  if (token) revokeToken(token);
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ message: 'Đã đăng xuất' });
}));

// Thông tin phiên hiện tại + vai trò (US-20)
router.get('/me', authenticate, wrap((req, res) => res.json({ user: publicUser(req.user) })));

// US-03: Đổi mật khẩu
router.post('/change-password', authenticate, wrap(async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  const errors = {};
  if (!currentPassword) errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại';
  if (!newPassword) errors.newPassword = 'Vui lòng nhập mật khẩu mới';
  else if (passwordError(newPassword)) errors.newPassword = passwordError(newPassword);
  if (!confirmPassword) errors.confirmPassword = 'Vui lòng xác nhận mật khẩu mới';
  else if (newPassword !== confirmPassword) errors.confirmPassword = 'Mật khẩu xác nhận không trùng khớp';
  if (Object.keys(errors).length) fail(errors);

  if (!(await bcrypt.compare(currentPassword, req.user.password_hash))) {
    fail({ currentPassword: 'Mật khẩu hiện tại không chính xác' });
  }
  if (currentPassword === newPassword) fail({ newPassword: 'Mật khẩu mới phải khác mật khẩu hiện tại' });
  const hash = await bcrypt.hash(newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hash, req.user.id);
  res.json({ message: 'Đổi mật khẩu thành công' });
}));

// US-04: Quên mật khẩu - bước 1: gửi mã xác minh (có hạn 10 phút, dùng 1 lần)
function findByContact(identifier) {
  if (isEmail(identifier)) return { user: db.prepare('SELECT * FROM users WHERE email = ?').get(identifier), channel: 'EMAIL' };
  const phone = canonPhone(identifier);
  if (isPhone(phone)) return { user: db.prepare('SELECT * FROM users WHERE phone = ?').get(phone), channel: 'PHONE' };
  return null;
}

router.post('/forgot-password', wrap((req, res) => {
  const identifier = str(req.body?.identifier);
  if (!identifier) fail({ identifier: 'Vui lòng nhập email hoặc số điện thoại đã đăng ký' });
  const found = findByContact(identifier);
  if (!found) fail({ identifier: 'Email hoặc số điện thoại không đúng định dạng' });

  const generic = { message: 'Nếu thông tin đã được đăng ký, mã xác minh đã được gửi. Mã có hiệu lực 10 phút và chỉ dùng được một lần.' };
  const { user, channel } = found;
  if (!user || user.status !== 'ACTIVE') return res.json(generic);

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const expires = new Date(Date.now() + 10 * 60_000).toISOString();
  db.transaction(() => {
    db.prepare("UPDATE password_resets SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL").run(user.id);
    db.prepare('INSERT INTO password_resets (user_id, code_hash, channel, expires_at) VALUES (?, ?, ?, ?)')
      .run(user.id, sha256(`${user.id}:${code}`), channel, expires);
  })();
  console.log(`[mailer:${channel}] Mã khôi phục mật khẩu của ${identifier}: ${code} (hết hạn ${expires})`);
  res.json(EXPOSE_DEV_CODE ? { ...generic, devCode: code, devNote: 'Chế độ DEV: mã được trả về để thử nghiệm (không có dịch vụ email/SMS).' } : generic);
}));

// Bước 2: xác minh mã + đặt mật khẩu mới
router.post('/reset-password', wrap(async (req, res) => {
  const identifier = str(req.body?.identifier);
  const code = str(req.body?.code);
  const { newPassword, confirmPassword } = req.body || {};
  const errors = {};
  if (!identifier) errors.identifier = 'Vui lòng nhập email hoặc số điện thoại';
  if (!/^\d{6}$/.test(code)) errors.code = 'Mã xác minh gồm 6 chữ số';
  if (!newPassword) errors.newPassword = 'Vui lòng nhập mật khẩu mới';
  else if (passwordError(newPassword)) errors.newPassword = passwordError(newPassword);
  if (newPassword !== confirmPassword) errors.confirmPassword = 'Mật khẩu xác nhận không trùng khớp';
  if (Object.keys(errors).length) fail(errors);

  const invalid = new HttpError(400, 'Mã xác minh không hợp lệ hoặc đã hết hạn', { code: 'Mã xác minh không hợp lệ hoặc đã hết hạn' });
  const found = findByContact(identifier);
  if (!found?.user) throw invalid;
  const user = found.user;
  const row = db.prepare(`SELECT * FROM password_resets WHERE user_id = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1`).get(user.id);
  if (!row || row.expires_at < new Date().toISOString() || row.attempts >= 5) throw invalid;

  const given = Buffer.from(sha256(`${user.id}:${code}`));
  const expected = Buffer.from(row.code_hash);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    db.prepare('UPDATE password_resets SET attempts = attempts + 1 WHERE id = ?').run(row.id);
    throw invalid;
  }
  const hash = await bcrypt.hash(newPassword, 10);
  db.transaction(() => {
    // dùng 1 lần: đánh dấu đã dùng (điều kiện used_at IS NULL chống dùng lại đồng thời)
    const r = db.prepare("UPDATE password_resets SET used_at = datetime('now') WHERE id = ? AND used_at IS NULL").run(row.id);
    if (r.changes !== 1) throw invalid;
    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hash, user.id);
  })();
  res.json({ message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.' });
}));

export default router;
