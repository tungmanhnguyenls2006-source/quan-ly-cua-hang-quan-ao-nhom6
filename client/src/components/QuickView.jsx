import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { Modal } from './ui';
import { ProductImage } from './Garment';
import { Swatches, FavButton } from './ProductCard';
import { useShop } from '../context/ShopContext';
import { fmtVND } from '../lib/constants';

// Khối chọn màu / size / thêm vào giỏ dùng chung cho xem nhanh & trang chi tiết
export function Purchase({ product, onDone, onColorChange }) {
  const { addToCart } = useShop();
  const [ci, setCi] = useState(0);
  const [size, setSize] = useState(null);
  const [err, setErr] = useState('');
  const color = product.colors[ci];
  const add = () => {
    if (!size) return setErr('Vui lòng chọn size');
    addToCart({ code: product.code, name: product.name, price: product.price, color: color.name, colorHex: color.hex, size, category: product.category, imageUrl: color?.imageUrl || product.imageUrl });
    onDone?.();
  };
  return (
    <div>
      <div className="mb-4"><p className="label">Màu sắc: <span className="normal-case text-ink">{color?.name}</span></p>
        <Swatches colors={product.colors} active={ci} onPick={(i) => { setCi(i); setSize(null); onColorChange?.(i); }} size="lg" />
      </div>
      <div className="mb-4"><p className="label">Size</p>
        <div className="flex flex-wrap gap-2">
          {color?.sizes.map((s) => (
            <button key={s.size} disabled={!s.inStock} onClick={() => { setSize(s.size); setErr(''); }}
              className={`min-w-12 border px-3 py-2 text-sm font-semibold transition ${size === s.size ? 'border-ink bg-ink text-white' : 'border-gray-300 hover:border-ink'} disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-300 disabled:line-through`}>
              {s.size}
            </button>
          ))}
        </div>
        {err && <p className="mt-2 text-xs font-medium text-red-600">{err}</p>}
      </div>
      <button onClick={add} disabled={!product.inStock} className="btn btn-primary w-full py-3 text-sm"><ShoppingBag size={16} /> THÊM VÀO GIỎ HÀNG</button>
    </div>
  );
}

export default function QuickView({ product, onClose }) {
  const [ci, setCi] = useState(0);
  return (
    <Modal title={product.name} onClose={onClose} wide>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="aspect-[3/4] bg-studio"><ProductImage product={{ ...product, imageUrl: product.colors[ci]?.imageUrl || product.imageUrl }} color={product.colors[ci]?.hex} /></div>
        <div>
          <div className="flex items-start justify-between"><p className="text-xl font-bold">{fmtVND(product.price)}</p><FavButton code={product.code} /></div>
          <p className="mt-1 text-sm text-gray-600">{product.description}</p>
          <p className="mb-5 mt-1 text-xs text-gray-500">Chất liệu: {product.material || '—'} · Mã: {product.code}</p>
          <Purchase product={product} onDone={onClose} onColorChange={setCi} />
          <Link to={`/product/${product.code}`} onClick={onClose} className="mt-4 inline-block text-sm font-semibold underline">Xem chi tiết sản phẩm</Link>
        </div>
      </div>
    </Modal>
  );
}
