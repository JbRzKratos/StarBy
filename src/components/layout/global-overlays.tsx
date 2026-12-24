'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useCartStore } from '@/lib/stores/cart-store';
import { useWishlistStore } from '@/lib/stores/wishlist-store';
import { useSearchStore } from '@/lib/stores/search-store';
import { getAuthToken, getRuntimeApiBase } from '@/lib/api';

const CartDrawer = dynamic(
  () => import('@/components/layout/cart-drawer').then((module) => module.CartDrawer),
  { ssr: false },
);
const WishlistDrawer = dynamic(
  () => import('@/components/layout/wishlist-drawer').then((module) => module.WishlistDrawer),
  { ssr: false },
);
const SearchOverlay = dynamic(
  () => import('@/components/layout/search-overlay').then((module) => module.SearchOverlay),
  { ssr: false },
);

/**
 * Storefront overlays are interaction-only UI. Loading these chunks eagerly
 * pulls the catalogue, GSAP, and checkout UI into the initial page even though
 * most visitors never open a drawer. Mount each overlay on first use, then keep
 * it mounted so close animations still run.
 */
export function GlobalOverlays() {
  const cartOpen = useCartStore((state) => state.isOpen);
  const wishlistOpen = useWishlistStore((state) => state.isOpen);
  const searchOpen = useSearchStore((state) => state.isOpen);

  const [cartLoaded, setCartLoaded] = useState(false);
  const [wishlistLoaded, setWishlistLoaded] = useState(false);
  const [searchLoaded, setSearchLoaded] = useState(false);

  useEffect(() => {
    if (cartOpen) setCartLoaded(true);
  }, [cartOpen]);

  useEffect(() => {
    if (wishlistOpen) setWishlistLoaded(true);
  }, [wishlistOpen]);

  useEffect(() => {
    if (searchOpen) setSearchLoaded(true);
  }, [searchOpen]);

  useEffect(() => {
    const onOpenCart = () => {
      setCartLoaded(true);
      if (!useCartStore.getState().isOpen) {
        useCartStore.setState({ isOpen: true });
      }
    };
    const onOpenWishlist = () => {
      setWishlistLoaded(true);
      if (!useWishlistStore.getState().isOpen) {
        useWishlistStore.setState({ isOpen: true });
      }
    };
    const onOpenSearch = () => {
      setSearchLoaded(true);
      if (!useSearchStore.getState().isOpen) {
        useSearchStore.setState({ isOpen: true });
      }
    };
    window.addEventListener('fregoro:open-cart', onOpenCart);
    window.addEventListener('fregoro:open-wishlist', onOpenWishlist);
    window.addEventListener('fregoro:open-search', onOpenSearch);

    const trackSignedInVisit = () => {
      const token = getAuthToken();
      if (!token) return;
      const marker = token.slice(0, 24);
      try {
        if (sessionStorage.getItem('fregoro_visit_tracked') === marker) return;
        sessionStorage.setItem('fregoro_visit_tracked', marker);
      } catch {
        // ignore storage errors
      }
      void fetch(`${getRuntimeApiBase()}/api/auth/visit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    };

    trackSignedInVisit();
    window.addEventListener('fregoro:auth-updated', trackSignedInVisit);

    return () => {
      window.removeEventListener('fregoro:open-cart', onOpenCart);
      window.removeEventListener('fregoro:open-wishlist', onOpenWishlist);
      window.removeEventListener('fregoro:open-search', onOpenSearch);
      window.removeEventListener('fregoro:auth-updated', trackSignedInVisit);
    };
  }, []);

  return (
    <>
      {(cartLoaded || cartOpen) && <CartDrawer />}
      {(wishlistLoaded || wishlistOpen) && <WishlistDrawer />}
      {(searchLoaded || searchOpen) && <SearchOverlay />}
    </>
  );
}
