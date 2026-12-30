import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute, DoctorRoute, AuthenticatedRoute, GuestRoute } from './components/RouteGuards';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import ReportsPage from './pages/ReportsPage';
import DoctorPage from './pages/DoctorPage';
import ProfilePage from './pages/ProfilePage';
import PostLoginAnimation from './components/PostLoginAnimation';

function ProtectedPage({ children }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

function DoctorProtectedPage({ children }) {
  return (
    <DoctorRoute>
      <Layout>{children}</Layout>
    </DoctorRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <PostLoginAnimation />
          <Routes>
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginPage />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute>
                  <RegisterPage />
                </GuestRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedPage>
                  <DashboardPage />
                </ProtectedPage>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedPage>
                  <HistoryPage />
                </ProtectedPage>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedPage>
                  <ReportsPage />
                </ProtectedPage>
              }
            />
            <Route
              path="/doctor"
              element={
                <DoctorProtectedPage>
                  <DoctorPage />
                </DoctorProtectedPage>
              }
            />
            <Route
              path="/profile"
              element={
                <AuthenticatedRoute>
                  <Layout>
                    <ProfilePage />
                  </Layout>
                </AuthenticatedRoute>
              }
            />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
