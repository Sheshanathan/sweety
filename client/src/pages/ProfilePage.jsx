import React, { useState, useEffect } from 'react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EyeIcon, EyeOffIcon, AlertIcon, CheckIcon } from '../components/Icons';

const DEMO_EMAILS = ['demo@sweety.com', 'doctor@sweety.com'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmailAddress(email) {
  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) return false;
  const [localPart] = email.split('@');
  if (!localPart || localPart.startsWith('.') || localPart.endsWith('.') || email.includes('..')) {
    return false;
  }
  return true;
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const isDemoAccount = DEMO_EMAILS.includes((user?.email || '').toLowerCase());

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileErrors, setProfileErrors] = useState({});
  const [profileServerError, setProfileServerError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordServerError, setPasswordServerError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user]);

  const isProfileDirty =
    name.trim() !== (user?.name || '') ||
    (!isDemoAccount && email.trim().toLowerCase() !== (user?.email || '').toLowerCase());

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileServerError('');
    const next = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      next.name = 'Please enter your name.';
    } else if (trimmedName.length < 2 || trimmedName.length > 100) {
      next.name = 'Name must be between 2 and 100 characters.';
    }

    if (!isDemoAccount) {
      if (!trimmedEmail) {
        next.email = 'Please enter your email address.';
      } else if (!isValidEmailAddress(trimmedEmail)) {
        next.email = 'Please enter a valid email address.';
      }
    }

    setProfileErrors(next);
    if (Object.keys(next).length > 0 || !isProfileDirty) return;

    setSavingProfile(true);
    try {
      const payload = isDemoAccount
        ? { name: trimmedName }
        : { name: trimmedName, email: trimmedEmail };

      const res = await api.put('/auth/me', payload);
      updateUser(res.data.data.user);
      showToast('Personal details updated successfully.');
    } catch (err) {
      setProfileServerError(getApiErrorMessage(err, 'Could not update personal details.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (isDemoAccount) return;

    setPasswordServerError('');
    const next = {};

    if (!currentPassword) {
      next.currentPassword = 'Please enter your current password.';
    }
    if (!newPassword) {
      next.newPassword = 'Please enter a new password.';
    } else if (newPassword.length < 8) {
      next.newPassword = 'New password must be at least 8 characters long.';
    } else if (newPassword.length > 72) {
      next.newPassword = 'New password must be 72 characters or fewer.';
    } else if (newPassword === currentPassword) {
      next.newPassword = 'New password must be different from your current password.';
    }

    if (!confirmNewPassword) {
      next.confirmNewPassword = 'Please confirm your new password.';
    } else if (confirmNewPassword !== newPassword) {
      next.confirmNewPassword = 'Passwords do not match.';
    }

    setPasswordErrors(next);
    if (Object.keys(next).length > 0) return;

    setSavingPassword(true);
    try {
      await api.put('/auth/me', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated successfully.');
    } catch (err) {
      setPasswordServerError(getApiErrorMessage(err, 'Could not update password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Account</h1>
          <p className="page-subtitle">Update your personal details or change your password.</p>
        </div>
        <span className="badge badge-elevated" style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
          Role: {user?.role === 'DOCTOR' ? 'Doctor' : 'Patient'}
        </span>
      </div>

      {isDemoAccount && (
        <div className="alert alert-info" role="status">
          <AlertIcon size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Demo account email and password are locked so the quick-fill login options keep working.
          </span>
        </div>
      )}

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Personal Details</h2>
              <p className="card-subtitle">Your name and email shown across Sweety</p>
            </div>
          </div>

          {profileServerError && (
            <div className="alert alert-error" role="alert">
              <AlertIcon size={18} />
              <span>{profileServerError}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="profile-name">Full name</label>
              <input
                id="profile-name"
                type="text"
                maxLength={100}
                className={`form-input ${profileErrors.name ? 'has-error' : ''}`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (profileErrors.name) setProfileErrors((prev) => ({ ...prev, name: '' }));
                }}
              />
              {profileErrors.name && <span className="field-error">{profileErrors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="profile-email">Email address</label>
              <input
                id="profile-email"
                type="email"
                maxLength={254}
                disabled={isDemoAccount}
                className={`form-input ${profileErrors.email ? 'has-error' : ''}`}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (profileErrors.email) setProfileErrors((prev) => ({ ...prev, email: '' }));
                }}
              />
              {isDemoAccount ? (
                <span className="field-hint">Seeded demo email cannot be changed.</span>
              ) : (
                profileErrors.email && <span className="field-error">{profileErrors.email}</span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={savingProfile || !isProfileDirty}
            >
              {savingProfile ? (
                <>
                  <span className="spinner-sm" />
                  Saving…
                </>
              ) : (
                <>
                  <CheckIcon size={16} />
                  Save details
                </>
              )}
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Change Password</h2>
              <p className="card-subtitle">Keep your account secure with a strong password</p>
            </div>
          </div>

          {passwordServerError && (
            <div className="alert alert-error" role="alert">
              <AlertIcon size={18} />
              <span>{passwordServerError}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="current-password">Current password</label>
              <div className="input-with-addon">
                <input
                  id="current-password"
                  type={showCurrent ? 'text' : 'password'}
                  disabled={isDemoAccount}
                  className={`form-input ${passwordErrors.currentPassword ? 'has-error' : ''}`}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (passwordErrors.currentPassword) {
                      setPasswordErrors((prev) => ({ ...prev, currentPassword: '' }));
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={isDemoAccount}
                  className="input-addon-right"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                >
                  {showCurrent ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                </button>
              </div>
              {passwordErrors.currentPassword && (
                <span className="field-error">{passwordErrors.currentPassword}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="new-password">New password</label>
              <div className="input-with-addon">
                <input
                  id="new-password"
                  type={showNew ? 'text' : 'password'}
                  disabled={isDemoAccount}
                  maxLength={72}
                  className={`form-input ${passwordErrors.newPassword ? 'has-error' : ''}`}
                  placeholder="8–72 characters"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (passwordErrors.newPassword) {
                      setPasswordErrors((prev) => ({ ...prev, newPassword: '' }));
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={isDemoAccount}
                  className="input-addon-right"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                >
                  {showNew ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                </button>
              </div>
              {passwordErrors.newPassword && (
                <span className="field-error">{passwordErrors.newPassword}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm-new-password">Confirm new password</label>
              <input
                id="confirm-new-password"
                type={showNew ? 'text' : 'password'}
                disabled={isDemoAccount}
                maxLength={72}
                className={`form-input ${passwordErrors.confirmNewPassword ? 'has-error' : ''}`}
                value={confirmNewPassword}
                onChange={(e) => {
                  setConfirmNewPassword(e.target.value);
                  if (passwordErrors.confirmNewPassword) {
                    setPasswordErrors((prev) => ({ ...prev, confirmNewPassword: '' }));
                  }
                }}
              />
              {passwordErrors.confirmNewPassword && (
                <span className="field-error">{passwordErrors.confirmNewPassword}</span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={savingPassword || isDemoAccount}
            >
              {savingPassword ? (
                <>
                  <span className="spinner-sm" />
                  Updating…
                </>
              ) : (
                'Update password'
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
