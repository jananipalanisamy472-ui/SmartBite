import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, ROLE_HOME } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import AuthPage from './pages/AuthPages';
import StudentDashboard from './pages/StudentDashboard';
import FoodCourtPage from './pages/FoodCourtPage';
import MessBookingPage from './pages/MessBookingPage';
import DeliveryTrackingPage from './pages/DeliveryTrackingPage';
import KitchenPage from './pages/KitchenPage';
import InventoryPage from './pages/InventoryPage';
import AdminDashboard from './pages/AdminDashboard';
import AnalyticsPage from './pages/AnalyticsPage';
import { FeedbackPage, NotificationsPage } from './pages/FeedbackNotificationsPage';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME[user.role] || '/student'} replace />;
}

function ProtectedPage({ allowedRoles, children }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <CartProvider>
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/register" element={<AuthPage mode="register" />} />

              <Route
                path="/student"
                element={
                  <ProtectedPage allowedRoles={['student', 'admin']}>
                    <StudentDashboard />
                  </ProtectedPage>
                }
              />
              <Route
                path="/food-court"
                element={
                  <ProtectedPage allowedRoles={['student', 'admin', 'kitchen']}>
                    <FoodCourtPage />
                  </ProtectedPage>
                }
              />
              <Route
                path="/mess-booking"
                element={
                  <ProtectedPage allowedRoles={['student', 'admin', 'kitchen']}>
                    <MessBookingPage />
                  </ProtectedPage>
                }
              />
              <Route
                path="/deliveries"
                element={
                  <ProtectedPage allowedRoles={['student', 'admin', 'kitchen', 'delivery']}>
                    <DeliveryTrackingPage />
                  </ProtectedPage>
                }
              />
              <Route
                path="/delivery"
                element={
                  <ProtectedPage allowedRoles={['delivery', 'admin']}>
                    <DeliveryTrackingPage />
                  </ProtectedPage>
                }
              />
              <Route
                path="/kitchen"
                element={
                  <ProtectedPage allowedRoles={['kitchen', 'admin']}>
                    <KitchenPage />
                  </ProtectedPage>
                }
              />
              <Route
                path="/inventory"
                element={
                  <ProtectedPage allowedRoles={['kitchen', 'admin']}>
                    <InventoryPage />
                  </ProtectedPage>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedPage allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedPage>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedPage allowedRoles={['admin', 'kitchen']}>
                    <AnalyticsPage />
                  </ProtectedPage>
                }
              />
              <Route
                path="/feedback"
                element={
                  <ProtectedPage allowedRoles={['student', 'admin']}>
                    <FeedbackPage />
                  </ProtectedPage>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedPage allowedRoles={['student', 'admin', 'kitchen', 'delivery']}>
                    <NotificationsPage />
                  </ProtectedPage>
                }
              />

              <Route path="*" element={<HomeRedirect />} />
            </Routes>
          </CartProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
