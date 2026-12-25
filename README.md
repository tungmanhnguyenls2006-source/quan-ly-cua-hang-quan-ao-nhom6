# NOELIQ – Website cửa hàng quần áo & hệ thống quản lý nội bộ (chủ đề Giáng sinh)

Ứng dụng full-stack: storefront phong cách **UNIQLO Việt Nam** (đổi thương hiệu thành **NOELIQ**, chủ đề Giáng sinh) + trang quản lý nội bộ (sản phẩm, biến thể, kho, nhân viên) với phân quyền kiểm tra **ở backend**.

| Lớp | Công nghệ |
|---|---|
| Frontend (`client/`) | React 18 (Vite) · React Router · Tailwind CSS · Lucide React |
| Backend (`server/`) | Node.js · Express · JWT trong cookie httpOnly · bcrypt (`bcryptjs`) |
| Database | SQL trực tiếp – `server/database/schema.sql` + `seed.sql`, chạy bằng SQLite (`better-sqlite3`), không dùng ORM/BaaS/dịch vụ bên thứ ba |

> Dùng `bcryptjs` (thuật toán bcrypt thuần JS) để cài đặt trên Windows không cần build native. Có thể thay bằng `bcrypt` mà không đổi code logic.

## 1. Cài đặt & chạy

Yêu cầu: Node.js ≥ 18.

```bash
# 1) Backend  (http://localhost:4000)
cd server
npm install
npm start            # lần chạy đầu tự tạo database/noeliq.db từ schema.sql + seed.sql

# 2) Frontend (http://localhost:5173) – mở terminal thứ hai
cd client
npm install
npm run dev
```

Mở **http://localhost:5173** (Vite tự proxy `/api` → `localhost:4000`).

**Chạy 1 cổng (production-like):** `cd client && npm run build`, rồi `cd ../server && npm start` → mở http://localhost:4000 (Express phục vụ luôn `client/dist`).

Lệnh hữu ích (trong `server/`):

| Lệnh | Tác dụng |
|---|---|
| `npm run db:reset` | Xóa DB và nạp lại `schema.sql` + `seed.sql` |
| `npm run db:seed-gen` | Sinh lại `seed.sql` (cùng dữ liệu xác định) |
| `npm test` | Chạy bộ kiểm thử tích hợp API trên DB tạm (12 nhóm, bao phủ US-01…US-20) |

Biến môi trường (tùy chọn): `PORT`, `JWT_SECRET`, `DB_FILE`, `CLIENT_ORIGIN`, `NODE_ENV=production` (tắt trả mã khôi phục mật khẩu trong response).

## 2. Tài khoản mẫu

| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Quản lý (ADMIN) | `admin@noeliq.vn` | `Admin@123` | Toàn quyền, thấy "Tài khoản nhân viên" |
| Nhân viên (STAFF) | `staff@noeliq.vn` | `Staff@123` | Quyền: xem SP, nhập kho, xuất kho, xem tồn/lịch sử |
| Nhân viên bị khóa | `locked@noeliq.vn` | `Staff@123` | Đăng nhập bị từ chối |

Cũng có thể đăng nhập bằng tên đăng nhập `admin` / `staff` / `locked`. Trang đăng nhập có nút điền nhanh tài khoản demo.

Dữ liệu mẫu: **21 sản phẩm** (19 đang bán, 1 ngừng bán, 1 xóa mềm), **175 biến thể** Size/Màu, **516 phiếu nhập – xuất** lịch sử.

**Quên mật khẩu (US-04):** không có dịch vụ email/SMS thật; ở chế độ dev, mã 6 số được in ra console server **và** hiển thị trên màn hình (`devCode`). Mã có hạn 10 phút, dùng một lần, tối đa 5 lần nhập sai.

## 3. Phân quyền

`users.role` = `ADMIN` (Quản lý) hoặc `STAFF` (Nhân viên). Nhân viên có thêm `users.permissions` (Quản lý phân công khi tạo/sửa tài khoản):

