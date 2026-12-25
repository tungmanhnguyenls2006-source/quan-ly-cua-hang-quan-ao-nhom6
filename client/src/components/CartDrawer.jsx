import { X, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { fmtVND } from '../lib/constants';
import { ProductImage } from './Garment';
import { useToast } from './ui';

export default function CartDrawer() {
  const { cartOpen, setCartOpen, cart, setQty, cartTotal, clearCart } = useShop();
  const toast = useToast();
  if (!cartOpen) return null;
  return (
    <div className="fixed inset-0 z-[85]">
      <div className="absolute inset-0 animate-fadeIn bg-black/40" onClick={() => setCartOpen(false)} />
      <aside className="absolute right-0 top-0 flex h-full w-[420px] max-w-full animate-slideLeft flex-col bg-white shadow-2xl" aria-label="Giỏ hàng">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-bold"><ShoppingBag size={18} /> Giỏ hàng ({cart.reduce((s, x) => s + x.qty, 0)})</h2>
          <button onClick={() => setCartOpen(false)} aria-label="Đóng giỏ hàng" className="rounded-full p-2 hover:bg-studio"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5">
          {cart.length === 0 && <p className="py-16 text-center text-sm text-gray-500">Giỏ hàng của bạn đang trống.</p>}
          {cart.map((it) => (
            <div key={it.key} className="flex gap-3 border-b py-4">
              <div className="h-24 w-20 shrink-0 bg-studio"><ProductImage product={it} color={it.colorHex} /></div>
              <div className="flex-1 text-sm">
                <p className="font-semibold leading-snug">{it.name}</p>
                <p className="text-xs text-gray-500">{it.color} · Size {it.size}</p>
                <p className="mt-1 font-bold">{fmtVND(it.price)}</p>
                <div className="mt-2 inline-flex items-center border">
                  <button aria-label="Giảm" className="p-1.5 hover:bg-studio" onClick={() => setQty(it.key, it.qty - 1)}><Minus size={14} /></button>
                  <span className="w-8 text-center text-sm">{it.qty}</span>
                  <button aria-label="Tăng" className="p-1.5 hover:bg-studio" onClick={() => setQty(it.key, it.qty + 1)}><Plus size={14} /></button>
                </div>
              </div>
              <button aria-label="Xóa" onClick={() => setQty(it.key, 0)} className="self-start p-1 text-gray-400 hover:text-noel"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        {cart.length > 0 && (
          <div className="border-t p-5">
            <div className="mb-3 flex justify-between text-base font-bold"><span>Tạm tính</span><span>{fmtVND(cartTotal)}</span></div>
            <button className="btn btn-primary w-full py-3" onClick={() => toast('Bản demo: chức năng thanh toán nằm ngoài phạm vi 20 User Story. Giỏ hàng được lưu trên trình duyệt.', 'success')}>THANH TOÁN</button>
            <button className="mt-2 w-full text-xs text-gray-500 underline" onClick={clearCart}>Xóa toàn bộ giỏ hàng</button>
          </div>
        )}
      </aside>
    </div>
  );
}
