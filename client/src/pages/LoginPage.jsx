import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import { armPostLoginAnimation, clearPostLoginAnimation } from '../components/PostLoginAnimation';
import { EyeIcon, EyeOffIcon, CheckIcon, AlertIcon } from '../components/Icons';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState(null);

  const validate = () => {
    const next = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      next.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Please enter your password.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    armPostLoginAnimation();
    try {
      const loggedInUser = await login(email.trim(), password);
      navigate(loggedInUser?.role === 'DOCTOR' ? '/doctor' : '/dashboard', { replace: true });
    } catch (err) {
      clearPostLoginAnimation();
      setServerError(getApiErrorMessage(err, 'Unable to log in. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-brand">
          <BrandLogo size={96} onDark />
          <div className="auth-hero-brand-meta">
            <span className="auth-hero-brand-name">Sweety</span>
            <span className="auth-hero-brand-tag">Blood Glucose Tracker</span>
          </div>
        </div>

        <div className="auth-hero-content">
          <h1>Simple, calm blood glucose tracking every day.</h1>
          <p>
            Log your daily readings across key meal slots, spot trends with clear summaries,
            and stay on top of your health metrics.
          </p>
          <ul className="auth-feature-list">
            <li>
              <span className="auth-feature-dot"><CheckIcon size={14} /></span>
              Track up to 4 structured meal-time readings per day
            </li>
            <li>
              <span className="auth-feature-dot"><CheckIcon size={14} /></span>
              Daily, month-to-date, and previous-month reports
            </li>
            <li>
              <span className="auth-feature-dot"><CheckIcon size={14} /></span>
              Private, secure health logs isolated to your account
            </li>
          </ul>
        </div>

        <div className="auth-hero-footer">
          &copy; 2026 Sweety
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <BrandLogo size={62} />
            <span>Sweety</span>
          </div>

          <h2>Welcome back</h2>
          <p className="auth-subtitle">Sign in to view your glucose dashboard and logs.</p>

          {serverError && (
            <div className="alert alert-error" role="alert">
              <AlertIcon size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                className={`form-input ${errors.email ? 'has-error' : ''}`}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (selectedDemo) setSelectedDemo(null);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                autoComplete="email"
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <div className="input-with-addon">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${errors.password ? 'has-error' : ''}`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (selectedDemo) setSelectedDemo(null);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-addon-right"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner-sm" />
                  Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <div className="auth-footer-link">
            Don&apos;t have an account? <Link to="/register">Create one</Link>
          </div>

          <div className="demo-divider">
            <span>Try a demo account</span>
          </div>

          <div className="demo-accounts-grid">
            <button
              type="button"
              className={`demo-account-btn ${selectedDemo === 'PATIENT' ? 'active' : ''}`}
              aria-pressed={selectedDemo === 'PATIENT'}
              onClick={() => {
                setEmail('demo@sweety.com');
                setPassword(DEMO_PASSWORD);
                setSelectedDemo('PATIENT');
                setErrors({});
                setServerError('');
              }}
            >
              <span className="demo-account-top">
                <span className="demo-account-role">Patient</span>
                {selectedDemo === 'PATIENT' && <CheckIcon size={14} />}
              </span>
              <span className="demo-account-email">demo@sweety.com</span>
            </button>

            <button
              type="button"
              className={`demo-account-btn ${selectedDemo === 'DOCTOR' ? 'active' : ''}`}
              aria-pressed={selectedDemo === 'DOCTOR'}
              onClick={() => {
                setEmail('doctor@sweety.com');
                setPassword(DEMO_PASSWORD);
                setSelectedDemo('DOCTOR');
                setErrors({});
                setServerError('');
              }}
            >
              <span className="demo-account-top">
                <span className="demo-account-role">Doctor</span>
                {selectedDemo === 'DOCTOR' && <CheckIcon size={14} />}
              </span>
              <span className="demo-account-email">doctor@sweety.com</span>
            </button>
          </div>

          <p className="demo-password-note">
            {DEMO_PASSWORD
              ? 'Demo credentials filled from local VITE_DEMO_PASSWORD.'
              : 'Use the DEMO_USER_PASSWORD configured in server/.env.'}
          </p>
        </div>
      </div>
    </div>
  );
}
