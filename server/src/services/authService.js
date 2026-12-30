const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const prisma = require('../config/prisma');
const AppError = require('../utils/errors');
const { isDemoEmail } = require('../validators/authValidator');

const BCRYPT_ROUNDS = 10;

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || 'PATIENT',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function signToken(userId, role) {
  return jwt.sign({ userId, role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function registerUser({ name, email, password, role = 'PATIENT' }) {
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const token = signToken(user.id, user.role);
    return {
      user: sanitizeUser(user),
      token,
    };
  } catch (err) {
    if (err && err.code === 'P2002') {
      throw new AppError('An account with this email already exists.', 409);
    }
    throw err;
  }
}

async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user.id, user.role);
  return {
    user: sanitizeUser(user),
    token,
  };
}

async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  return sanitizeUser(user);
}

async function updateCurrentUser(userId, updates) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!existing) {
    throw new AppError('User account not found.', 404);
  }

  const demoLocked = isDemoEmail(existing.email);
  const changingEmail = updates.email !== undefined && updates.email !== existing.email;
  const changingPassword = updates.newPassword !== undefined;

  if (demoLocked && (changingEmail || changingPassword)) {
    throw new AppError('Demo account email and password cannot be changed.', 403);
  }

  const data = {};

  if (updates.name !== undefined) {
    data.name = updates.name;
  }

  if (changingEmail) {
    const taken = await prisma.user.findUnique({
      where: { email: updates.email },
      select: { id: true },
    });
    if (taken) {
      throw new AppError('An account with this email already exists.', 409);
    }
    data.email = updates.email;
  }

  if (updates.newPassword !== undefined) {
    const isMatch = await bcrypt.compare(updates.currentPassword, existing.password);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 401);
    }
    data.password = await bcrypt.hash(updates.newPassword, BCRYPT_ROUNDS);
  }

  if (Object.keys(data).length === 0) {
    return sanitizeUser(existing);
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return sanitizeUser(updated);
  } catch (err) {
    if (err && err.code === 'P2002') {
      throw new AppError('An account with this email already exists.', 409);
    }
    throw err;
  }
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  updateCurrentUser,
  sanitizeUser,
};
