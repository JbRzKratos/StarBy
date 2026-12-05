import { create } from 'zustand';
import { openOverlay } from '@/lib/api';

interface SearchState {
  isOpen: boolean;
  setSearchOpen: (open: boolean) => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  isOpen: false,
  setSearchOpen: (open) => {
    set({ isOpen: open });
    if (open) openOverlay('search');
  },
}));
