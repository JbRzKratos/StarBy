import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { setCurrency as syncCurrencyStorage } from '@/lib/api';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

interface CurrencyState {
  currency: CurrencyCode;
}

interface CurrencyActions {
  setCurrency: (currency: CurrencyCode) => void;
}

export const useCurrencyStore = create<CurrencyState & CurrencyActions>()(
  devtools(
    persist(
      (set) => ({
        currency: 'INR',
        setCurrency: (currency) => {
          syncCurrencyStorage(currency);
          set({ currency });
        },
      }),
      { name: 'starby-currency' },
    ),
    { name: 'CurrencyStore', enabled: import.meta.env.DEV },
  ),
);
