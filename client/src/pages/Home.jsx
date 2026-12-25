import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api } from '../api';
import { CATEGORIES } from '../lib/constants';
import Garment from '../components/Garment';
import { ProductGrid } from '../components/ProductCard';
import QuickView from '../components/QuickView';
import { Spinner } from '../components/ui';

function Hero() {
  return (
    <section className="relative flex min-h-[620px] h-[92vh] items-center overflow-hidden bg-gradient-to-br from-noel-dark via-noel to-[#0b3a1f] text-white">
      <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, #fff 1.5px, transparent 2px), radial-gradient(circle at 70% 60%, #fff 1px, transparent 2px), radial-gradient(circle at 85% 20%, #fff 2px, transparent 3px)', backgroundSize: '120px 120px, 90px 90px, 160px 160px' }} />
      <div className="relative mx-auto grid w-full max-w-[1600px] items-center gap-10 px-6 pt-16 lg:grid-cols-2 lg:px-12">
        <div className="animate-fadeIn">
          <p className="mb-4 inline-block border border-white/60 px-3 py-1 text-xs font-bold tracking-[0.3em]">CHRISTMAS COLLECTION 2026</p>
          <h1 className="text-5xl font-black leading-[1.05] tracking-tight md:text-7xl">Ấm áp<br />mùa Giáng sinh</h1>
          <p className="mt-5 max-w-md text-base text-white/85">Áo lông vũ, áo len họa tiết bông tuyết, đồ ngủ gia đình và phụ kiện giữ ấm — thiết kế tối giản cho mùa lễ hội.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/products" className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-3 text-sm font-bold text-noel transition hover:bg-ink hover:text-white">MUA SẮM NGAY <ArrowRight size={16} /></Link>
            <Link to="/products?category=Đồ ngủ Giáng sinh" className="inline-flex items-center rounded-full border-2 border-white px-8 py-3 text-sm font-bold transition hover:bg-white hover:text-noel">ĐỒ NGỦ GIÁNG SINH</Link>
          </div>
        </div>
        <div className="relative hidden h-[480px] lg:block" aria-hidden>
          <Garment kind="sweater" color="#F3EBDD" name="Giáng sinh" className="absolute left-[8%] top-[5%] h-[330px] w-[250px] animate-floatY drop-shadow-2xl [--r:-6deg]" />
          <Garment kind="down" color="#14532D" className="absolute right-[6%] top-0 h-[360px] w-[270px] animate-floatY drop-shadow-2xl [--r:5deg] [animation-delay:1s]" />
          <Garment kind="beanie" color="#FFFFFF" className="absolute bottom-0 left-[34%] h-[200px] w-[160px] animate-floatY drop-shadow-2xl [--r:-3deg] [animation-delay:2s]" />
          <Garment kind="scarf" color="#B91C1C" className="absolute bottom-[4%] right-[2%] h-[210px] w-[160px] animate-floatY drop-shadow-2xl [--r:8deg] [animation-delay:3s]" />
        </div>
      </div>
    </section>
  );
}

function CategoryGrid() {
  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-16 lg:px-8" aria-labelledby="cat-h">
      <h2 id="cat-h" className="mb-8 text-center text-2xl font-black tracking-tight md:text-3xl">Tìm theo danh mục</h2>
      <div className="grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-3">
        {CATEGORIES.map((c) => (
          <Link key={c.name} to={`/products?category=${encodeURIComponent(c.name)}`} className="group block text-center">
            <div className="aspect-square overflow-hidden bg-studio transition duration-300 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.04] group-hover:shadow-xl">
              <Garment kind={c.kind} color={c.color} name={c.name} category={c.name} className="h-full w-full p-[10%]" />
            </div>
            <p className="mt-2 text-[13px] font-medium leading-tight group-hover:underline">{c.name}</p>
          </Link>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link to="/products" className="btn-pill inline-block">XEM TẤT CẢ DANH MỤC SẢN PHẨM</Link>
      </div>
    </section>
  );
}

const COLLAGE = [
  { t: 'Quà tặng ấm áp', s: 'Khăn · Mũ · Găng tay', bg: 'bg-noel', kind: 'scarf', color: '#FFFFFF', to: '/products?category=Khăn quàng' },
  { t: 'Đồ ngủ cả nhà', s: 'Họa tiết tuần lộc', bg: 'bg-pine', kind: 'onesie', color: '#B91C1C', to: '/products?category=Đồ ngủ Giáng sinh' },
  { t: 'Áo len bông tuyết', s: 'Len merino mềm mại', bg: 'bg-[#E8DFD0]', kind: 'sweater', color: '#B91C1C', to: '/products?category=Áo len', dark: true },
  { t: 'Áo khoác lông vũ', s: 'Nhẹ như không', bg: 'bg-ink', kind: 'down', color: '#B91C1C', to: '/products?category=Áo khoác lông vũ' },
];
function Collage() {
  return (
    <section className="mt-20" aria-label="Bộ sưu tập Giáng sinh">
      <h2 className="mb-6 text-center text-2xl font-black tracking-tight md:text-3xl">Mùa Giáng sinh của NOELIQ</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {COLLAGE.map((c) => (
          <Link key={c.t} to={c.to} className={`group relative block aspect-[3/4] overflow-hidden ${c.bg} ${c.dark ? 'text-ink' : 'text-white'}`}>
            <Garment kind={c.kind} color={c.color} name="Giáng sinh" className="absolute inset-0 h-full w-full p-[14%] transition-transform duration-700 group-hover:scale-110" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/40 to-transparent p-5">
              <p className="text-xl font-black text-white">{c.t}</p>
              <p className="text-sm text-white/85">{c.s}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-white underline opacity-0 transition group-hover:opacity-100">Khám phá <ArrowRight size={12} /></span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const [items, setItems] = useState(null);
  const [qv, setQv] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/shop/products', { query: { limit: 8, sort: 'new' } }).then((d) => setItems(d.items)).catch((e) => setErr(e.message)); }, []);
  return (
    <main>
      <Hero />
      <CategoryGrid />
      <section className="mx-auto mt-20 max-w-[1600px] px-4 lg:px-8" aria-labelledby="feat-h">
        <div className="mb-6 flex items-end justify-between">
          <h2 id="feat-h" className="text-2xl font-black tracking-tight md:text-3xl">Sản phẩm mới</h2>
          <Link to="/products" className="link-underline text-sm font-semibold">Xem tất cả</Link>
        </div>
        {err && <p className="py-10 text-center text-sm text-red-600">{err}</p>}
        {!items && !err && <div className="grid place-items-center py-20"><Spinner className="text-noel" /></div>}
        {items && <ProductGrid items={items} onQuickView={setQv} />}
      </section>
      <Collage />
      {qv && <QuickView product={qv} onClose={() => setQv(null)} />}
    </main>
  );
}