| Quyền | Cho phép |
|---|---|
| `PRODUCT_VIEW` | Xem / tìm kiếm / lọc danh sách sản phẩm |
| `PRODUCT_MANAGE` | Thêm, sửa, xóa mềm, khôi phục sản phẩm; quản lý biến thể |
| `STOCK_IN` / `STOCK_OUT` | Lập phiếu nhập / xuất kho |
| `INVENTORY_VIEW` | Xem tồn kho & lịch sử nhập – xuất |

Middleware ở `server/src/middleware/auth.js` (`authenticate`, `requireRole`, `requirePerm`): mỗi request đều đọc lại user từ DB (khóa tài khoản / đổi quyền có hiệu lực ngay) và JWT bị thu hồi khi đăng xuất. Giao diện chỉ **ẩn** thêm, không phải lớp bảo vệ duy nhất.

## 4. Cấu trúc thư mục

```
noeliq/
├─ server/
│  ├─ database/  schema.sql · seed.sql · generate-seed.js · db.js · reset.js
│  ├─ src/       index.js · app.js · utils.js
│  │  ├─ middleware/auth.js
│  │  └─ routes/ auth.js · products.js · inventory.js · users.js · shop.js
│  └─ test/smoke.test.js
└─ client/
   └─ src/
      ├─ pages/        Home · Products · ProductDetail · Login · ForgotPassword
      │  └─ admin/     Dashboard · AdminProducts · AdminTrash · AdminInventory · StockSlip · AdminTransactions · AdminStaff · ChangePassword
      ├─ layouts/      StoreLayout · AdminLayout (+ Guard 403)
      ├─ components/   Header (mega-menu) · ProductCard · QuickView · CartDrawer · Snowfall · Garment (SVG) · ui
      └─ context/      AuthContext · ShopContext (yêu thích, giỏ hàng, tuyết)
```

## 5. Schema SQL (5 bảng – `server/database/schema.sql`)

`users` · `password_resets` · `products` · `product_variants` · `inventory_transactions` – đều có `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE` (email, username, mã sản phẩm, `(product_id,size,color)`, mã phiếu) và `CHECK` (role/status hợp lệ, `price >= 0`, `quantity > 0`, `quantity_stock >= 0`, `quantity_stock = quantity_in − quantity_out`, ràng buộc xóa mềm).

Nhập/xuất kho (`server/src/routes/inventory.js` → `createTxn`) chạy trong **một SQL transaction** (`db.transaction`): cập nhật tồn biến thể + ghi phiếu cùng lúc; lệnh xuất dùng `UPDATE … WHERE quantity_stock >= ?` nên không thể âm kể cả khi gọi đồng thời; lỗi thì rollback toàn bộ.

## 6. Giao diện Storefront (theo uniqlo.com/vn/vi)

- Logo vuông đỏ `#B91C1C` chữ trắng `NOELIQ`; nền trắng, nền ảnh studio `#F5F5F5`, chữ `#111111`, nhấn xanh thông `#14532D`.
- Header cố định: trong suốt chữ trắng đè lên hero → nền trắng/mờ kính chữ đen khi cuộn; menu `NỮ | NAM | TRẺ EM | EM BÉ` với gạch chân trượt + mega-menu; ô tìm kiếm dạng pill "Bạn đang tìm sản phẩm gì?"; 4 icon (Yêu thích, Tài khoản, Giỏ hàng, Menu); thanh thông báo nổi nhỏ có nút `×`.
- "Tìm theo danh mục": lưới 6 cột × 3 hàng (18 danh mục), hover phóng nhẹ & nâng lên; nút pill viền đen đảo màu khi hover.
- Lưới sản phẩm 4 cột sát nhau, ảnh 3:4 nền `#F5F5F5` (hover zoom + "XEM NHANH"), chấm chọn màu (đổi ảnh/màu), trái tim (nảy + tô đỏ), tên + giá VNĐ đậm.
- Dải collage 4 cột mùa Giáng sinh; nút bật/tắt tuyết rơi (tôn trọng `prefers-reduced-motion`).
- Ảnh sản phẩm là SVG vector sinh theo màu biến thể (không phụ thuộc ảnh/dịch vụ ngoài); nếu sản phẩm có `imageUrl` thì dùng ảnh đó.
- Giỏ hàng & yêu thích lưu ở localStorage (thanh toán nằm ngoài phạm vi 20 US).

