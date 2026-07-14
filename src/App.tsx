import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { FullPageSpinner } from '@/components/Spinner';

import { LoginPage } from '@/pages/LoginPage';
import { EmployeeDashboardPage } from '@/pages/EmployeeDashboardPage';
import { MyReturnsPage } from '@/pages/MyReturnsPage';
import { IprReturnFormPage } from '@/pages/IprReturnFormPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { HistoryDetailPage } from '@/pages/HistoryDetailPage';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { AdminReturnsPage } from '@/pages/AdminReturnsPage';
import { AdminReturnDetailPage } from '@/pages/AdminReturnDetailPage';
import { AdminEmployeesPage } from '@/pages/AdminEmployeesPage';
import { AdminNotificationsPage } from '@/pages/AdminNotificationsPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { AuthorityDashboardPage } from '@/pages/AuthorityDashboardPage';
import { AuthorityDepartmentsPage } from '@/pages/AuthorityDepartmentsPage';
import { AuthorityOfficesPage } from '@/pages/AuthorityOfficesPage';
import { AuthorityEmployeesPage } from '@/pages/AuthorityEmployeesPage';
import { AuthorityUsersPage } from '@/pages/AuthorityUsersPage';

import { AuthorityIprReturnsPage } from '@/pages/AuthorityIprReturnsPage';
import { AuthorityReturnDetailPage } from '@/pages/AuthorityReturnDetailPage';

/** Sends an already-authenticated user to the dashboard for their role,
 *  used on "/" and to keep logged-in users away from /login. */
function RoleHome() {
  const { role, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner />;
  if (role === 'ROLE_AUTHORITY') return <Navigate to="/authority/dashboard" replace />;
  if (role === 'ROLE_HOD') return <Navigate to="/hod/dashboard" replace />;
  return <Navigate to="/dashboard" replace />;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner />;
  if (isAuthenticated) return <RoleHome />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={<Navigate to="/login" replace />}
      />

      {/* Employee & HOD filing */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['ROLE_EMPLOYEE', 'ROLE_HOD']}>
            <EmployeeDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-returns"
        element={
          <ProtectedRoute allowedRoles={['ROLE_EMPLOYEE', 'ROLE_HOD']}>
            <MyReturnsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-returns/new"
        element={
          <ProtectedRoute allowedRoles={['ROLE_EMPLOYEE', 'ROLE_HOD']}>
            <IprReturnFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-returns/:id"
        element={
          <ProtectedRoute allowedRoles={['ROLE_EMPLOYEE', 'ROLE_HOD']}>
            <IprReturnFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/history"
        element={
          <ProtectedRoute allowedRoles={['ROLE_EMPLOYEE', 'ROLE_HOD']}>
            <HistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/history/:iprId"
        element={
          <ProtectedRoute allowedRoles={['ROLE_EMPLOYEE', 'ROLE_HOD']}>
            <HistoryDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={['ROLE_EMPLOYEE', 'ROLE_HOD', 'ROLE_AUTHORITY']}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* HOD Specific */}
      <Route
        path="/hod/dashboard"
        element={
          <ProtectedRoute allowedRoles={['ROLE_HOD']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hod/returns"
        element={
          <ProtectedRoute allowedRoles={['ROLE_HOD']}>
            <AdminReturnsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hod/returns/:id"
        element={
          <ProtectedRoute allowedRoles={['ROLE_HOD']}>
            <AdminReturnDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hod/employees"
        element={
          <ProtectedRoute allowedRoles={['ROLE_HOD']}>
            <AdminEmployeesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hod/notifications"
        element={
          <ProtectedRoute allowedRoles={['ROLE_HOD']}>
            <AdminNotificationsPage />
          </ProtectedRoute>
        }
      />

      {/* AUTHORITY Specific */}
      <Route
        path="/authority/dashboard"
        element={
          <ProtectedRoute allowedRoles={['ROLE_AUTHORITY']}>
            <AuthorityDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/authority/departments"
        element={
          <ProtectedRoute allowedRoles={['ROLE_AUTHORITY']}>
            <AuthorityDepartmentsPage />
          </ProtectedRoute>
        }
      />
      <Route path="/authority/offices" element={<ProtectedRoute allowedRoles={['ROLE_AUTHORITY']}><AuthorityOfficesPage /></ProtectedRoute>} />
      <Route path="/authority/employees" element={<ProtectedRoute allowedRoles={['ROLE_AUTHORITY']}><AuthorityEmployeesPage /></ProtectedRoute>} />
      <Route path="/authority/users" element={<ProtectedRoute allowedRoles={['ROLE_AUTHORITY']}><AuthorityUsersPage /></ProtectedRoute>} />
      <Route path="/authority/ipr-returns" element={<ProtectedRoute allowedRoles={['ROLE_AUTHORITY']}><AuthorityIprReturnsPage /></ProtectedRoute>} />
      <Route path="/authority/ipr-returns/:id" element={<ProtectedRoute allowedRoles={['ROLE_AUTHORITY']}><AuthorityReturnDetailPage /></ProtectedRoute>} />

      {/* Root + fallback */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <RoleHome />
          </ProtectedRoute>
        }
      />
      <Route
        path="*"
        element={
          <ProtectedRoute>
            <RoleHome />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
