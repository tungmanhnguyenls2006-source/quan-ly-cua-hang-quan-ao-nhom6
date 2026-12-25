// Smoke test tích hợp: chạy API thật trên DB tạm, kiểm tra các Acceptance Criteria chính.
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

process.env.DB_FILE = path.join(os.tmpdir(), `noeliq-test-${Date.now()}.db`);
const { createApp } = await import('../src/app.js');
const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;

class Client {
  cookie = '';
  async req(method, url, body) {
    const r = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const sc = r.headers.get('set-cookie');
    if (sc) this.cookie = sc.split(';')[0].endsWith('=') ? '' : sc.split(';')[0];
    let data = null;
    try { data = await r.json(); } catch { /* */ }
    return { status: r.status, data };
  }
  get = (u) => this.req('GET', u);
  post = (u, b) => this.req('POST', u, b || {});
  put = (u, b) => this.req('PUT', u, b);
  patch = (u, b) => this.req('PATCH', u, b);
  del = (u, b) => this.req('DELETE', u, b);
}
let passed = 0;
const t = async (name, fn) => { await fn(); passed++; console.log('  ✓', name); };

const admin = new Client(), staff = new Client(), anon = new Client();

await t('US-01 login hợp lệ / sai / bị khóa', async () => {
  assert.equal((await anon.post('/auth/login', { identifier: 'admin@noeliq.vn', password: 'sai' })).status, 401);
  assert.equal((await anon.post('/auth/login', { identifier: 'locked@noeliq.vn', password: 'Staff@123' })).status, 403);
  const a = await admin.post('/auth/login', { identifier: 'admin@noeliq.vn', password: 'Admin@123' });
  assert.equal(a.status, 200); assert.equal(a.data.user.role, 'ADMIN');
  const s = await staff.post('/auth/login', { identifier: 'staff', password: 'Staff@123' });
  assert.equal(s.status, 200); assert.equal(s.data.user.role, 'STAFF');
  assert.ok(!s.data.user.permissions.includes('PRODUCT_MANAGE'));
});

await t('US-20 nhân viên bị từ chối ở backend; chưa đăng nhập -> 401', async () => {
  assert.equal((await staff.get('/users')).status, 403);
  assert.equal((await staff.post('/users', { username: 'hacker' })).status, 403);
  assert.equal((await anon.get('/products')).status, 401);
  assert.equal((await staff.post('/products', { code: 'X' })).status, 403);
  assert.equal((await admin.get('/users')).status, 200);
});

await t('US-05/06/07 danh sách, tìm kiếm, lọc; xóa mềm không hiện', async () => {
  const l = await staff.get('/products');
  assert.equal(l.status, 200);
  assert.ok(l.data.items.length >= 12);
  assert.ok(!l.data.items.some((p) => p.code === 'NQ-DEL-021'));
  assert.equal((await staff.get('/products?q=hoodie')).data.items.length, 1);
  assert.equal((await staff.get('/products?q=zzzz')).data.items.length, 0);
  assert.ok((await staff.get('/products?category=' + encodeURIComponent('Áo len') + '&status=INACTIVE')).data.items.length === 1);
  assert.ok((await staff.get('/products?minPrice=1000000')).data.items.every((p) => p.price >= 1000000));
  assert.equal((await staff.get('/products?deleted=true')).status, 403);
});

let pid, vid;
await t('US-08/09/10 thêm, cập nhật sản phẩm & biến thể (không trùng)', async () => {
  assert.equal((await admin.post('/products', { code: 'NQ-DW-001', name: 'x', category: 'a', price: 1 })).status, 400);
  assert.equal((await admin.post('/products', { code: 'NQ-T-100', name: '', category: 'a', price: -1 })).status, 400);
  const c = await admin.post('/products', { code: 'nq-t-100', name: 'Áo test', category: 'Áo len', gender: 'WOMEN', price: 123000, material: 'Len' });
  assert.equal(c.status, 201); pid = c.data.product.id;
  assert.equal(c.data.product.code, 'NQ-T-100');
  assert.equal((await admin.put(`/products/${pid}`, { name: 'Áo test 2', category: 'Áo len', price: 150000 })).data.product.price, 150000);
  const v = await admin.post(`/products/${pid}/variants`, { size: 'm', color: 'Đỏ', colorHex: '#B91C1C' });
  assert.equal(v.status, 201); vid = v.data.variant.id;
  assert.equal((await admin.post(`/products/${pid}/variants`, { size: 'M', color: 'đỏ', colorHex: '#B91C1C' })).status, 409);
});