## 7. Bảng đối chiếu User Story → nơi triển khai

Ký hiệu: **BE** = backend (`server/src/…`), **FE** = màn hình (`client/src/…`), **DB** = `server/database/schema.sql`.

### Nhóm High

| US | Nội dung | API (BE) | Màn hình (FE) | Ghi chú kiểm tra |
|---|---|---|---|---|
| **US-01** | Đăng nhập | `POST /api/auth/login` – `routes/auth.js` | `/login` – `pages/Login.jsx` | Sai thông tin → 401 + thông báo; tài khoản khóa → 403; sau đăng nhập menu admin chỉ hiện chức năng đúng vai trò/quyền (`layouts/AdminLayout.jsx`) |
| **US-02** | Đăng xuất | `POST /api/auth/logout` (xóa cookie + thu hồi JWT) | Nút "Đăng xuất" trong sidebar admin / menu tài khoản header | Chuyển về `/login`; `RequireAuth` trong `App.jsx` + `authenticate` chặn truy cập lại (token cũ trả 401) |
| **US-05** | Xem danh sách sản phẩm | `GET /api/products` (`PRODUCT_VIEW`) | `/admin/products` – `AdminProducts.jsx` | Cột tên, mã, danh mục, giá, trạng thái; sản phẩm `is_deleted=1` không xuất hiện |
| **US-08** | Thêm sản phẩm | `POST /api/products` (`PRODUCT_MANAGE`) | Nút "Thêm sản phẩm" → `ProductForm` | Validate bắt buộc/định dạng; mã trùng → 400 "Mã sản phẩm đã tồn tại" (UNIQUE ở DB) |
| **US-09** | Cập nhật sản phẩm | `PUT /api/products/:id` | Nút ✎ trên dòng sản phẩm | Form nạp sẵn dữ liệu hiện tại; mã sản phẩm khóa không đổi |
| **US-10** | Biến thể Size + màu | `POST/PUT/DELETE /api/products/:id/variants[/:vid]` | Nút "Biến thể" → `VariantManager` | UNIQUE `(product_id,size,color)` + kiểm tra không phân biệt hoa/thường; mỗi biến thể có `quantity_in/out/stock` riêng |
| **US-13** | Lập phiếu nhập | `POST /api/inventory/receipts` (`STOCK_IN`) | `/admin/stock-in` – `StockSlip.jsx` (type IN) | Số lượng nguyên dương; modal xác nhận; tăng tồn đúng biến thể trong transaction; phiếu lưu ở `inventory_transactions` |
| **US-14** | Lập phiếu xuất | `POST /api/inventory/issues` (`STOCK_OUT`) | `/admin/stock-out` (type OUT) | Kiểm tra tồn trước khi xuất; vượt tồn → 409 "Không đủ tồn kho"; tồn không bao giờ âm (CHECK + điều kiện UPDATE) |
| **US-15** | Xem tồn kho | `GET /api/inventory/stock` | `/admin/inventory` – `AdminInventory.jsx` | Tồn theo sản phẩm → Size → màu; tổng sản phẩm = `SUM` biến thể; không âm |
| **US-17** | Xem tài khoản nhân viên | `GET /api/users` (chỉ `ADMIN`) | `/admin/staff` – `AdminStaff.jsx` | Tài khoản khóa có badge "Đã khóa"; STAFF → 403 |
| **US-18** | Tạo tài khoản nhân viên | `POST /api/users` (chỉ `ADMIN`) | Nút "Tạo tài khoản" | Validate username/email/SĐT/mật khẩu, chống trùng; role luôn `STAFF`, status `ACTIVE` |
| **US-20** | Kiểm soát quyền truy cập | `middleware/auth.js`: `authenticate`, `requireRole`, `requirePerm`; `GET /api/auth/me` | Badge vai trò trong sidebar; `Guard` + trang 403 (`AdminLayout.jsx`) | STAFF gõ thẳng `/admin/staff` → 403 ở FE **và** API `/api/users` trả 403; mọi route kiểm tra ở backend |

