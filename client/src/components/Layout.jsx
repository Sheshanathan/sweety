import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from './ConfirmDialog';
import {
  DropletIcon,
  DashboardIcon,
  ListIcon,
  ChartIcon,
  UserIcon,
  LogoutIcon,
  MenuIcon,
  CloseIcon,
} from './Icons';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleConfirmLogout = () => {
    setConfirmLogoutOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const closeSidebar = () => setSidebarOpen(false);
  const isDoctor = user?.role === 'DOCTOR';
  const homePath = isDoctor ? '/doctor' : '/dashboard';

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <NavLink to={homePath} className="sidebar-brand" onClick={closeSidebar}>
            <div className="brand-mark brand-mark-blue" style={{ width: 34, height: 34, borderRadius: 10 }}>
              <DropletIcon size={18} />
            </div>
            <span>Sweety</span>
          </NavLink>
          <button
            type="button"
            className="btn btn-ghost btn-icon sidebar-close"
            onClick={closeSidebar}
            aria-label="Close navigation menu"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {isDoctor ? (
            <NavLink
              to="/doctor"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeSidebar}
            >
              <DashboardIcon size={18} />
              Doctor Portal
            </NavLink>
          ) : (
            <>
              <NavLink
                to="/dashboard"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
              >
                <DashboardIcon size={18} />
                Dashboard
              </NavLink>
              <NavLink
                to="/history"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
              >
                <ListIcon size={18} />
                Reading History
              </NavLink>
              <NavLink
                to="/reports"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeSidebar}
              >
                <ChartIcon size={18} />
                Reports
              </NavLink>
            </>
          )}
          <NavLink
            to="/profile"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <UserIcon size={18} />
            Profile
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">
                {user?.name}
                {isDoctor && (
                  <span className="badge badge-elevated" style={{ marginLeft: 6, fontSize: '0.68rem' }}>
                    Doctor
                  </span>
                )}
              </div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-full btn-sm"
            onClick={() => setConfirmLogoutOpen(true)}
          >
            <LogoutIcon size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-topbar">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <MenuIcon size={20} />
          </button>
          <div className="sidebar-brand">
            <div className="brand-mark brand-mark-blue" style={{ width: 30, height: 30, borderRadius: 8 }}>
              <DropletIcon size={16} />
            </div>
            <span style={{ fontSize: '1.05rem' }}>Sweety</span>
          </div>
          <div style={{ width: 34 }} />
        </header>

        <main className="page-content">{children}</main>
      </div>

      <ConfirmDialog
        open={confirmLogoutOpen}
        title="Sign out of Sweety?"
        message="You will need to log in again to access your readings and reports."
        confirmLabel="Sign out"
        onConfirm={handleConfirmLogout}
        onCancel={() => setConfirmLogoutOpen(false)}
      />
    </div>
  );
}
