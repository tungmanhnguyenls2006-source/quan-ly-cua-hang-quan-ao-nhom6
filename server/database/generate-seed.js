// Sinh ra database/seed.sql (dữ liệu mẫu xác định, có thể chạy lại cho cùng kết quả).
// Chạy:  npm run db:seed-gen
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const q = (s) => (s === null || s === undefined ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`);

const RED = ['Đỏ Noel', '#B91C1C'], PINE = ['Xanh thông', '#14532D'], BLACK = ['Đen', '#111111'],
  CREAM = ['Kem', '#F3EBDD'], GREY = ['Xám', '#9CA3AF'], WHITE = ['Trắng', '#FFFFFF'],
  NAVY = ['Xanh navy', '#1E293B'], BEIGE = ['Be', '#C8B49A'], DENIM = ['Xanh denim', '#1E3A5F'];
const ADULT = ['S', 'M', 'L', 'XL'];

// code, name, category, gender, material, price, colors, sizes, status, deleted, description
const P = [
  ['NQ-DW-001', 'Áo khoác lông vũ siêu nhẹ', 'Áo khoác lông vũ', 'WOMEN', 'Polyester / lông vũ', 1490000, [RED, BLACK, PINE], ADULT, 'ACTIVE', 0, 'Áo khoác lông vũ siêu nhẹ, giữ ấm tốt, gấp gọn trong túi nhỏ.'],
  ['NQ-SW-002', 'Áo len cổ tròn họa tiết tuyết', 'Áo len', 'WOMEN', 'Len merino', 790000, [RED, CREAM, PINE], ADULT, 'ACTIVE', 0, 'Áo len merino mềm mại với họa tiết bông tuyết mùa Giáng sinh.'],
  ['NQ-HD-003', 'Áo nỉ hoodie Giáng sinh', 'Áo nỉ & hoodie', 'MEN', 'Cotton nỉ', 690000, [RED, GREY, BLACK], ADULT, 'ACTIVE', 0, 'Hoodie nỉ dày dặn, mũ hai lớp, túi kangaroo tiện dụng.'],
  ['NQ-HT-004', 'Áo Heattech cổ cao', 'Áo Heattech', 'WOMEN', 'Polyester', 390000, [BLACK, CREAM, GREY], ADULT, 'ACTIVE', 0, 'Áo giữ nhiệt Heattech mỏng nhẹ, mặc lót trong mùa lạnh.'],
  ['NQ-FL-005', 'Áo khoác fleece cổ đứng', 'Áo khoác fleece', 'MEN', 'Fleece polyester', 590000, [PINE, BEIGE, BLACK], ADULT, 'ACTIVE', 0, 'Áo khoác fleece mềm ấm, khóa kéo toàn thân.'],
  ['NQ-WB-006', 'Áo khoác gió gấp gọn', 'Áo khoác gió', 'MEN', 'Nylon', 790000, [BLACK, NAVY, RED], ADULT, 'ACTIVE', 0, 'Áo khoác gió chống nước nhẹ, gấp gọn tiện mang theo.'],
  ['NQ-TL-007', 'Áo thun Giáng sinh tay dài', 'Áo thun Giáng sinh', 'KIDS', 'Cotton', 290000, [RED, WHITE, PINE], ['110', '120', '130', '140'], 'ACTIVE', 0, 'Áo thun cotton in hình ông già Noel dành cho bé.'],
  ['NQ-PJ-008', 'Bộ đồ ngủ Giáng sinh', 'Đồ ngủ Giáng sinh', 'KIDS', 'Cotton', 450000, [RED, PINE], ['110', '120', '130', '140'], 'ACTIVE', 0, 'Bộ đồ ngủ cotton mềm, họa tiết tuần lộc đáng yêu.'],
  ['NQ-JN-009', 'Quần jeans ống đứng', 'Quần jeans', 'MEN', 'Denim', 890000, [DENIM, BLACK], ['29', '30', '31', '32'], 'ACTIVE', 0, 'Quần jeans ống đứng co giãn nhẹ, form cổ điển.'],
  ['NQ-LG-010', 'Quần legging Heattech', 'Quần legging ấm', 'WOMEN', 'Heattech', 490000, [BLACK, GREY], ['S', 'M', 'L'], 'ACTIVE', 0, 'Quần legging giữ nhiệt, mặc lót hoặc mặc ngoài.'],
  ['NQ-DR-011', 'Váy len dài tay', 'Váy len', 'WOMEN', 'Len', 990000, [RED, BLACK, CREAM], ['S', 'M', 'L'], 'ACTIVE', 0, 'Váy len dáng suông, dài tay, phù hợp tiệc Giáng sinh.'],
  ['NQ-SC-012', 'Khăn quàng len kẻ sọc', 'Khăn quàng', 'UNISEX', 'Len', 390000, [RED, PINE, GREY], ['FREE'], 'ACTIVE', 0, 'Khăn quàng len kẻ sọc dày, ấm áp.'],
  ['NQ-BN-013', 'Mũ len pom-pom', 'Mũ len', 'UNISEX', 'Acrylic', 250000, [RED, WHITE, BLACK], ['FREE'], 'ACTIVE', 0, 'Mũ len có pom-pom, ôm đầu giữ ấm.'],
  ['NQ-GL-014', 'Găng tay len cảm ứng', 'Găng tay', 'UNISEX', 'Len', 290000, [BLACK, RED], ['S', 'M'], 'ACTIVE', 0, 'Găng tay len dùng được với màn hình cảm ứng.'],
  ['NQ-SK-015', 'Tất len Giáng sinh (set 3 đôi)', 'Tất & vớ', 'UNISEX', 'Len pha', 190000, [RED, PINE], ['FREE'], 'ACTIVE', 0, 'Set 3 đôi tất len họa tiết Giáng sinh.'],
  ['NQ-BB-016', 'Áo liền thân em bé Giáng sinh', 'Đồ ngủ Giáng sinh', 'BABY', 'Cotton hữu cơ', 350000, [RED, WHITE], ['60', '70', '80', '90'], 'ACTIVE', 0, 'Áo liền thân cotton hữu cơ an toàn cho da bé.'],
  ['NQ-SH-017', 'Áo sơ mi flannel kẻ caro', 'Áo sơ mi', 'MEN', 'Flannel cotton', 590000, [RED, PINE, NAVY], ADULT, 'ACTIVE', 0, 'Sơ mi flannel kẻ caro dày vừa, mặc ngoài hoặc mặc trong.'],
  ['NQ-KH-018', 'Quần kaki chinos', 'Quần kaki', 'MEN', 'Cotton twill', 690000, [BEIGE, NAVY], ['29', '30', '31', '32'], 'ACTIVE', 0, 'Quần kaki chinos form slim-fit.'],
  ['NQ-LS-019', 'Áo thun cổ tròn dài tay', 'Áo thun dài tay', 'WOMEN', 'Cotton', 290000, [WHITE, RED, BLACK], ADULT, 'ACTIVE', 0, 'Áo thun dài tay cổ tròn, chất cotton thoáng.'],
  ['NQ-OLD-020', 'Áo len Noel bộ sưu tập 2024', 'Áo len', 'MEN', 'Len', 650000, [RED, GREY], ['M', 'L'], 'INACTIVE', 0, 'Mẫu cũ đã ngừng bán (dùng để minh họa trạng thái Ngừng bán).'],
  ['NQ-DEL-021', 'Áo khoác lỗi mốt (đã xóa mềm)', 'Áo khoác gió', 'WOMEN', 'Nylon', 590000, [BLACK, NAVY], ['M', 'L'], 'ACTIVE', 1, 'Sản phẩm đã xóa mềm - vẫn giữ biến thể và lịch sử nhập/xuất.'],
];

let seed = 20261224;
const rnd = (n) => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed % n; };

const lines = [];
const push = (s = '') => lines.push(s);

push('-- =====================================================================');
push('-- NOELIQ - Dữ liệu mẫu (sinh tự động bởi database/generate-seed.js)');
push('-- Tài khoản: admin@noeliq.vn / Admin@123 | staff@noeliq.vn / Staff@123 | locked@noeliq.vn / Staff@123 (bị khóa)');
push('-- =====================================================================');
push('BEGIN TRANSACTION;');
push();

const hashA = bcrypt.hashSync('Admin@123', 10);
const hashS = bcrypt.hashSync('Staff@123', 10);
const ALL = 'PRODUCT_VIEW,PRODUCT_MANAGE,STOCK_IN,STOCK_OUT,INVENTORY_VIEW';
const STAFF_PERM = 'PRODUCT_VIEW,STOCK_IN,STOCK_OUT,INVENTORY_VIEW';
push('INSERT INTO users (id, username, email, phone, full_name, password_hash, role, status, permissions) VALUES');
push([
  `  (1, 'admin', 'admin@noeliq.vn', '0900000001', 'Quản lý NOELIQ', ${q(hashA)}, 'ADMIN', 'ACTIVE', ${q(ALL)})`,
  `  (2, 'staff', 'staff@noeliq.vn', '0900000002', 'Nguyễn Văn Nhân', ${q(hashS)}, 'STAFF', 'ACTIVE', ${q(STAFF_PERM)})`,
  `  (3, 'locked', 'locked@noeliq.vn', '0900000003', 'Trần Thị Đã Khóa', ${q(hashS)}, 'STAFF', 'LOCKED', ${q(STAFF_PERM)})`,
].join(',\n') + ';');
push();

const products = [], variants = [], txns = [];
let vid = 0, tid = 0;
const counters = {};
const nextCode = (prefix, date) => {
  const key = prefix + date;
  counters[key] = (counters[key] || 0) + 1;
  return `${prefix}-${date.replace(/-/g, '')}-${String(counters[key]).padStart(3, '0')}`;
};
const day = (d) => `2026-${d}`;

P.forEach((p, i) => {
  const [code, name, cat, gender, material, price, colors, sizes, status, deleted, desc] = p;
  const id = i + 1;
  products.push(`  (${id}, ${q(code)}, ${q(name)}, ${q(cat)}, ${q(gender)}, ${q(material)}, ${price}, ${q(desc)}, NULL, ${q(status)}, ${deleted}, ${deleted ? "'2026-12-10 09:30:00'" : 'NULL'}, ${deleted ? 1 : 'NULL'})`);
  for (const [cname, chex] of colors) {
    for (const size of sizes) {
      vid++;
      let qin = 0, qout = 0;
      const imports = 1 + rnd(2);
      for (let k = 0; k < imports; k++) {
        const qty = 20 + rnd(60);
        const d = day(['10-12', '11-05', '11-20', '12-02'][rnd(4)]);
        tid++;
        qin += qty;
        txns.push({ id: tid, code: nextCode('PN', d), type: 'IN', vid, qty, d, partner: ['Công ty May Việt Tiến', 'Xưởng Hoa Sen', 'NOELIQ Kho tổng'][rnd(3)], note: 'Nhập hàng mùa Giáng sinh', by: rnd(2) ? 1 : 2 });
      }
      const exports = rnd(3);
      for (let k = 0; k < exports; k++) {
        const avail = qin - qout;
        if (avail < 6) break;
        const qty = 1 + rnd(Math.min(avail - 1, 25));
        const d = day(['12-08', '12-12', '12-18', '12-22'][rnd(4)]);
        tid++;
        qout += qty;
        txns.push({ id: tid, code: nextCode('PX', d), type: 'OUT', vid, qty, d, partner: ['Cửa hàng Quận 1', 'Cửa hàng Hà Nội', 'Bán online'][rnd(3)], note: 'Xuất bán lẻ', by: rnd(2) ? 1 : 2 });
      }
      variants.push(`  (${vid}, ${id}, ${q(size)}, ${q(cname)}, ${q(chex)}, ${qin}, ${qout}, ${qin - qout})`);
    }
  }
});

push('INSERT INTO products (id, code, name, category, gender, material, price, description, image_url, status, is_deleted, deleted_at, deleted_by) VALUES');
push(products.join(',\n') + ';');
push();
push('INSERT INTO product_variants (id, product_id, size, color, color_hex, quantity_in, quantity_out, quantity_stock) VALUES');
push(variants.join(',\n') + ';');
push();
txns.sort((a, b) => a.d.localeCompare(b.d) || a.id - b.id);
push('INSERT INTO inventory_transactions (id, code, type, variant_id, quantity, txn_date, partner, note, created_by, created_at) VALUES');
push(txns.map((t) => `  (${t.id}, ${q(t.code)}, ${q(t.type)}, ${t.vid}, ${t.qty}, ${q(t.d)}, ${q(t.partner)}, ${q(t.note)}, ${t.by}, ${q(t.d + ' 08:00:00')})`).join(',\n') + ';');
push();
push('COMMIT;');

fs.writeFileSync(path.join(__dirname, 'seed.sql'), lines.join('\n') + '\n', 'utf8');
console.log(`seed.sql: ${P.length} products, ${variants.length} variants, ${txns.length} transactions`);
