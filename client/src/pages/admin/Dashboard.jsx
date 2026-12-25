import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Boxes, AlertTriangle, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { fmtDate } from '../../lib/constants';
import { Badge } from '../../components/ui';

export default function Dashboard() {
  const { user, can, isAdmin } = useAuth();
  const [products, setProducts] = useState(null);
  const [stock, setStock] = useState(null);
  const [txns, setTxns] = useState(null);

  useEffect(() => {
    if (can('PRODUCT_VIEW')) api('/products').then((d) => setProducts(d.total)).catch(() => {});
    if (can('INVENTORY_VIEW')) {
      api('/inventory/stock').then(setStock).catch(() => {});
      api('/inventory/transactions', { query: { limit: 6 } }).then(setTxns).catch(() => {});
    }
  }, [can]);

  const totalStock = stock?.products.reduce((s, p) => s + p.totalStock, 0);
  const low = stock?.items.filter((i) => i.quantityStock <= 10).length;
  const Card = ({ icon: Icon, label, value, tone }) => (
    <div className="card flex items-center gap-4 p-5"><div className={`grid h-12 w-12 place-items-center rounded-lg ${tone}`}><Icon size={22} /></div>
      <div><p className="text-2xl font-black">{value ?? '—'}</p><p className="text-xs font-medium text-gray-500">{label}</p></div></div>
  );

  return (
    <div>
      <h1 className="text-2xl font-black">Xin chào, {user.fullName}</h1>
      <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">Bạn đang đăng nhập với vai trò <Badge tone={isAdmin ? 'red' : 'green'}>{user.roleLabel}</Badge></p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {can('PRODUCT_VIEW') && <Card icon={Package} label="Sản phẩm đang hoạt động" value={products} tone="bg-noel-light text-noel" />}
        {can('INVENTORY_VIEW') && <>
          <Card icon={Boxes} label="Tổng tồn kho (cái)" value={totalStock} tone="bg-pine-light text-pine" />
          <Card icon={AlertTriangle} label="Biến thể tồn ≤ 10" value={low} tone="bg-amber-100 text-amber-700" />
        </>}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b px-5 py-3"><h2 className="font-bold">Giao dịch kho gần đây</h2>{can('INVENTORY_VIEW') && <Link to="/admin/transactions" className="text-sm font-semibold text-noel">Xem tất cả</Link>}</div>
          {!can('INVENTORY_VIEW') && <p className="p-5 text-sm text-gray-500">Bạn không được phân quyền xem lịch sử kho.</p>}
          {txns && (
            <ul className="divide-y">
              {txns.items.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  {t.type === 'IN' ? <ArrowDownToLine size={18} className="text-pine" /> : <ArrowUpFromLine size={18} className="text-noel" />}
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{t.productName}</p><p className="text-xs text-gray-500">{t.color} · {t.size} · {t.code}</p></div>
                  <Badge tone={t.type === 'IN' ? 'green' : 'red'}>{t.type === 'IN' ? '+' : '−'}{t.quantity}</Badge>
                  <span className="w-20 text-right text-xs text-gray-500">{fmtDate(t.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="border-b px-5 py-3"><h2 className="font-bold">Chức năng của bạn</h2></div>
          <ul className="space-y-2 p-5 text-sm">
            {[['PRODUCT_VIEW', 'Xem, tìm kiếm, lọc sản phẩm'], ['PRODUCT_MANAGE', 'Thêm / sửa / xóa mềm / khôi phục sản phẩm & biến thể'], ['STOCK_IN', 'Lập phiếu nhập kho'], ['STOCK_OUT', 'Lập phiếu xuất kho'], ['INVENTORY_VIEW', 'Xem tồn kho & lịch sử nhập – xuất']].map(([p, l]) => (
              <li key={p} className={can(p) ? 'text-ink' : 'text-gray-400 line-through'}>{can(p) ? '✓' : '✕'} {l}</li>
            ))}
            <li className={isAdmin ? 'text-ink' : 'text-gray-400 line-through'}>{isAdmin ? '✓' : '✕'} Quản lý tài khoản nhân viên</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
