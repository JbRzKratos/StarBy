import { useEffect, useRef } from 'react';

export interface CatalogScrollSnapshot {
  search: string;
  visibleCount?: number;
  activeTheme?: string;
  page?: number;
  scrollY: number;
  updatedAt: number;
}

declare global {
  interface Window {
    __FREGORO_RESTORE_ROUTE__?: string | null;
  }
}

const STORAGE_PREFIX = 'fregoro_catalog_state:';
const MAX_SNAPSHOT_AGE_MS = 30 * 60 * 1000;

export function normalizeRouteKey(pathname?: string): string {
  const raw =
    pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const trimmed = raw.replace(/\/+$/, '');
  return trimmed || '/';
}

export function markFreshNavigationTarget(pathname: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem('fregoro_fresh_nav_target', normalizeRouteKey(pathname));
  } catch {
    // Ignore storage access errors
  }
}

function getStorageKey(routeKey: string): string {
  return `${STORAGE_PREFIX}${routeKey}`;
}

export function isReturningCatalogNavigation(routeKey: string): boolean {
  if (typeof window === 'undefined') return false;

  if (window.__FREGORO_RESTORE_ROUTE__ === routeKey) {
    return true;
  }

  try {
    const entries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (entries[0]?.type === 'back_forward') {
      return true;
    }
  } catch {
    // Ignore unsupported performance entry API
  }

  try {
    if (document.referrer) {
      const refUrl = new URL(document.referrer);
      if (refUrl.origin === window.location.origin) {
        const refPath = normalizeRouteKey(refUrl.pathname);
        if (
          refPath !== routeKey &&
          (refPath.startsWith('/customize') ||
            refPath.startsWith('/wall-studio') ||
            /^\/products\/[^/]+\/[^/]+$/.test(refPath) ||
            refPath.startsWith('/limited-edition/'))
        ) {
          return true;
        }
      }
    }
  } catch {
    // Ignore invalid referrer URL
  }

  return false;
}

