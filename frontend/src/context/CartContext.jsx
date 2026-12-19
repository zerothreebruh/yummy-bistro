import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const CART_KEY = 'yummyCart';
const MAX_QTY = 20;

export const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState({});

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        const clean = {};
        for (const [id, qty] of Object.entries(raw)) {
          const n = Number(qty);
          if (Number.isInteger(n) && n >= 1) clean[id] = Math.min(n, MAX_QTY);
        }
        setCart(clean);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === CART_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const clean = {};
            for (const [id, qty] of Object.entries(parsed)) {
              const n = Number(qty);
              if (Number.isInteger(n) && n >= 1) clean[id] = Math.min(n, MAX_QTY);
            }
            setCart(clean);
          }
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const saveCart = useCallback((next) => {
    setCart(next);
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch {
      /* private mode / quota */
    }
  }, []);

  const updateCart = useCallback((itemId, delta) => {
    saveCart((prev) => {
      const next = { ...prev };
      const current = next[itemId] || 0;
      const updated = current + delta;
      if (updated <= 0) {
        delete next[itemId];
      } else {
        next[itemId] = Math.min(updated, MAX_QTY);
      }
      return next;
    });
  }, [saveCart]);

  const clearCart = useCallback(() => {
    saveCart({});
  }, [saveCart]);

  const totalQty = useMemo(() => Object.values(cart).reduce((sum, qty) => sum + qty, 0), [cart]);

  const cartTotal = useCallback(() => {
    // Price would come from menu items - this is a placeholder
    return 0;
  }, []);

  return (
    <CartContext.Provider value={{ cart, updateCart, clearCart, totalQty, cartTotal }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}