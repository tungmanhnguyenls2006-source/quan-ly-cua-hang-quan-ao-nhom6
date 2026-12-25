import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Eye } from 'lucide-react';
import { ProductImage } from './Garment';
import { useShop } from '../context/ShopContext';
import { fmtVND, GENDERS, AGE_GROUPS } from '../lib/constants';

export function Swatches({ colors, active, onHover, onPick, size = 'md' }) {
  const d = size === 'md' ? 'h-[18px] w-[18px]' : 'h-7 w-7';
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Chọn màu">
      {colors.map((c, i) => (
        <button
          key={c.name}
          type="button"
          role="radio"
          aria-checked={i === active}
          aria-label={c.name}
          title={c.name}
          onMouseEnter={() => onHover?.(i)}
          onMouseLeave={() => onHover?.(null)}
          onFocus={() => onHover?.(i)}
          onBlur={() => onHover?.(null)}
          onClick={() => onPick(i)}
          className={`rounded-full p-[2px] transition ${i === active ? 'ring-2 ring-ink' : 'ring-1 ring-transparent hover:ring-gray-400'}`}
        >
          <span className={`block rounded-full border border-black/15 ${d}`} style={{ background: c.hex }} />
        </button>
      ))}
    </div>
  );
}

export function FavButton({ code, className = '' }) {
  const { favorites, toggleFav } = useShop();
  const on = favorites.includes(code);
  const [pop, setPop] = useState(0);
  return (
    <button
      aria-label={on ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
      aria-pressed={on}
      onClick={() => { toggleFav(code); setPop((n) => n + 1); }}
      className={`p-1 ${className}`}
    >
      <Heart key={pop} size={20} className={`${pop ? 'animate-heartPop' : ''} transition ${on ? 'fill-noel text-noel' : 'text-ink hover:text-noel'}`} />
    </button>
  );
}

export default function ProductCard({ product, onQuickView }) {
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState(null);
  const shown = product.colors[hover ?? active];
  return (
    <article className="group relative bg-white p-px">
      <div className="relative aspect-[3/4] overflow-hidden bg-studio">
        <Link to={`/product/${product.code}`} aria-label={product.name} className="block h-full w-full">
          <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-110">
            <ProductImage product={{ ...product, imageUrl: shown?.imageUrl || product.imageUrl }} color={shown?.hex} />
          </div>
        </Link>
        {!product.inStock && <span className="absolute left-2 top-2 bg-ink px-2 py-0.5 text-[11px] font-bold text-white">HẾT HÀNG</span>}
        <button
          onClick={() => onQuickView?.(product)}
          className="absolute inset-x-3 bottom-3 flex translate-y-3 items-center justify-center gap-2 bg-white/95 py-2.5 text-xs font-bold tracking-wide opacity-0 shadow transition duration-300 hover:bg-ink hover:text-white group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100"
        >
          <Eye size={14} /> XEM NHANH
        </button>
      </div>
      <div className="flex items-center justify-between px-2 pt-3">
        <Swatches colors={product.colors} active={active} onHover={setHover} onPick={setActive} />
        <FavButton code={product.code} />
      </div>
      <div className="px-2 pb-6 pt-1">
        <p className="text-[11px] text-gray-500">{AGE_GROUPS[product.ageGroup]} · {GENDERS[product.gender]} · {product.category}</p>
        <Link to={`/product/${product.code}`} className="mt-0.5 line-clamp-2 text-sm leading-snug hover:underline">{product.name}</Link>
        <p className="mt-1 text-base font-bold">{fmtVND(product.price)}</p>
      </div>
    </article>
  );
}

export function ProductGrid({ items, onQuickView }) {
  return (
    <div className="grid grid-cols-2 gap-0 md:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => <ProductCard key={p.code} product={p} onQuickView={onQuickView} />)}
    </div>
  );
}
