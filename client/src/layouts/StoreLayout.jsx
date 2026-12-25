import { Outlet, Link } from 'react-router-dom';
import Header, { Announcement, Logo } from '../components/Header';
import Snowfall, { SnowToggle } from '../components/Snowfall';
import CartDrawer from '../components/CartDrawer';
import { NAV, navParams } from '../lib/constants';

function Footer() {
  return (
    <footer className="mt-20 bg-ink text-gray-300">
      <div className="mx-auto grid max-w-[1600px] gap-10 px-6 py-14 md:grid-cols-4 lg:px-8">
        <div>
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-gray-400">Thời trang mùa đông & Giáng sinh. Ấm áp, tối giản, dành cho mọi thành viên trong gia đình.</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-white">Mua sắm</p>
          <ul className="space-y-2 text-sm">{NAV.map((n) => <li key={n.key}><Link className="hover:text-white" to={`/products?${navParams(n.key)}`}>{n.label[0] + n.label.slice(1).toLowerCase()}</Link></li>)}</ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-white">Hỗ trợ</p>
          <ul className="space-y-2 text-sm"><li>Hotline: 1900 0000</li><li>Đổi trả trong 30 ngày</li><li>Freeship đơn từ 599.000₫</li></ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-white">Nội bộ</p>
          <ul className="space-y-2 text-sm"><li><Link className="hover:text-white" to="/login">Đăng nhập quản lý / nhân viên</Link></li></ul>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs text-gray-500">© 2026 NOELIQ · Dự án demo mô phỏng phong cách UNIQLO với chủ đề Giáng sinh.</p>
    </footer>
  );
}

export default function StoreLayout() {
  return (
    <div className="min-h-screen">
      <Header />
      <Announcement />
      <Snowfall />
      <SnowToggle />
      <CartDrawer />
      <Outlet />
      <Footer />
    </div>
  );
}
