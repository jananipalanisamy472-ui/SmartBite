import React, { createContext, useContext, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]); // { menuItem, quantity }

  const addItem = (menuItem) => {
    setItems((prev) => {
      const counterId = menuItem.counter?._id || menuItem.counter;
      if (prev.length > 0) {
        const existingCounterId = prev[0].menuItem.counter?._id || prev[0].menuItem.counter;
        if (existingCounterId !== counterId) {
          return [{ menuItem, quantity: 1 }];
        }
      }
      const found = prev.find((i) => i.menuItem._id === menuItem._id);
      if (found) {
        return prev.map((i) =>
          i.menuItem._id === menuItem._id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { menuItem, quantity: 1 }];
    });
  };

  const updateQty = (menuItemId, delta) => {
    setItems((prev) =>
      prev
        .map((i) => (i.menuItem._id === menuItemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const clearCart = () => setItems([]);

  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.menuItem.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, updateQty, clearCart, count, subtotal }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
