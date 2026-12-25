import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);

function usePersisted(key, initial) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : initial; } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } }, [key, v]);
  return [v, setV];
}

export function ShopProvider({ children }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [favorites, setFavorites] = usePersisted('noeliq:fav', []);
  const [cart, setCart] = usePersisted('noeliq:cart', []);
  const [snow, setSnow] = usePersisted('noeliq:snow', !reduce);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleFav = useCallback((code) => setFavorites((f) => (f.includes(code) ? f.filter((c) => c !== code) : [...f, code])), [setFavorites]);

  const addToCart = useCallback((item) => {
    setCart((c) => {
      const key = `${item.code}|${item.color}|${item.size}`;
      const found = c.find((x) => x.key === key);
      if (found) return c.map((x) => (x.key === key ? { ...x, qty: x.qty + (item.qty || 1) } : x));
      return [...c, { ...item, key, qty: item.qty || 1 }];
    });
    setCartOpen(true);
  }, [setCart]);
  const setQty = useCallback((key, qty) => setCart((c) => (qty <= 0 ? c.filter((x) => x.key !== key) : c.map((x) => (x.key === key ? { ...x, qty: Math.min(qty, 99) } : x)))), [setCart]);
  const clearCart = useCallback(() => setCart([]), [setCart]);

  const value = useMemo(() => ({
    favorites, toggleFav, cart, addToCart, setQty, clearCart,
    cartCount: cart.reduce((s, x) => s + x.qty, 0),
    cartTotal: cart.reduce((s, x) => s + x.qty * x.price, 0),
    snow, setSnow, cartOpen, setCartOpen, menuOpen, setMenuOpen,
  }), [favorites, toggleFav, cart, addToCart, setQty, clearCart, snow, setSnow, cartOpen, menuOpen]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