await t('US-13/14/15 nhập, xuất, không xuất vượt tồn, tồn không âm', async () => {
  assert.equal((await staff.post('/inventory/receipts', { variantId: vid, quantity: 0, partner: 'A' })).status, 400);
  assert.equal((await staff.post('/inventory/receipts', { variantId: vid, quantity: 1.5, partner: 'A' })).status, 400);
  assert.equal((await staff.post('/inventory/receipts', { variantId: vid, quantity: 10, partner: 'NCC A' })).status, 201);
  assert.equal((await staff.post('/inventory/issues', { variantId: vid, quantity: 11, partner: 'Bán lẻ' })).status, 409);
  const o = await staff.post('/inventory/issues', { variantId: vid, quantity: 4, partner: 'Bán lẻ' });
  assert.equal(o.status, 201); assert.equal(o.data.issue.quantityStock, 6);
  const st = await staff.get(`/inventory/stock?productId=${pid}`);
  assert.equal(st.data.items[0].quantityStock, 6);
  assert.equal(st.data.products[0].totalStock, 6);
  const all = await staff.get('/inventory/stock');
  assert.ok(all.data.items.every((i) => i.quantityStock >= 0));
  // tổng tồn sản phẩm == tổng các biến thể
  for (const p of all.data.products) {
    assert.equal(p.totalStock, all.data.items.filter((i) => i.productId === p.productId).reduce((s, i) => s + i.quantityStock, 0));
  }
});

await t('US-16 lịch sử nhập - xuất có lọc', async () => {
  const h = await staff.get(`/inventory/transactions?variantId=${vid}`);
  assert.equal(h.data.total, 2);
  assert.equal(h.data.items[0].createdByUsername, 'staff');
  assert.equal((await staff.get(`/inventory/transactions?variantId=${vid}&type=OUT`)).data.total, 1);
  assert.ok((await staff.get('/inventory/transactions?from=2026-12-01&to=2026-12-31')).data.total > 0);
});

await t('US-11/12 xóa mềm giữ lịch sử, khôi phục', async () => {
  assert.equal((await admin.del(`/products/${pid}`)).status, 400); // chưa xác nhận
  assert.equal((await admin.del(`/products/${pid}`, { confirm: true })).status, 200);
  assert.ok(!(await admin.get('/products')).data.items.some((p) => p.id === pid));
  assert.ok((await admin.get('/products?deleted=true')).data.items.some((p) => p.id === pid));
  assert.equal((await staff.post('/inventory/receipts', { variantId: vid, quantity: 1, partner: 'x' })).status, 409);
  assert.equal((await admin.get(`/inventory/transactions?variantId=${vid}`)).data.total, 2);
  assert.equal((await admin.post(`/products/${pid}/restore`)).status, 200);
  assert.ok((await admin.get('/products')).data.items.some((p) => p.id === pid));
  assert.equal((await admin.del(`/products/${pid}/variants/${vid}`)).status, 409); // có lịch sử
});

let newId;
await t('US-17/18/19 tạo, xem, khóa tài khoản nhân viên', async () => {
  const b = { username: 'nv.moi', email: 'nvmoi@noeliq.vn', fullName: 'Nhân viên mới', password: 'Passw0rd1', permissions: ['PRODUCT_VIEW'] };
  assert.equal((await admin.post('/users', { ...b, password: '123' })).status, 400);
  assert.equal((await admin.post('/users', { ...b, email: 'staff@noeliq.vn' })).status, 400);
  const c = await admin.post('/users', { ...b, role: 'ADMIN' });
  assert.equal(c.status, 201); assert.equal(c.data.user.role, 'STAFF'); newId = c.data.user.id;
  assert.ok((await admin.get('/users')).data.items.some((u) => u.status === 'LOCKED'));
  const nv = new Client();
  assert.equal((await nv.post('/auth/login', { identifier: 'nv.moi', password: 'Passw0rd1' })).status, 200);
  assert.equal((await admin.post(`/users/${newId}/lock`, {})).status, 400); // cần xác nhận
  assert.equal((await admin.post(`/users/${newId}/lock`, { confirm: true })).status, 200);
  assert.equal((await nv.get('/products')).status, 401); // phiên đang mở cũng bị chặn
  assert.equal((await new Client().post('/auth/login', { identifier: 'nv.moi', password: 'Passw0rd1' })).status, 403);
  assert.equal((await admin.post('/users/1/lock', { confirm: true })).status, 403);
});

