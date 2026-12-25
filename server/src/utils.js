import crypto from 'node:crypto';

export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const wrap = (fn) => (req, res, next) => {
  try {
    const out = fn(req, res, next);
    if (out && typeof out.catch === 'function') out.catch(next);
  } catch (e) {
    next(e);
  }
};

export const str = (v) => (typeof v === 'string' ? v.trim() : '');

export const PERMISSIONS = ['PRODUCT_VIEW', 'PRODUCT_MANAGE', 'STOCK_IN', 'STOCK_OUT', 'INVENTORY_VIEW'];
export const GENDERS = ['WOMEN', 'MEN', 'UNISEX'];
export const AGE_GROUPS = ['ADULT', 'KIDS', 'BABY'];

// Quy tắc mật khẩu: >= 8 ký tự, có chữ hoa, chữ thường và chữ số
export function passwordError(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự';
  if (pw.length > 72) return 'Mật khẩu tối đa 72 ký tự';
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) return 'Mật khẩu phải gồm chữ hoa, chữ thường và chữ số';
  return null;
}

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 120;
export const normPhone = (s) => str(s).replace(/[\s.-]/g, '');
export const isPhone = (s) => /^(0|\+84)\d{9,10}$/.test(s);

// Chuẩn hoá SĐT về dạng 0xxxxxxxxx để so khớp
export const canonPhone = (s) => normPhone(s).replace(/^\+84/, '0');

export const likeEscape = (s) => s.replace(/[\\%_]/g, (m) => '\\' + m);

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function todayLocal() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function isValidDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function toInt(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? v : NaN;
  if (typeof v === 'string' && /^-?\d+$/.test(v.trim())) return parseInt(v.trim(), 10);
  return NaN;
}

export function fail(errors, message = 'Dữ liệu không hợp lệ') {
  throw new HttpError(400, message, errors);
}
