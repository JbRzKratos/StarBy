import { useEffect, useState, useCallback } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { adminApi, setAuthToken, type AdminUser } from '@/lib/api';
import { AdminSidebar } from '@/components/Sidebar';
import { AdminTopbar } from '@/components/Topbar';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { OrderDetailPage } from '@/pages/OrderDetailPage';
import { BulkOrdersPage } from '@/pages/BulkOrdersPage';
import { BulkOrderDetailPage } from '@/pages/BulkOrderDetailPage';
import { ContactPage } from '@/pages/ContactPage';
import { ProductsPage } from '@/pages/ProductsPage';
import { ProductFormPage } from '@/pages/ProductFormPage';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { CustomersPage } from '@/pages/CustomersPage';
import { CustomerDetailPage } from '@/pages/CustomerDetailPage';
import { CouponsPage } from '@/pages/CouponsPage';
import { LimitedEditionPage } from '@/pages/LimitedEditionPage';
import { MagazinesPage } from '@/pages/MagazinesPage';
import { MagazineBuilderPage } from '@/pages/MagazineBuilderPage';
import { WallBuilderPage } from '@/pages/WallBuilderPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { StaffPage } from '@/pages/StaffPage';
import { SettingsPage } from '@/pages/SettingsPage';

function AdminShell() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  const checkSession = useCallback(async () => {
    setChecking(true);
    try {
      const res = await adminApi.getMe();
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  async function handleSignOut() {
    try {
      await adminApi.logout();
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[#0E0E10] flex items-center justify-center font-mono text-sm text-[#8C8C96]">
        Verifying admin session...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onSuccess={() => void checkSession()} />;
  }

  const adminOnly = (el: React.ReactElement) =>
    user.isAdmin ? el : <Navigate to="/" replace />;

  return (
    <div className="min-h-screen bg-[#0E0E10] text-[#F5F1EA] font-sans">
      <AdminSidebar
        isAdmin={user.isAdmin}
        userEmail={user.email}
        userName={user.fullName || ''}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <AdminTopbar
        isAdmin={user.isAdmin}
        role={user.role}
        collapsed={collapsed}
        onSignOut={handleSignOut}
      />

      <main
        className={`mt-[60px] min-h-[calc(100vh-60px)] p-4 sm:p-6 transition-[margin] duration-300 ${
          collapsed ? 'md:ml-16' : 'md:ml-60'
        }`}
      >
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/bulk-orders" element={<BulkOrdersPage />} />
          <Route path="/bulk-orders/:id" element={<BulkOrderDetailPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/magazines" element={<MagazinesPage />} />
          <Route path="/magazine-builder" element={<MagazineBuilderPage />} />
          <Route path="/wall-builder" element={<WallBuilderPage />} />
          <Route path="/products" element={<ProductsPage currentUser={user} />} />
          <Route path="/products/new" element={adminOnly(<ProductFormPage mode="create" currentUser={user} />)} />
          <Route path="/products/:id/edit" element={<ProductFormPage mode="edit" currentUser={user} />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/customers/:id" element={<CustomerDetailPage />} />
          <Route path="/coupons" element={adminOnly(<CouponsPage />)} />
          <Route path="/limited-edition" element={adminOnly(<LimitedEditionPage />)} />
          <Route path="/analytics" element={adminOnly(<AnalyticsPage />)} />
          <Route path="/staff" element={adminOnly(<StaffPage />)} />
          <Route path="/settings" element={adminOnly(<SettingsPage />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/admin">
      <AdminShell />
    </BrowserRouter>
  );
}
