import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import {
  ProtectedRoute,
  DoctorRoute,
  AuthenticatedRoute,
  GuestRoute,
  LoaderScreen,
} from './components/RouteGuards';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';
import PostLoginAnimation from './components/PostLoginAnimation';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const DoctorPage = lazy(() => import('./pages/DoctorPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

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
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <PostLoginAnimation />
            <Suspense fallback={<LoaderScreen message="Loading view…" />}>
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
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