export function readCatalogSnapshot(routeKey: string): CatalogScrollSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(getStorageKey(routeKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CatalogScrollSnapshot>;
    if (!parsed || typeof parsed.updatedAt !== 'number') return null;
    if (Date.now() - parsed.updatedAt > MAX_SNAPSHOT_AGE_MS) {
      window.sessionStorage.removeItem(getStorageKey(routeKey));
      return null;
    }
    return {
      search: typeof parsed.search === 'string' ? parsed.search : '',
      visibleCount:
        typeof parsed.visibleCount === 'number' && parsed.visibleCount > 0
          ? parsed.visibleCount
          : undefined,
      activeTheme:
        typeof parsed.activeTheme === 'string' && parsed.activeTheme
          ? parsed.activeTheme
          : undefined,
      page:
        typeof parsed.page === 'number' && parsed.page >= 1
          ? Math.floor(parsed.page)
          : undefined,
      scrollY:
        typeof parsed.scrollY === 'number' && parsed.scrollY >= 0 ? parsed.scrollY : 0,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function writeCatalogSnapshot(
  routeKey: string,
  state: Omit<CatalogScrollSnapshot, 'updatedAt'>,
): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: CatalogScrollSnapshot = {
      ...state,
      updatedAt: Date.now(),
    };
    window.sessionStorage.setItem(getStorageKey(routeKey), JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

interface UseCatalogScrollRestoreOptions {
  /** Enable only on the active client component so hidden/SSR mounts do not conflict. */
  enabled?: boolean;
  /** True once restored items/pages have rendered into the DOM. */
  ready: boolean;
  /** Explicit route key (defaults to normalized window.location.pathname). */
  routeKey?: string;
  /** Serialized state signature so Load More / Theme changes persist immediately. */
  stateKey?: string;
  /** Serializes current state (without updatedAt) when saving on scroll/leave. */
  getState: () => Omit<CatalogScrollSnapshot, 'scrollY' | 'updatedAt'>;
  /** Called immediately on mount when returning to restore pagination/theme/visibleCount. */
  onRestoreState?: (snapshot: CatalogScrollSnapshot) => void;
}

export function useCatalogScrollRestore({
  enabled = true,
  ready,
  routeKey: routeKeyProp,
  stateKey,
  getState,
  onRestoreState,
}: UseCatalogScrollRestoreOptions) {
  const getStateRef = useRef(getState);
  getStateRef.current = getState;

  const onRestoreRef = useRef(onRestoreState);
  onRestoreRef.current = onRestoreState;

  const pendingScrollYRef = useRef<number | null>(null);
  const hasAttemptedRestoreRef = useRef(false);
  const allowOverwriteRef = useRef(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const routeKey = normalizeRouteKey(routeKeyProp);
    const snapshot = readCatalogSnapshot(routeKey);
    const returning = isReturningCatalogNavigation(routeKey);

    if (returning && snapshot && snapshot.search === window.location.search) {
      pendingScrollYRef.current = snapshot.scrollY;
      allowOverwriteRef.current = snapshot.scrollY === 0;
      try {
        if ('scrollRestoration' in window.history) {
          window.history.scrollRestoration = 'manual';
        }
      } catch {
        // Ignore
      }
      onRestoreRef.current?.(snapshot);
    } else {
      pendingScrollYRef.current = null;
      allowOverwriteRef.current = true;
    }

    hasAttemptedRestoreRef.current = true;

    const saveNow = () => {
      if (!allowOverwriteRef.current && pendingScrollYRef.current !== null && pendingScrollYRef.current > 0) {
        return;
      }
      const currentY = Math.max(0, Math.round(window.scrollY || 0));
      writeCatalogSnapshot(routeKey, {
        ...getStateRef.current(),
        scrollY: currentY,
      });
    };

    let scrollTimer: number | null = null;
    const handleScroll = () => {
      if (pendingScrollYRef.current === null && (window.scrollY || 0) > 20) {
        allowOverwriteRef.current = true;
      }
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(saveNow, 100);
    };

    const handlePageHide = () => {
      if (scrollTimer !== null) {
        window.clearTimeout(scrollTimer);
        scrollTimer = null;
      }
      allowOverwriteRef.current = true;
      saveNow();
    };

    const handleAnchorClickCapture = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('a[href], [role="button"]');
      if (target) {
        allowOverwriteRef.current = true;
        saveNow();
      }
    };

    const handlePageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      const snap = readCatalogSnapshot(routeKey);
      if (snap && snap.scrollY > 50 && (window.scrollY || 0) < 40) {
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, snap.scrollY);
        window.requestAnimationFrame(() => {
          document.documentElement.style.scrollBehavior = '';
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('click', handleAnchorClickCapture, true);

    return () => {
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('click', handleAnchorClickCapture, true);
      saveNow();
      try {
        if ('scrollRestoration' in window.history) {
          window.history.scrollRestoration = 'auto';
        }
      } catch {
        // Ignore
      }
    };
  }, [enabled, routeKeyProp]);

  // Persist pagination / theme / search updates immediately once settled
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !hasAttemptedRestoreRef.current) return;
    if (!allowOverwriteRef.current) return;
    const routeKey = normalizeRouteKey(routeKeyProp);
    writeCatalogSnapshot(routeKey, {
      ...getStateRef.current(),
      scrollY: Math.max(0, Math.round(window.scrollY || 0)),
    });
  }, [enabled, routeKeyProp, stateKey]);

  // Apply restored scroll position once the items/pages for the catalog have rendered.
  useEffect(() => {
    if (!enabled || !ready || typeof window === 'undefined') return;
    if (!hasAttemptedRestoreRef.current) return;

    const targetY = pendingScrollYRef.current;
    if (targetY === null || targetY <= 0) {
      pendingScrollYRef.current = null;
      allowOverwriteRef.current = true;
      return;
    }

    let cancelled = false;
    let frameCount = 0;
    const startedAt = Date.now();
    const MAX_WAIT_MS = 2600;
    const routeKey = normalizeRouteKey(routeKeyProp);

    const stopRestoring = () => {
      cancelled = true;
      pendingScrollYRef.current = null;
      allowOverwriteRef.current = true;
      document.documentElement.style.scrollBehavior = '';
    };

    const cancelOnUserInput = () => {
      stopRestoring();
    };

    window.addEventListener('wheel', cancelOnUserInput, { passive: true, once: true });
    window.addEventListener('touchstart', cancelOnUserInput, { passive: true, once: true });

    const snapToTarget = () => {
      if (cancelled) return;
      document.documentElement.style.scrollBehavior = 'auto';
      const maxReachable = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      window.scrollTo(0, Math.min(targetY, maxReachable));
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      resizeObserver = new ResizeObserver(() => {
        if (!cancelled && Date.now() - startedAt < MAX_WAIT_MS) {
          snapToTarget();
        }
      });
      resizeObserver.observe(document.body);
    }

    const tryRestore = () => {
      if (cancelled) return;
      frameCount += 1;
      snapToTarget();

      const currentY = window.scrollY || 0;
      const reachedExact = Math.abs(currentY - targetY) <= 8;
      const timedOut = Date.now() - startedAt > MAX_WAIT_MS && frameCount >= 8;

      if ((reachedExact && frameCount >= 4) || timedOut) {
        stopRestoring();
        writeCatalogSnapshot(routeKey, {
          ...getStateRef.current(),
          scrollY: Math.max(0, Math.round(window.scrollY || 0)),
        });
        return;
      }

      window.requestAnimationFrame(tryRestore);
    };

    const rafId = window.requestAnimationFrame(tryRestore);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      document.documentElement.style.scrollBehavior = '';
      window.removeEventListener('wheel', cancelOnUserInput);
      window.removeEventListener('touchstart', cancelOnUserInput);
    };
  }, [enabled, ready, routeKeyProp]);
}
