import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../store/AuthContext';
import { Skeleton } from '../components/ui/Skeleton';

// Route-based code splitting (Stage 11 performance optimization)
const LoginPage = lazy(() =>
  import('../pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const SignUpPage = lazy(() =>
  import('../pages/auth/SignUpPage').then((m) => ({ default: m.SignUpPage }))
);
const ResetPasswordPage = lazy(() =>
  import('../pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);

const HomePage = lazy(() =>
  import('../pages/customer/HomePage').then((m) => ({ default: m.HomePage }))
);
const MySalonPage = lazy(() =>
  import('../pages/customer/MySalonPage').then((m) => ({ default: m.MySalonPage }))
);
const BookingWizardPage = lazy(() =>
  import('../pages/customer/BookingWizardPage').then((m) => ({ default: m.BookingWizardPage }))
);
const BookingsPage = lazy(() =>
  import('../pages/customer/BookingsPage').then((m) => ({ default: m.BookingsPage }))
);
const TryOnPage = lazy(() =>
  import('../pages/customer/TryOnPage').then((m) => ({ default: m.TryOnPage }))
);
const ProfilePage = lazy(() =>
  import('../pages/customer/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const DeleteAccountPage = lazy(() =>
  import('../pages/customer/DeleteAccountPage').then((m) => ({ default: m.DeleteAccountPage }))
);

const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminAppointmentDetailPage = lazy(() =>
  import('../pages/admin/AdminAppointmentDetailPage').then((m) => ({
    default: m.AdminAppointmentDetailPage,
  }))
);
const AdminProfilePage = lazy(() =>
  import('../pages/admin/AdminProfilePage').then((m) => ({ default: m.AdminProfilePage }))
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-4xl p-6 space-y-4">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-52 w-full" />
    </div>
  );
}

function RootRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/customer/home'} replace />;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Customer routes */}
        <Route element={<ProtectedRoute allowedRole="customer" />}>
          <Route path="/customer" element={<CustomerLayout />}>
            <Route index element={<Navigate to="/customer/home" replace />} />
            <Route path="home" element={<HomePage />} />
            <Route path="salon" element={<MySalonPage />} />
            <Route path="book" element={<BookingWizardPage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="try-on" element={<TryOnPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="delete-account" element={<DeleteAccountPage />} />
          </Route>
        </Route>

        {/* Admin routes */}
        <Route element={<ProtectedRoute allowedRole="admin" />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="appointments/:id" element={<AdminAppointmentDetailPage />} />
            <Route path="profile" element={<AdminProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </Suspense>
  );
}
