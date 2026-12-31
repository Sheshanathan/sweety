const AppError = require('../utils/errors');
const { isValidDateString } = require('../utils/date');
const { isValidSlot } = require('../utils/slots');
const { sendSuccess } = require('../utils/response');
const {
  validateUuid,
  validateCreateReading,
  validateUpdateReading,
  parsePositiveIntParam,
} = require('../validators/readingValidator');
const {
  createReading,
  listReadings,
  getReadingById,
  updateReading,
  deleteReading,
} = require('../services/readingService');

async function create(req, res) {
  const clientTimeZone = req.headers['x-client-timezone'];
  const input = validateCreateReading(req.body, clientTimeZone);
  const reading = await createReading(req.user.id, input);
  return sendSuccess(res, 201, 'Reading added successfully.', reading);
}

async function list(req, res) {
  const filters = {};

  if (req.query.date) {
    const dateStr = String(req.query.date).trim();
    if (!isValidDateString(dateStr)) {
      throw new AppError('Please provide a valid date in YYYY-MM-DD format.', 400);
    }
    filters.date = dateStr;
  }

  if (req.query.startDate) {
    const startStr = String(req.query.startDate).trim();
    if (!isValidDateString(startStr)) {
      throw new AppError('Please provide a valid startDate in YYYY-MM-DD format.', 400);
    }
    filters.startDate = startStr;
  }

  if (req.query.endDate) {
    const endStr = String(req.query.endDate).trim();
    if (!isValidDateString(endStr)) {
      throw new AppError('Please provide a valid endDate in YYYY-MM-DD format.', 400);
    }
    filters.endDate = endStr;
  }

  if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
    throw new AppError('startDate cannot be after endDate.', 400);
  }

  if (req.query.slot) {
    const slot = String(req.query.slot).trim().toUpperCase();
    if (!isValidSlot(slot)) {
      throw new AppError('Please select a valid time slot.', 400);
    }
    filters.slot = slot;
  }

  if (req.query.sort) {
    filters.sort = String(req.query.sort).toLowerCase() === 'asc' ? 'asc' : 'desc';
  }

  const page = parsePositiveIntParam(req.query.page, 'page');
  const limit = parsePositiveIntParam(req.query.limit, 'limit');
  if (page !== undefined) filters.page = page;
  if (limit !== undefined) filters.limit = limit;

  const { readings, meta } = await listReadings(req.user.id, filters);
  return sendSuccess(res, 200, 'Readings retrieved successfully.', readings, meta);
}

async function getById(req, res) {
  const readingId = validateUuid(req.params.id);
  const reading = await getReadingById(req.user.id, readingId);
  return sendSuccess(res, 200, 'Reading retrieved successfully.', reading);
}

async function update(req, res) {
  const readingId = validateUuid(req.params.id);
  const clientTimeZone = req.headers['x-client-timezone'];
  const updates = validateUpdateReading(req.body, clientTimeZone);
  const reading = await updateReading(req.user.id, readingId, updates);
  return sendSuccess(res, 200, 'Reading updated successfully.', reading);
}

async function remove(req, res) {
  const readingId = validateUuid(req.params.id);
  const deleted = await deleteReading(req.user.id, readingId);
  return sendSuccess(res, 200, 'Reading deleted successfully.', deleted);
}

module.exports = {
  create,
  list,
  getById,
  update,
  remove,
};
