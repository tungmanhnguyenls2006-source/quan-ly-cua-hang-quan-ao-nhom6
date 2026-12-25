import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, Trash2, Boxes, PackagePlus, PackageMinus, History, Users, KeyRound, LogOut, Store, ShieldCheck, ShieldX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/Header';
import { Badge } from '../components/ui';

const ITEMS = [
  { to: '/admin', end: true, label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/admin/products', label: 'Sản phẩm', icon: Package, perm: 'PRODUCT_VIEW' },
  { to: '/admin/products/trash', label: 'Sản phẩm đã xóa', icon: Trash2, perm: 'PRODUCT_MANAGE' },
  { to: '/admin/inventory', label: 'Tồn kho', icon: Boxes, any: ['INVENTORY_VIEW', 'STOCK_IN', 'STOCK_OUT'] },
  { to: '/admin/stock-in', label: 'Lập phiếu nhập', icon: PackagePlus, perm: 'STOCK_IN' },
  { to: '/admin/stock-out', label: 'Lập phiếu xuất', icon: PackageMinus, perm: 'STOCK_OUT' },
  { to: '/admin/transactions', label: 'Lịch sử nhập – xuất', icon: History, perm: 'INVENTORY_VIEW' },
  { to: '/admin/staff', label: 'Tài khoản nhân viên', icon: Users, admin: true },
  { to: '/admin/change-password', label: 'Đổi mật khẩu', icon: KeyRound },
];

export function Forbidden() {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-xl border bg-white p-10 text-center">
      <ShieldX size={56} className="mx-auto text-noel" />
      <h1 className="mt-4 text-2xl font-black">403 – Không đủ quyền</h1>
      <p className="mt-2 text-sm text-gray-600">Tài khoản của bạn không được phép truy cập chức năng này.</p>
      <Link to="/admin" className="btn btn-dark mt-6">Về trang tổng quan</Link>
    </div>
  );
}

export function Guard({ perm, any, admin, children }) {
  const { user, can, isAdmin } = useAuth();
  if (!user) return null;
  const ok = (!admin || isAdmin) && (!perm || can(perm)) && (!any || any.some(can));
  return ok ? children : <Forbidden />;
}

export default function AdminLayout() {
  const { user, logout, can, isAdmin } = useAuth();
  const navigate = useNavigate();
  const visible = ITEMS.filter((i) => (!i.admin || isAdmin) && (!i.perm || can(i.perm)) && (!i.any || i.any.some(can)));
  const doLogout = async () => { await logout(); navigate('/login', { replace: true }); };
  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-white md:flex">
        <div className="border-b p-5"><Logo /><p className="mt-2 text-xs text-gray-500">Hệ thống quản lý nội bộ</p></div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Chức năng quản lý">
          {visible.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-noel text-white' : 'text-gray-700 hover:bg-gray-100'}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-2 border-t p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className={isAdmin ? 'text-noel' : 'text-pine'} />
            <div className="min-w-0"><p className="truncate text-sm font-bold">{user.fullName}</p><p className="truncate text-xs text-gray-500">{user.email}</p></div>
          </div>
          <Badge tone={isAdmin ? 'red' : 'green'}>Vai trò: {user.roleLabel}</Badge>
          <Link to="/" className="btn btn-outline w-full"><Store size={16} /> Xem cửa hàng</Link>
          <button onClick={doLogout} className="btn btn-dark w-full"><LogOut size={16} /> Đăng xuất</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        {/* thanh trên mobile */}
        <div className="sticky top-0 z-20 flex items-center gap-2 overflow-x-auto border-b bg-white px-3 py-2 md:hidden">
          {visible.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${isActive ? 'bg-noel text-white' : 'bg-gray-100'}`}>{label}</NavLink>
          ))}
          <button onClick={doLogout} className="shrink-0 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">Đăng xuất</button>
        </div>
        <main className="mx-auto max-w-[1400px] p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