await t('US-03 đổi mật khẩu', async () => {
  const nv = new Client();
  await nv.post('/auth/login', { identifier: 'staff', password: 'Staff@123' });
  assert.equal((await nv.post('/auth/change-password', { currentPassword: 'sai', newPassword: 'Newpass1', confirmPassword: 'Newpass1' })).status, 400);
  assert.equal((await nv.post('/auth/change-password', { currentPassword: 'Staff@123', newPassword: 'Newpass1', confirmPassword: 'Khac1234' })).status, 400);
  assert.equal((await nv.post('/auth/change-password', { currentPassword: 'Staff@123', newPassword: 'Newpass1', confirmPassword: 'Newpass1' })).status, 200);
  assert.equal((await new Client().post('/auth/login', { identifier: 'staff', password: 'Newpass1' })).status, 200);
  await nv.post('/auth/change-password', { currentPassword: 'Newpass1', newPassword: 'Staff@123', confirmPassword: 'Staff@123' });
});

await t('US-04 khôi phục mật khẩu: có hạn, dùng 1 lần', async () => {
  const c = new Client();
  const f = await c.post('/auth/forgot-password', { identifier: 'staff@noeliq.vn' });
  assert.equal(f.status, 200); const code = f.data.devCode; assert.match(code, /^\d{6}$/);
  assert.equal((await c.post('/auth/reset-password', { identifier: 'staff@noeliq.vn', code: '000000' === code ? '111111' : '000000', newPassword: 'Reset@1234', confirmPassword: 'Reset@1234' })).status, 400);
  assert.equal((await c.post('/auth/reset-password', { identifier: 'staff@noeliq.vn', code, newPassword: 'Reset@1234', confirmPassword: 'Reset@1234' })).status, 200);
  assert.equal((await c.post('/auth/reset-password', { identifier: 'staff@noeliq.vn', code, newPassword: 'Reset@5678', confirmPassword: 'Reset@5678' })).status, 400); // dùng lại
  assert.equal((await new Client().post('/auth/login', { identifier: 'staff', password: 'Reset@1234' })).status, 200);
  // qua số điện thoại
  const f2 = await c.post('/auth/forgot-password', { identifier: '0900000002' });
  assert.ok(f2.data.devCode);
  // hết hạn
  const { default: db } = await import('../database/db.js');
  db.prepare("UPDATE password_resets SET expires_at = '2000-01-01T00:00:00.000Z' WHERE used_at IS NULL").run();
  assert.equal((await c.post('/auth/reset-password', { identifier: '0900000002', code: f2.data.devCode, newPassword: 'Reset@9999', confirmPassword: 'Reset@9999' })).status, 400);
});

await t('US-02 đăng xuất kết thúc phiên', async () => {
  const c = new Client();
  await c.post('/auth/login', { identifier: 'admin', password: 'Admin@123' });
  const token = c.cookie;
  assert.equal((await c.get('/auth/me')).status, 200);
  assert.equal((await c.post('/auth/logout')).status, 200);
  assert.equal((await c.get('/auth/me')).status, 401);
  // dùng lại token cũ cũng bị từ chối
  c.cookie = token;
  assert.equal((await c.get('/auth/me')).status, 401);
});

await t('Storefront: chỉ sản phẩm đang bán', async () => {
  const r = await anon.get('/shop/products');
  assert.equal(r.status, 200);
  assert.ok(!r.data.items.some((p) => ['NQ-DEL-021', 'NQ-OLD-020'].includes(p.code)));
  assert.ok(r.data.items[0].colors.length > 0);
});

console.log(`\n${passed} nhóm kiểm thử đạt.`);
server.close();
process.exit(0);
