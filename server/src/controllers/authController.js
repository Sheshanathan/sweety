const {
  validateRegisterInput,
  validateLoginInput,
  validateUpdateProfileInput,
} = require('../validators/authValidator');
const {
  registerUser,
  loginUser,
  getCurrentUser,
  updateCurrentUser,
} = require('../services/authService');
const { sendSuccess } = require('../utils/response');

async function register(req, res) {
  const input = validateRegisterInput(req.body);
  const result = await registerUser(input);
  return sendSuccess(res, 201, 'Account created successfully.', result);
}

async function login(req, res) {
  const input = validateLoginInput(req.body);
  const result = await loginUser(input);
  return sendSuccess(res, 200, 'Login successful.', result);
}

async function me(req, res) {
  const user = await getCurrentUser(req.user.id);
  return sendSuccess(res, 200, 'User profile retrieved successfully.', { user });
}

async function updateMe(req, res) {
  const input = validateUpdateProfileInput(req.body);
  const user = await updateCurrentUser(req.user.id, input);
  return sendSuccess(res, 200, 'Profile updated successfully.', { user });
}

module.exports = {
  register,
  login,
  me,
  updateMe,
};
