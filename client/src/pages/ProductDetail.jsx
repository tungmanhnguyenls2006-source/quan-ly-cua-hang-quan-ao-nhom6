import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { ProductImage } from '../components/Garment';
import { FavButton } from '../components/ProductCard';
import { Purchase } from '../components/QuickView';
import { Spinner, Empty } from '../components/ui';
import { fmtVND, GENDERS, AGE_GROUPS } from '../lib/constants';

export default function ProductDetail() {
  const { code } = useParams();
  const [p, setP] = useState(null);
  const [colorIndex, setColorIndex] = useState(0);
  const [err, setErr] = useState('');
  useEffect(() => { setP(null); setColorIndex(0); setErr(''); api(`/shop/products/${encodeURIComponent(code)}`).then((d) => setP(d.product)).catch((e) => setErr(e.message)); }, [code]);
  return (
    <main className="mx-auto max-w-[1300px] px-4 pb-10 pt-24 lg:px-8">
      {err && <Empty>{err} · <Link className="underline" to="/products">Quay lại cửa hàng</Link></Empty>}
      {!p && !err && <div className="grid place-items-center py-24"><Spinner className="text-noel" /></div>}
      {p && (
        <div className="grid gap-10 md:grid-cols-2">
          <div className="aspect-[3/4] bg-studio"><ProductImage product={{ ...p, imageUrl: p.colors[colorIndex]?.imageUrl || p.imageUrl }} color={p.colors[colorIndex]?.hex} /></div>
          <div>
            <p className="text-xs text-gray-500">{AGE_GROUPS[p.ageGroup]} · {GENDERS[p.gender]} · {p.category} · Mã {p.code}</p>
            <div className="mt-1 flex items-start justify-between gap-4"><h1 className="text-2xl font-black leading-tight">{p.name}</h1><FavButton code={p.code} /></div>
            <p className="mb-4 mt-2 text-2xl font-bold">{fmtVND(p.price)}</p>
            <Purchase product={p} onColorChange={setColorIndex} />
            <dl className="mt-8 divide-y border-y text-sm">
              <div className="flex gap-4 py-3"><dt className="w-28 font-semibold">Mô tả</dt><dd className="text-gray-700">{p.description || '—'}</dd></div>
              <div className="flex gap-4 py-3"><dt className="w-28 font-semibold">Chất liệu</dt><dd className="text-gray-700">{p.material || '—'}</dd></div>
              <div className="flex gap-4 py-3"><dt className="w-28 font-semibold">Giao hàng</dt><dd className="text-gray-700">Freeship đơn từ 599.000₫. Đổi trả trong 30 ngày.</dd></div>
            </dl>
          </div>
        </div>
      )}
    </main>
  );
}
