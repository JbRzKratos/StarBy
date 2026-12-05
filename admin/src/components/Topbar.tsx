import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bars, ArrowsRotateRight, ArrowRightFromSquare } from '@gravity-ui/icons';

const BREADCRUMB_MAP: Record<string, string> = {
  '/': 'Dashboard',
  '/orders': 'Orders',
  '/bulk-orders': 'Bulk Orders',
  '/contact': 'Enquiries',
  '/magazines': 'Magazine Orders',
  '/magazine-builder': 'Magazine Builder',
  '/wall-builder': 'Wall Layout Builder',
  '/limited-edition': 'Limited Edition',
  '/products': 'Products',
  '/products/new': 'New Product',
  '/categories': 'Categories',
  '/customers': 'Customers',
  '/coupons': 'Coupons',
  '/analytics': 'Analytics',
  '/staff': 'Staff',
  '/settings': 'Settings',
};

export function AdminTopbar({
  isAdmin,
  role,
  collapsed,
  onRefresh,
  onSignOut,
}: {
  isAdmin: boolean;
  role: string;
  collapsed: boolean;
  onRefresh?: () => void;
  onSignOut: () => void;
}) {
  const { pathname } = useLocation();
  const [isSyncing, setIsSyncing] = useState(false);
  const [secondsAgo, setSecondsAgo] = useState(0);

  const triggerRefresh = useCallback(() => {
    setIsSyncing(true);
    setSecondsAgo(0);
    window.dispatchEvent(new Event('admin-refresh'));
    onRefresh?.();
    setTimeout(() => setIsSyncing(false), 600);
  }, [onRefresh]);

  useEffect(() => {
    const tick = setInterval(() => setSecondsAgo((s) => s + 1), 1000);
    return () => clearInterval(tick);
  }, []);

  const parts = pathname.split('/').filter(Boolean);
  const breadcrumbs: { label: string; href: string }[] = [{ label: 'Admin', href: '/' }];
  let current = '';
  for (const part of parts) {
    current += `/${part}`;
    const label = BREADCRUMB_MAP[current] || part.charAt(0).toUpperCase() + part.slice(1);
    breadcrumbs.push({ label, href: current });
  }

  const lastUpdatedDisplay = secondsAgo < 5 ? 'Just now' : `${secondsAgo}s ago`;

  return (
    <header
      className={`fixed top-0 right-0 left-0 h-[60px] bg-[#0E0E10] border-b border-white/10 flex items-center justify-between px-3 sm:px-6 z-40 transition-[left] duration-300 ${
        collapsed ? 'md:left-16' : 'md:left-60'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => window.dispatchEvent(new Event('admin-sidebar-toggle'))}
          className="md:hidden p-1.5 text-[#8C8C96] hover:text-white rounded-lg hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
          aria-label="Toggle admin menu"
        >
          <Bars className="w-5 h-5" />
        </button>

        <nav className="flex items-center gap-1.5 text-xs sm:text-sm overflow-x-auto whitespace-nowrap py-1">
          {breadcrumbs.map((crumb, i) => (
            <span key={`${crumb.href}-${i}`} className="flex items-center gap-1.5">
              {i > 0 && <span className="text-slate-500">/</span>}
              {i === breadcrumbs.length - 1 ? (
                <span className="font-semibold text-white">{crumb.label}</span>
              ) : (
                <Link to={crumb.href} className="text-slate-400 hover:text-white transition-colors">
                  {crumb.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center gap-2 bg-[#16161A] border border-white/10 rounded-full px-2.5 py-1 text-xs font-mono shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-emerald-400 font-bold text-[10px] tracking-wider uppercase">Live</span>
          <span className="text-white/20 text-[10px]">|</span>
          <button
            onClick={triggerRefresh}
            disabled={isSyncing}
            title="Click to sync data now"
            className="flex items-center gap-1 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowsRotateRight
              className={`w-3 h-3 ${isSyncing ? 'animate-spin text-emerald-400' : ''}`}
            />
            <span className="hidden sm:inline text-[10px]">
              {isSyncing ? 'Syncing...' : lastUpdatedDisplay}
            </span>
          </button>
        </div>

        <span
          className={`hidden sm:inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full ${
            isAdmin
              ? 'bg-[#3B5EFF]/15 text-[#3B5EFF] border border-[#3B5EFF]/30'
              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
          }`}
        >
          {role}
        </span>

        <a
          href="/"
          className="hidden lg:inline-block text-xs text-slate-400 hover:text-white transition-colors px-2"
        >
          Storefront
        </a>

        <button
          onClick={onSignOut}
          className="text-xs sm:text-sm text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 p-1 cursor-pointer"
        >
          <ArrowRightFromSquare className="w-4 h-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
