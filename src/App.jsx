import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import BrandLoader from './components/common/BrandLoader';
import AppLayout from './components/layout/AppLayout';

import LoginPage from './pages/auth/LoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

const DashboardRouter = lazy(() => import('./pages/dashboards/DashboardRouter'));
const LeadsPage = lazy(() => import('./pages/leads/LeadsPage'));
const LeadDetailsPage = lazy(() => import('./pages/leads/LeadDetailsPage'));
const FollowUpsPage = lazy(() => import('./pages/followups/FollowUpsPage'));
const ClientsPage = lazy(() => import('./pages/clients/ClientsPage'));
const ClientProfilePage = lazy(() => import('./pages/clients/ClientProfilePage'));
const ApplicationsPage = lazy(() => import('./pages/applications/ApplicationsPage'));
const CreateApplicationPage = lazy(() => import('./pages/applications/CreateApplicationPage'));
const ApplicationDetailsPage = lazy(() => import('./pages/applications/ApplicationDetailsPage'));
const VerificationQueuePage = lazy(() => import('./pages/verification/VerificationQueuePage'));
const DocumentsPage = lazy(() => import('./pages/documents/DocumentsPage'));
const PaymentRequestsPage = lazy(() => import('./pages/finance/PaymentRequestsPage'));
const PaymentsPage = lazy(() => import('./pages/finance/PaymentsPage'));
const InvoicesPage = lazy(() => import('./pages/finance/InvoicesPage'));
const EmployeesPage = lazy(() => import('./pages/employees/EmployeesPage'));
const EmployeeProfilePage = lazy(() => import('./pages/employees/EmployeeProfilePage'));
const HierarchyPage = lazy(() => import('./pages/employees/HierarchyPage'));
const AttendancePage = lazy(() => import('./pages/attendance/AttendancePage'));
const CommissionsPage = lazy(() => import('./pages/commissions/CommissionsPage'));
const MyScorePage = lazy(() => import('./pages/performance/MyScorePage'));
const ReportsPage = lazy(() => import('./pages/reports/ReportsPage'));
const NotificationsPage = lazy(() => import('./pages/notifications/NotificationsPage'));
const ServicesPage = lazy(() => import('./pages/services/ServicesPage'));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage'));
const AuditLogsPage = lazy(() => import('./pages/audit/AuditLogsPage'));
const PublicPaymentPage = lazy(() => import('./pages/public/PublicPaymentPage'));

export default function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <SocketProvider>
            <BrowserRouter>
          <Suspense fallback={<BrandLoader fullScreen={false} message="Loading module..." />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/pay/:requestId" element={<PublicPaymentPage />} />

              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardRouter />} />
                <Route path="leads" element={<LeadsPage />} />
                <Route path="leads/:id" element={<LeadDetailsPage />} />
                <Route path="follow-ups" element={<FollowUpsPage />} />
                <Route path="clients" element={<ClientsPage />} />
                <Route path="clients/:id" element={<ClientProfilePage />} />
                <Route path="applications" element={<ApplicationsPage />} />
                <Route path="applications/create" element={<CreateApplicationPage />} />
                <Route path="applications/:id" element={<ApplicationDetailsPage />} />
                <Route path="verification-queue" element={<VerificationQueuePage />} />
                <Route path="documents" element={<DocumentsPage />} />
                <Route path="payment-requests" element={<PaymentRequestsPage />} />
                <Route path="payments" element={<PaymentsPage />} />
                <Route path="invoices" element={<InvoicesPage />} />
                <Route path="services" element={<ServicesPage />} />
                <Route path="employees" element={<EmployeesPage />} />
                <Route path="employees/:id" element={<EmployeeProfilePage />} />
                <Route
                  path="hierarchy"
                  element={
                    <ProtectedRoute roles={['SUPER_ADMIN', 'ADMIN']}>
                      <HierarchyPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="commissions" element={<CommissionsPage />} />
                <Route path="my-score" element={<MyScorePage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route
                  path="settings"
                  element={
                    <ProtectedRoute roles={['SUPER_ADMIN']}>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="audit-logs"
                  element={
                    <ProtectedRoute roles={['SUPER_ADMIN']}>
                      <AuditLogsPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
