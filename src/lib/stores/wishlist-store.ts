import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { api, openOverlay } from '@/lib/api';

interface WishlistState {
  items: string[];
  isOpen: boolean;
}

interface WishlistActions {
  toggleItem: (productId: string) => Promise<void>;
  hasItem: (productId: string) => boolean;
  clearWishlist: () => void;
  setWishlistOpen: (open: boolean) => void;
  syncWithDb: () => Promise<void>;
}

export const useWishlistStore = create<WishlistState & WishlistActions>()(
  devtools(
    persist(
      (set, get) => ({
        items: [],
        isOpen: false,

        toggleItem: async (productId) => {
          set((state) => {
            if (state.items.includes(productId)) {
              return { items: state.items.filter((id) => id !== productId) };
            }
            return { items: [...state.items, productId] };
          });
          try {
            const res = await api.toggleWishlist(productId);
            if (res?.items) set({ items: res.items });
          } catch {}
        },

        hasItem: (productId) => get().items.includes(productId),
        clearWishlist: () => set({ items: [] }),
        setWishlistOpen: (open) => {
          set({ isOpen: open });
          if (open) openOverlay('wishlist');
        },
        syncWithDb: async () => {
          try {
            const res = await api.getWishlist();
            if (Array.isArray(res?.items)) set({ items: res.items });
          } catch {}
        },
      }),
      { name: 'starby-wishlist' },
    ),
    { name: 'WishlistStore', enabled: import.meta.env.DEV },
  ),
);
