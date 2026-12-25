import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { GENDERS, AGE_GROUPS, PRODUCT_GROUPS } from '../lib/constants';
import { ProductGrid } from '../components/ProductCard';
import QuickView from '../components/QuickView';
import { Spinner, Empty } from '../components/ui';
import { useShop } from '../context/ShopContext';
import { Heart } from 'lucide-react';

export default function Products({ favoritesOnly = false }) {
  const [sp, setSp] = useSearchParams();
  const { favorites } = useShop();
  const gender = sp.get('gender') || '';
  const ageGroup = sp.get('ageGroup') || '';
  const category = sp.get('category') || '';
  const group = sp.get('group') || '';
  const q = sp.get('q') || '';
  const sort = sp.get('sort') || '';
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  const [qv, setQv] = useState(null);
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    let active = true;
    setCategories([]);
    api('/shop/categories', { query: { gender, ageGroup } }).then((d) => { if (active) setCategories(d.items); }).catch(() => {});
    return () => { active = false; };
  }, [gender, ageGroup]);

  useEffect(() => {
    setItems(null); setErr('');
    api('/shop/products', { query: { gender, ageGroup, group, category, q, sort } }).then((d) => setItems(d.items)).catch((e) => setErr(e.message));
  }, [gender, ageGroup, group, category, q, sort]);

  const shown = useMemo(() => (items && favoritesOnly ? items.filter((p) => favorites.includes(p.code)) : items), [items, favoritesOnly, favorites]);
  const set = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k === 'gender' || k === 'ageGroup') { n.delete('group'); n.delete('category'); } if (k === 'group') n.delete('category'); setSp(n); };
  const title = favoritesOnly ? 'Sản phẩm yêu thích' : q ? `Kết quả cho “${q}”` : category || (gender ? `Thời trang ${GENDERS[gender]}` : ageGroup ? `Thời trang ${AGE_GROUPS[ageGroup]}` : 'Tất cả sản phẩm');

  return (
    <main className="mx-auto max-w-[1600px] px-4 pb-10 pt-24 lg:px-8">
      <nav className="mb-2 text-xs text-gray-500" aria-label="Breadcrumb"><Link to="/" className="hover:underline">Trang chủ</Link> / {title}</nav>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight md:text-3xl">{favoritesOnly && <Heart className="fill-noel text-noel" />}{title}{shown && <span className="text-base font-medium text-gray-500">({shown.length})</span>}</h1>
        {!favoritesOnly && (
          <div className="flex flex-wrap gap-2">
            <select aria-label="Độ tuổi" className="input !w-auto" value={ageGroup} onChange={(e) => set('ageGroup', e.target.value)}>
              <option value="">Tất cả độ tuổi</option>{Object.entries(AGE_GROUPS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select aria-label="Giới tính" className="input !w-auto" value={gender} onChange={(e) => set('gender', e.target.value)}>
              <option value="">Tất cả giới tính</option>
              {['WOMEN', 'MEN', 'UNISEX'].map((g) => <option key={g} value={g}>{GENDERS[g]}</option>)}
            </select>
            <select aria-label="Nhóm sản phẩm" className="input !w-auto" value={group} onChange={(e) => set('group', e.target.value)}>
              <option value="">Tất cả nhóm sản phẩm</option>{PRODUCT_GROUPS.map((g) => <option key={g}>{g}</option>)}
            </select>
            <select aria-label="Danh mục" className="input !w-auto" value={category} onChange={(e) => set('category', e.target.value)}>
              <option value="">Tất cả danh mục</option>
              {categories.filter((c) => !group || c.groupName === group).map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
            <select aria-label="Sắp xếp" className="input !w-auto" value={sort} onChange={(e) => set('sort', e.target.value)}>
              <option value="">Mặc định</option><option value="new">Mới nhất</option><option value="price-asc">Giá tăng dần</option><option value="price-desc">Giá giảm dần</option>
            </select>
          </div>
        )}
      </div>
      {err && <Empty>{err}</Empty>}
      {!shown && !err && <div className="grid place-items-center py-24"><Spinner className="text-noel" /></div>}
      {shown && shown.length === 0 && <Empty>{favoritesOnly ? 'Bạn chưa thêm sản phẩm yêu thích nào. Nhấn vào biểu tượng trái tim để lưu sản phẩm.' : 'Không tìm thấy sản phẩm phù hợp.'}</Empty>}
      {shown && shown.length > 0 && <ProductGrid items={shown} onQuickView={setQv} />}
      {qv && <QuickView product={qv} onClose={() => setQv(null)} />}
    </main>
  );
}
