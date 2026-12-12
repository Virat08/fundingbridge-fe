import React from 'react';
import { useAuth } from '../../context/AuthContext';
import SuperAdminDashboard from './SuperAdminDashboard';
import AdminDashboard from './AdminDashboard';
import SalesManagerDashboard from './SalesManagerDashboard';
import SalesExecutiveDashboard from './SalesExecutiveDashboard';

export default function DashboardRouter() {
  const { user } = useAuth();
  if (user?.role === 'SUPER_ADMIN') return <SuperAdminDashboard />;
  if (user?.role === 'ADMIN') return <AdminDashboard />;
  if (user?.role === 'SALES_MANAGER') return <SalesManagerDashboard />;
  return <SalesExecutiveDashboard />;
}
