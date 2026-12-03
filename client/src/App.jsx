import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage.jsx';
import { ShopPage } from './pages/ShopPage.jsx';
import { ProductDetailPage } from './pages/ProductDetailPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';
import { FaqsPage } from './pages/FaqsPage.jsx';
import { AppointmentRequestPage } from './pages/AppointmentRequestPage.jsx';
import { AppointmentStatusPage } from './pages/AppointmentStatusPage.jsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.jsx';
import { AdminLayout } from './components/admin/AdminLayout.jsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.jsx';
import { AdminProductsPage } from './pages/admin/AdminProductsPage.jsx';
import { AdminProductFormPage } from './pages/admin/AdminProductFormPage.jsx';
import { AdminAppointmentsPage } from './pages/admin/AdminAppointmentsPage.jsx';
import { AdminAppointmentDetailPage } from './pages/admin/AdminAppointmentDetailPage.jsx';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage.jsx';
import { PageShell } from './components/layout/PageShell.jsx';

function NotFoundPage() {
  return (
    <PageShell title="Page Not Found">
      <div className="max-w-xl mx-auto py-20 text-center space-y-5">
        <h1 className="font-serif text-5xl font-light text-foreground">Page Not Found</h1>
        <p className="text-muted-foreground">
          The page you requested could not be found on SudhaBelur.
        </p>
        <Link
          to="/"
          className="inline-block bg-primary text-primary-foreground px-6 py-3.5 text-xs uppercase tracking-wider"
        >
          Return Home
        </Link>
      </div>
    </PageShell>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public customer routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/shop" element={<ShopPage />} />
      <Route path="/shop/:slug" element={<ProductDetailPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/faqs" element={<FaqsPage />} />
      <Route path="/appointments/request" element={<AppointmentRequestPage />} />
      <Route path="/appointments/status" element={<AppointmentStatusPage />} />

      {/* Admin login (footer-linked only; no public registration) */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Protected admin routes */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="products/new" element={<AdminProductFormPage />} />
        <Route path="products/:id/edit" element={<AdminProductFormPage />} />
        <Route path="appointments" element={<AdminAppointmentsPage />} />
        <Route path="appointments/:id" element={<AdminAppointmentDetailPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      <Route path="/register" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
