import React, { createContext, useCallback, useContext, useState } from 'react';
import type { ProductWithRelations } from '../types/database';

interface ShortlistContextValue {
  items: ProductWithRelations[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  toggleSaved: (product: ProductWithRelations) => void;
  isSaved: (productId: string) => boolean;
  clearSaved: () => void;
}

const ShortlistContext = createContext<ShortlistContextValue>({
  items: [],
  drawerOpen: false,
  setDrawerOpen: () => {},
  toggleSaved: () => {},
  isSaved: () => false,
  clearSaved: () => {},
});

export function useShortlist(): ShortlistContextValue {
  return useContext(ShortlistContext);
}

export function ShortlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ProductWithRelations[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleSaved = useCallback((product: ProductWithRelations) => {
    setItems((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      return exists ? prev.filter((p) => p.id !== product.id) : [...prev, product];
    });
  }, []);

  const isSaved = useCallback(
    (productId: string) => items.some((p) => p.id === productId),
    [items]
  );

  const clearSaved = useCallback(() => setItems([]), []);

  return (
    <ShortlistContext.Provider
      value={{ items, drawerOpen, setDrawerOpen, toggleSaved, isSaved, clearSaved }}
    >
      {children}
    </ShortlistContext.Provider>
  );
}
