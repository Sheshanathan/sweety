const AppError = require('../utils/errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;
const ALLOWED_ROLES = ['PATIENT', 'DOCTOR'];
const DEMO_ACCOUNT_EMAILS = new Set(['demo@sweety.com', 'doctor@sweety.com']);
const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 72;

function isDemoEmail(email) {
  return typeof email === 'string' && DEMO_ACCOUNT_EMAILS.has(email.trim().toLowerCase());
}

function isValidEmail(email) {
  if (typeof email !== 'string' || email.length === 0 || email.length > MAX_EMAIL_LENGTH) {
    return false;
  }
  if (!EMAIL_REGEX.test(email)) {
    return false;
  }
  const [localPart] = email.split('@');
  if (!localPart || localPart.startsWith('.') || localPart.endsWith('.') || email.includes('..')) {
    return false;
  }
  return true;
}

function validateRegisterInput(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const rawRole = typeof body.role === 'string' ? body.role.trim().toUpperCase() : 'PATIENT';

  if (!name) {
    throw new AppError('Please enter your name.', 400);
  }
  if (name.length < 2 || name.length > 100 || CONTROL_CHAR_REGEX.test(name)) {
    throw new AppError('Name must be between 2 and 100 valid characters.', 400);
  }

  if (!email) {
    throw new AppError('Please enter your email address.', 400);
  }
  if (!isValidEmail(email)) {
    throw new AppError('Please enter a valid email address.', 400);
  }

  if (!password) {
    throw new AppError('Please enter a password.', 400);
  }
  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new AppError('Password must be 72 characters or fewer.', 400);
  }

  if (!ALLOWED_ROLES.includes(rawRole)) {
    throw new AppError('Please select a valid account role.', 400);
  }

  return { name, email, password, role: rawRole };
}

function validateLoginInput(body = {}) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) {
    throw new AppError('Please enter your email address.', 400);
  }
  if (!isValidEmail(email)) {
    throw new AppError('Please enter a valid email address.', 400);
  }
  if (!password) {
    throw new AppError('Please enter your password.', 400);
  }

  return { email, password };
}

function validateUpdateProfileInput(body = {}) {
  const updates = {};

  if (Object.prototype.hasOwnProperty.call(body, 'name')) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      throw new AppError('Please enter your name.', 400);
    }
    if (name.length < 2 || name.length > 100 || CONTROL_CHAR_REGEX.test(name)) {
      throw new AppError('Name must be between 2 and 100 valid characters.', 400);
    }
    updates.name = name;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'email')) {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email) {
      throw new AppError('Please enter your email address.', 400);
    }
    if (!isValidEmail(email)) {
      throw new AppError('Please enter a valid email address.', 400);
    }
    updates.email = email;
  }

  const wantsPasswordChange =
    (body.newPassword !== undefined && body.newPassword !== '') ||
    (body.currentPassword !== undefined && body.currentPassword !== '');

  if (wantsPasswordChange) {
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!currentPassword) {
      throw new AppError('Please enter your current password.', 400);
    }
    if (!newPassword) {
      throw new AppError('Please enter a new password.', 400);
    }
    if (newPassword.length < 8) {
      throw new AppError('New password must be at least 8 characters long.', 400);
    }
    if (newPassword.length > MAX_PASSWORD_LENGTH) {
      throw new AppError('New password must be 72 characters or fewer.', 400);
    }
    if (newPassword === currentPassword) {
      throw new AppError('New password must be different from your current password.', 400);
    }
    updates.currentPassword = currentPassword;
    updates.newPassword = newPassword;
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Please provide at least one field to update.', 400);
  }

  return updates;
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  validateUpdateProfileInput,
  isDemoEmail,
  isValidEmail,
};
