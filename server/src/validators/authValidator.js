const AppError = require('../utils/errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = ['PATIENT', 'DOCTOR'];

function validateRegisterInput(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const rawRole = typeof body.role === 'string' ? body.role.trim().toUpperCase() : 'PATIENT';

  if (!name) {
    throw new AppError('Please enter your name.', 400);
  }
  if (name.length < 2 || name.length > 100) {
    throw new AppError('Name must be between 2 and 100 characters.', 400);
  }

  if (!email) {
    throw new AppError('Please enter your email address.', 400);
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError('Please enter a valid email address.', 400);
  }

  if (!password) {
    throw new AppError('Please enter a password.', 400);
  }
  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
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
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError('Please enter a valid email address.', 400);
  }
  if (!password) {
    throw new AppError('Please enter your password.', 400);
  }

  return { email, password };
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
};
