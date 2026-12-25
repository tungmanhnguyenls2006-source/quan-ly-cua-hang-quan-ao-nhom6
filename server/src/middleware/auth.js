import jwt from 'jsonwebtoken';
import db from '../../database/db.js';
import { HttpError, PERMISSIONS } from '../utils.js';

export const COOKIE = 'noeliq_token';
export const JWT_SECRET = process.env.JWT_SECRET || 'noeliq-dev-secret-change-me';
const TTL_SECONDS = 8 * 60 * 60;

// Danh sách token đã đăng xuất (jti -> hạn) - kết thúc phiên thật sự ở phía server
const revoked = new Map();
setInterval(() => {
  const now = Date.now() / 1000;
  for (const [k, exp] of revoked) if (exp < now) revoked.delete(k);
}, 60_000).unref();

export function permissionsOf(user) {
  if (user.role === 'ADMIN') return [...PERMISSIONS];
  return String(user.permissions || '').split(',').map((s) => s.trim()).filter((p) => PERMISSIONS.includes(p));
}

export function publicUser(u) {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    phone: u.phone,
    fullName: u.full_name,
    role: u.role,
    roleLabel: u.role === 'ADMIN' ? 'Quản lý' : 'Nhân viên',
    status: u.status,
    permissions: permissionsOf(u),
    createdAt: u.created_at,
  };
}

export function issueToken(res, user) {
  const jti = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const token = jwt.sign({ sub: user.id, role: user.role, jti }, JWT_SECRET, { expiresIn: TTL_SECONDS });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE === 'true',
    maxAge: TTL_SECONDS * 1000,
    path: '/',
  });
  return token;
}

export function revokeToken(token) {
  try {
    const p = jwt.verify(token, JWT_SECRET);
    revoked.set(p.jti, p.exp);
  } catch { /* token hỏng / hết hạn: bỏ qua */ }
}

export function readToken(req) {
  const h = req.headers.authorization;
  if (h && h.startsWith('Bearer ')) return h.slice(7);
  return req.cookies?.[COOKIE] || null;
}

// Xác thực: luôn đọc lại user từ DB để vai trò/khóa tài khoản có hiệu lực ngay
export function authenticate(req, _res, next) {
  const token = readToken(req);
  if (!token) return next(new HttpError(401, 'Bạn chưa đăng nhập'));
  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return next(new HttpError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn'));
  }
  if (revoked.has(payload.jti)) return next(new HttpError(401, 'Phiên đăng nhập đã kết thúc'));
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
  if (!user) return next(new HttpError(401, 'Tài khoản không tồn tại'));
  if (user.status !== 'ACTIVE') return next(new HttpError(401, 'Tài khoản đã bị khóa'));
  req.user = user;
  req.perms = permissionsOf(user);
  req.token = token;
  next();
}

export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'Bạn không có quyền thực hiện chức năng này'));

export const requirePerm = (...perms) => (req, _res, next) =>
  perms.some((p) => req.perms?.includes(p)) ? next() : next(new HttpError(403, 'Bạn không có quyền thực hiện chức năng này'));
