import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

export function LoaderScreen({ message }) {
  return (
    <div className="full-loader">
      <BrandLogo size={96} pulse />
      <span style={{ fontSize: '0.94rem', color: 'var(--text-secondary)' }}>{message}</span>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoaderScreen message="Loading your workspace…" />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (user?.role === 'DOCTOR') return <Navigate to="/doctor" replace />;

  return children;
}

export function DoctorRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoaderScreen message="Loading your patients…" />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  if (user?.role !== 'DOCTOR') return <Navigate to="/dashboard" replace />;

  return children;
}

export function AuthenticatedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoaderScreen message="Loading your workspace…" />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;

  return children;
}

export function GuestRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return <LoaderScreen message="Loading Sweety…" />;
  if (isAuthenticated) {
    return <Navigate to={user?.role === 'DOCTOR' ? '/doctor' : '/dashboard'} replace />;
  }

  return children;
}