### Nhóm Medium

| US | Nội dung | API (BE) | Màn hình (FE) | Ghi chú kiểm tra |
|---|---|---|---|---|
| **US-03** | Đổi mật khẩu | `POST /api/auth/change-password` | `/admin/change-password` – `ChangePassword.jsx` | Kiểm tra mật khẩu hiện tại, xác nhận trùng khớp, quy tắc mật khẩu, khác mật khẩu cũ |
| **US-04** | Khôi phục mật khẩu | `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`; bảng `password_resets` | `/forgot-password` (link "Quên mật khẩu?" ở `/login`) | Email hoặc SĐT; mã 6 số hash SHA-256, hết hạn 10 phút, dùng 1 lần, khóa sau 5 lần sai |
| **US-06** | Tìm kiếm sản phẩm | `GET /api/products?q=` | Ô tìm kiếm + nút `×` xóa trong `/admin/products` | Theo tên hoặc mã; không có kết quả → "Không tìm thấy sản phẩm phù hợp với từ khóa…" |
| **US-07** | Lọc sản phẩm | `GET /api/products?category&material&size&color&minPrice&maxPrice&status`; `GET /api/products/meta` | Bộ lọc dưới ô tìm kiếm + "Xóa tất cả điều kiện lọc" | Kết hợp nhiều điều kiện; rỗng → thông báo không tìm thấy |
| **US-11** | Xóa mềm | `DELETE /api/products/:id` (cần `confirm:true`) | Nút 🗑 → hộp thoại xác nhận | Chỉ đặt `is_deleted=1, deleted_at`; biến thể & lịch sử còn nguyên |
| **US-12** | Khôi phục sản phẩm đã xóa | `GET /api/products?deleted=true`, `POST /api/products/:id/restore` | `/admin/products/trash` – `AdminTrash.jsx` | Xem danh sách đã xóa → xác nhận → sản phẩm quay lại danh sách hoạt động |
| **US-16** | Lịch sử nhập – xuất | `GET /api/inventory/transactions` (`INVENTORY_VIEW`) | `/admin/transactions` – `AdminTransactions.jsx` | Hiển thị thời gian, sản phẩm/biến thể, SL, loại, người thực hiện; lọc theo ngày, sản phẩm/biến thể, loại; có phân trang |
| **US-19** | Khóa tài khoản nhân viên | `POST /api/users/:id/lock` (và `/unlock`), chỉ `ADMIN`, cần `confirm:true` | Nút "Khóa" → hộp thoại xác nhận | Tài khoản khóa không đăng nhập được, phiên đang mở cũng bị chặn ngay; dữ liệu giữ nguyên; không thể khóa Quản lý/chính mình |

## 8. Kiểm thử

`cd server && npm test` chạy API thật trên DB tạm và kiểm tra: đăng nhập/đăng xuất/thu hồi token, phân quyền 401/403, danh sách + tìm kiếm + lọc, xóa mềm/khôi phục, biến thể không trùng, nhập/xuất kho (số lượng không hợp lệ, vượt tồn, tồn không âm, tổng tồn = tổng biến thể), lịch sử, tạo/khóa nhân viên, đổi mật khẩu, khôi phục mật khẩu (hết hạn, dùng một lần).

## 9. Chuyển sang MySQL / SQL Server

SQL viết chuẩn, chỉ cần đổi: `INTEGER PRIMARY KEY AUTOINCREMENT` → `AUTO_INCREMENT`/`IDENTITY`; `TEXT` → `VARCHAR/NVARCHAR`; `datetime('now')` → `CURRENT_TIMESTAMP`/`GETDATE()`; `COLLATE NOCASE` → collation không phân biệt hoa/thường mặc định; thay `PRAGMA` bằng cấu hình tương ứng; `db.transaction` → transaction của driver.
