import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="full-loader">
        <div className="spinner" />
        <span>Loading your workspace…</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.role === 'DOCTOR') {
    return <Navigate to="/doctor" replace />;
  }

  return children;
}

export function DoctorRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="full-loader">
        <div className="spinner" />
        <span>Loading doctor portal…</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.role !== 'DOCTOR') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export function AuthenticatedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="full-loader">
        <div className="spinner" />
        <span>Loading your workspace…</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export function GuestRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="full-loader">
        <div className="spinner" />
        <span>Loading Sweety…</span>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={user?.role === 'DOCTOR' ? '/doctor' : '/dashboard'} replace />;
  }

  return children;
}
