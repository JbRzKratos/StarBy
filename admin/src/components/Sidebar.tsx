import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Tag,
  LayoutCellsLarge,
  ShoppingBag,
  Box,
  Comment,
  BookOpen,
  PencilToSquare,
  LayoutHeaderCells,
  Cubes3Overlap,
  ListUl,
  Persons,
  Ticket,
  ChartColumn,
  Shield,
  Gear,
  ChevronLeft,
  ChevronRight,
} from '@gravity-ui/icons';

const NAV_ITEMS = [
  { href: '/limited-edition', label: 'Limited Edition', adminOnly: true, Icon: Tag },
  { href: '/', label: 'Dashboard', exact: true, Icon: LayoutCellsLarge },
  { href: '/orders', label: 'Orders', Icon: ShoppingBag },
  { href: '/bulk-orders', label: 'Bulk Orders', Icon: Box },
  { href: '/contact', label: 'Enquiries', Icon: Comment },
  { href: '/magazines', label: 'Magazine Orders', Icon: BookOpen },
  { href: '/magazine-builder', label: 'Magazine Builder', Icon: PencilToSquare },
  { href: '/wall-builder', label: 'Wall Layout Builder', Icon: LayoutHeaderCells },
  { href: '/products', label: 'Products', Icon: Cubes3Overlap },
  { href: '/categories', label: 'Categories', Icon: ListUl },
  { href: '/customers', label: 'Customers', Icon: Persons },
  { href: '/coupons', label: 'Coupons', adminOnly: true, Icon: Ticket },
  { href: '/analytics', label: 'Analytics', adminOnly: true, Icon: ChartColumn },
  { href: '/staff', label: 'Staff', adminOnly: true, Icon: Shield },
  { href: '/settings', label: 'Settings', adminOnly: true, Icon: Gear },
];

export function AdminSidebar({
  isAdmin,
  userEmail,
  userName,
  collapsed,
  onToggleCollapse,
}: {
  isAdmin: boolean;
  userEmail: string;
  userName: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const handleToggle = () => setMobileOpen((prev) => !prev);
    window.addEventListener('admin-sidebar-toggle', handleToggle);
    return () => window.removeEventListener('admin-sidebar-toggle', handleToggle);
  }, []);

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  function isActive(item: (typeof NAV_ITEMS)[number]) {
    if (item.exact) return pathname === '/' || pathname === '';
    return pathname.startsWith(item.href);
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full bg-[#0E0E12] border-r border-white/10 flex flex-col z-50 transition-all duration-300 shadow-2xl ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${collapsed ? 'w-60 md:w-16' : 'w-60'}`}
      >
        {/* Logo + collapse button */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-white/10 min-h-[60px]">
          {!collapsed ? (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-[#0A0A0A] border border-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-xs">FS</span>
              </div>
              <span className="font-bold text-[#F5F1EA] text-sm tracking-tight">Fregoro Admin</span>
            </div>
          ) : (
            <div className="w-7 h-7 bg-[#0A0A0A] border border-white/10 rounded-lg flex items-center justify-center mx-auto">
              <span className="text-white font-bold text-xs">FS</span>
            </div>
          )}

          {!collapsed ? (
            <button
              onClick={onToggleCollapse}
              className="text-[#8C8C96] hover:text-[#F5F1EA] transition-colors ml-2 hidden md:inline-flex cursor-pointer"
              title="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={onToggleCollapse}
              className="text-[#8C8C96] hover:text-[#F5F1EA] transition-colors absolute -right-3 top-5 bg-[#1A1A1E] border border-white/10 rounded-full w-6 h-6 hidden md:flex items-center justify-center shadow-sm cursor-pointer"
              title="Expand sidebar"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 overflow-y-auto">
          <div className="space-y-0.5">
            {visibleItems.map((item) => {
              const active = isActive(item);
              const Icon = item.Icon;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#3B5EFF]/15 text-[#3B5EFF] font-semibold'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] flex-shrink-0 ${
                      active ? 'text-[#3B5EFF]' : 'text-slate-400'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* User footer */}
        {!collapsed && (
          <div className="px-3 py-3 border-t border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#3B5EFF]/20 border border-[#3B5EFF]/40 flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-bold uppercase">
                  {(userName || userEmail || 'A').charAt(0)}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{userName || 'Admin'}</p>
                <p className="text-xs text-slate-400 truncate">{userEmail}</p>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
