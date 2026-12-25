import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Heart, User, ShoppingBag, Menu, Search, X, LogOut, LayoutDashboard, ChevronRight, Snowflake, Gift } from 'lucide-react';
import { NAV, navParams } from '../lib/constants';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';

export function Logo({ className = '' }) {
  return (
    <Link to="/" aria-label="NOELIQ - Trang chủ" className={`inline-block bg-noel px-3 py-2.5 text-[15px] font-black leading-none tracking-[0.18em] text-white ${className}`}>
      NOELIQ
    </Link>
  );
}

export default function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { favorites, cartCount, setCartOpen, setMenuOpen, menuOpen } = useShop();
  const { user, logout } = useAuth();
  const isHome = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [openKey, setOpenKey] = useState(null);
  const [q, setQ] = useState('');
  const [acc, setAcc] = useState(false);
  const accRef = useRef(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => { setOpenKey(null); setAcc(false); }, [pathname]);
  useEffect(() => {
    const h = (e) => accRef.current && !accRef.current.contains(e.target) && setAcc(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const transparent = isHome && !scrolled && !openKey;
  const bar = transparent
    ? 'bg-gradient-to-b from-black/45 to-transparent text-white'
    : 'bg-white/85 text-ink shadow-[0_1px_0_rgba(0,0,0,.08)] backdrop-blur-md';
  const active = NAV.find((n) => n.key === openKey);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/products${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${bar}`} onMouseLeave={() => setOpenKey(null)}>
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-6 px-4 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Danh mục chính">
          {NAV.map((n) => (
            <Link
              key={n.key}
              to={`/products?${navParams(n.key)}`}
              onMouseEnter={() => setOpenKey(n.key)}
              onFocus={() => setOpenKey(n.key)}
              className={`link-underline py-5 text-[13px] font-bold tracking-wider ${openKey === n.key ? 'active' : ''}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <form onSubmit={submit} role="search" className="ml-auto hidden max-w-[320px] flex-1 md:block">
          <label className={`flex items-center gap-2 rounded-full px-4 py-2 transition ${transparent ? 'bg-white/25 text-white placeholder-white' : 'bg-studio text-ink'} focus-within:ring-2 focus-within:ring-noel/40`}>
            <Search size={16} aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Bạn đang tìm sản phẩm gì?"
              aria-label="Tìm kiếm sản phẩm"
              className={`w-full bg-transparent text-sm outline-none ${transparent ? 'placeholder:text-white/90' : 'placeholder:text-gray-500'}`}
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link to="/favorites" aria-label="Yêu thích" className="relative rounded-full p-2 transition hover:bg-black/10">
            <Heart size={22} />
            {favorites.length > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-noel px-1 text-[10px] font-bold text-white">{favorites.length}</span>}
          </Link>
          <div className="relative" ref={accRef}>
            {user ? (
              <button aria-label="Tài khoản" onClick={() => setAcc((v) => !v)} className="rounded-full p-2 transition hover:bg-black/10"><User size={22} /></button>
            ) : (
              <Link to="/login" aria-label="Đăng nhập" className="block rounded-full p-2 transition hover:bg-black/10"><User size={22} /></Link>
            )}
            {acc && user && (
              <div className="absolute right-0 top-full mt-2 w-60 animate-slideDown rounded-lg bg-white py-2 text-ink shadow-xl ring-1 ring-black/5">
                <div className="border-b px-4 pb-2">
                  <p className="text-sm font-bold">{user.fullName}</p>
                  <p className="text-xs text-gray-500">{user.roleLabel} · {user.email}</p>
                </div>
                <Link to="/admin" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-studio"><LayoutDashboard size={16} /> Trang quản lý</Link>
                <button onClick={async () => { await logout(); navigate('/login'); }} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-noel hover:bg-studio"><LogOut size={16} /> Đăng xuất</button>
              </div>
            )}
          </div>
          <button aria-label="Giỏ hàng" onClick={() => setCartOpen(true)} className="relative rounded-full p-2 transition hover:bg-black/10">
            <ShoppingBag size={22} />
            {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-noel px-1 text-[10px] font-bold text-white">{cartCount}</span>}
          </button>
          <button aria-label="Menu" onClick={() => setMenuOpen(true)} className="rounded-full p-2 transition hover:bg-black/10"><Menu size={22} /></button>
        </div>
      </div>

      {/* Mega-menu */}
      {active && (
        <div className="hidden animate-slideDown border-t border-gray-100 bg-white text-ink shadow-xl lg:block" onMouseEnter={() => setOpenKey(active.key)}>
          <div className="mx-auto grid max-w-[1600px] grid-cols-5 gap-8 px-8 py-8">
            {active.groups.map((g) => (
              <div key={g.title}>
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">{g.title}</p>
                <ul className="space-y-2">
                  {g.items.map((it) => (
                    <li key={it}>
                      <Link to={`/products?${navParams(active.key)}&category=${encodeURIComponent(it)}`} className="text-sm text-ink transition hover:text-noel hover:underline">{it}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <Link to={`/products?${navParams(active.key)}`} className="col-span-1 flex flex-col justify-end rounded bg-noel p-5 text-white transition hover:bg-noel-dark">
              <Gift size={26} />
              <p className="mt-3 text-lg font-black leading-tight">Quà Giáng sinh {active.label}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold">Xem tất cả <ChevronRight size={14} /></span>
            </Link>
          </div>
        </div>
      )}
      {menuOpen && <MenuDrawer onClose={() => setMenuOpen(false)} />}
    </header>
  );
}

function MenuDrawer({ onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="fixed inset-0 z-[80] text-ink">
      <div className="absolute inset-0 animate-fadeIn bg-black/40" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-[340px] max-w-full animate-slideLeft flex-col overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <span className="text-sm font-bold tracking-wider">MENU</span>
          <button onClick={onClose} aria-label="Đóng menu" className="rounded-full p-2 hover:bg-studio"><X size={20} /></button>
        </div>
        {NAV.map((n) => (
          <details key={n.key} className="group border-b py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold tracking-wider">{n.label}<ChevronRight size={16} className="transition group-open:rotate-90" /></summary>
            <ul className="mt-3 space-y-2 pl-2">
              <li><NavLink onClick={onClose} to={`/products?${navParams(n.key)}`} className="text-sm font-semibold text-noel">Xem tất cả {n.label}</NavLink></li>
              {[...new Set(n.groups.flatMap((g) => g.items))].map((it) => (
                <li key={it}><Link onClick={onClose} to={`/products?${navParams(n.key)}&category=${encodeURIComponent(it)}`} className="text-sm text-gray-700 hover:text-noel">{it}</Link></li>
              ))}
            </ul>
          </details>
        ))}
        <Link onClick={onClose} to="/favorites" className="border-b py-3 text-sm font-semibold">Sản phẩm yêu thích</Link>
        <div className="mt-6 space-y-2">
          {user ? (
            <>
              <Link onClick={onClose} to="/admin" className="btn btn-dark w-full">Trang quản lý</Link>
              <button className="btn btn-outline w-full" onClick={async () => { await logout(); onClose(); navigate('/login'); }}>Đăng xuất</button>
            </>
          ) : (
            <Link onClick={onClose} to="/login" className="btn btn-primary w-full">Đăng nhập</Link>
          )}
        </div>
      </aside>
    </div>
  );
}

export function Announcement() {
  const [hidden, setHidden] = useState(() => sessionStorage.getItem('noeliq:ann') === '1');
  if (hidden) return null;
  return (
    <div className="fixed left-1/2 top-[76px] z-30 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 animate-slideDown items-center gap-2 rounded-full bg-ink/90 py-1.5 pl-4 pr-1.5 text-xs font-medium text-white shadow-lg backdrop-blur">
      <Snowflake size={14} className="shrink-0 text-white" />
      <span className="truncate">Giáng sinh 2026 · Freeship đơn từ 599.000₫</span>
      <button onClick={() => { sessionStorage.setItem('noeliq:ann', '1'); setHidden(true); }} aria-label="Tắt thông báo" className="grid h-6 w-6 shrink-0 place-items-center rounded-full hover:bg-white/20"><X size={14} /></button>
    </div>
  );
}
