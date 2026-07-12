import { ProtectedRoute } from '@/components/ProtectedRoute';
import { FullPageSpinner } from '@/components/Spinner';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { AdminEmployeesPage } from '@/pages/AdminEmployeesPage';
import { AdminNotificationsPage } from '@/pages/AdminNotificationsPage';
import { AdminReturnDetailPage } from '@/pages/AdminReturnDetailPage';
import { AdminReturnsPage } from '@/pages/AdminReturnsPage';
import { EmployeeDashboardPage } from '@/pages/EmployeeDashboardPage';
import { HistoryDetailPage } from '@/pages/HistoryDetailPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { IprReturnFormPage } from '@/pages/IprReturnFormPage';
import { LoginPage } from '@/pages/LoginPage';
import { MyReturnsPage } from '@/pages/MyReturnsPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

/** Sends an already-authenticated user to the dashboard for their role,
 * used on "/" and to keep logged-in users away from /login and /register. */
function RoleHome() {
  const { role, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner />;
  return <Navigate to={role === 'HOD' ? '/hod/dashboard' : '/dashboard'} replace />;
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

      {/* Employee & HOD Dual Access */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'HOD']}>
            <EmployeeDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-returns"
        element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'HOD']}>
            <MyReturnsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-returns/new"
        element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'HOD']}>
            <IprReturnFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-returns/:id"
        element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'HOD']}>
            <IprReturnFormPage />
          </ProtectedRoute>
        }
      />

      {/* Shared routes (Already had dual access) */}
      <Route
        path="/history"
        element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'HOD']}>
            <HistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/history/:iprId"
        element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'HOD']}>
            <HistoryDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={['EMPLOYEE', 'HOD']}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* HOD Only Routes */}
      <Route
        path="/hod/dashboard"
        element={
          <ProtectedRoute allowedRoles={['HOD']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hod/returns"
        element={
          <ProtectedRoute allowedRoles={['HOD']}>
            <AdminReturnsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hod/returns/:id"
        element={
          <ProtectedRoute allowedRoles={['HOD']}>
            <AdminReturnDetailPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/hod/returns/:iprId/history"
        element={
          <ProtectedRoute allowedRoles={['HOD']}>
            <HistoryDetailPage />
          </ProtectedRoute>
        }
      />
      
      <Route
        path="/hod/employees"
        element={
          <ProtectedRoute allowedRoles={['HOD']}>
            <AdminEmployeesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hod/notifications"
        element={
          <ProtectedRoute allowedRoles={['HOD']}>
            <AdminNotificationsPage />
          </ProtectedRoute>
        }
      />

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