const AppError = require('../utils/errors');
const { isValidDateString, isFutureDate } = require('../utils/date');
const { isValidSlot } = require('../utils/slots');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INTEGER_STRING_REGEX = /^-?\d+$/;

function validateUuid(id, label = 'reading ID') {
  if (typeof id !== 'string' || !UUID_REGEX.test(id)) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
  return id;
}

function validateDateField(rawDate, timeZone = undefined) {
  if (rawDate === undefined || rawDate === null || (typeof rawDate === 'string' && rawDate.trim() === '')) {
    throw new AppError('Please select a date.', 400);
  }
  if (typeof rawDate !== 'string') {
    throw new AppError('Please provide a valid date in YYYY-MM-DD format.', 400);
  }
  const dateStr = rawDate.trim();
  if (!isValidDateString(dateStr)) {
    throw new AppError('Please provide a valid date in YYYY-MM-DD format.', 400);
  }
  if (isFutureDate(dateStr, timeZone)) {
    throw new AppError('Date cannot be in the future.', 400);
  }
  return dateStr;
}

function validateSlotField(rawSlot) {
  if (rawSlot === undefined || rawSlot === null || (typeof rawSlot === 'string' && rawSlot.trim() === '')) {
    throw new AppError('Please select a time slot.', 400);
  }
  if (typeof rawSlot !== 'string') {
    throw new AppError('Please select a valid time slot.', 400);
  }
  const slot = rawSlot.trim().toUpperCase();
  if (!isValidSlot(slot)) {
    throw new AppError('Please select a valid time slot.', 400);
  }
  return slot;
}

function validateGlucoseValue(rawValue) {
  if (
    rawValue === undefined ||
    rawValue === null ||
    (typeof rawValue === 'string' && rawValue.trim() === '')
  ) {
    throw new AppError('Please enter a glucose value.', 400);
  }

  if (typeof rawValue === 'boolean' || typeof rawValue === 'object') {
    throw new AppError('Value must be a whole number.', 400);
  }

  let parsed;
  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
      throw new AppError('Value must be a whole number.', 400);
    }
    parsed = rawValue;
  } else if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!INTEGER_STRING_REGEX.test(trimmed)) {
      throw new AppError('Value must be a whole number.', 400);
    }
    parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed)) {
      throw new AppError('Value must be a whole number.', 400);
    }
  } else {
    throw new AppError('Value must be a whole number.', 400);
  }

  if (parsed < 40 || parsed > 600) {
    throw new AppError('Value must be between 40 and 600 mg/dl.', 400);
  }

  return parsed;
}

function validateCreateReading(body = {}, timeZone = undefined) {
  const date = validateDateField(body.date, timeZone);
  const slot = validateSlotField(body.slot);
  const value = validateGlucoseValue(body.value);
  return { date, slot, value };
}

function validateUpdateReading(body = {}, timeZone = undefined) {
  const updates = {};
  if (Object.prototype.hasOwnProperty.call(body, 'date')) {
    updates.date = validateDateField(body.date, timeZone);
  }
  if (Object.prototype.hasOwnProperty.call(body, 'slot')) {
    updates.slot = validateSlotField(body.slot);
  }
  if (Object.prototype.hasOwnProperty.call(body, 'value')) {
    updates.value = validateGlucoseValue(body.value);
  }
  if (Object.keys(updates).length === 0) {
    throw new AppError('Please provide at least one field to update.', 400);
  }
  return updates;
}

function validateReportDateQuery(rawDate) {
  if (rawDate === undefined || rawDate === null || String(rawDate).trim() === '') {
    throw new AppError('Please select a date.', 400);
  }
  const dateStr = String(rawDate).trim();
  if (!isValidDateString(dateStr)) {
    throw new AppError('Please provide a valid date in YYYY-MM-DD format.', 400);
  }
  return dateStr;
}

function parsePositiveIntParam(raw, label) {
  if (raw === undefined || raw === null || raw === '') {
    return undefined;
  }
  const str = String(raw).trim();
  if (!/^\d+$/.test(str)) {
    throw new AppError(`Invalid ${label} query parameter.`, 400);
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num < 1) {
    throw new AppError(`Invalid ${label} query parameter.`, 400);
  }
  return num;
}

module.exports = {
  validateUuid,
  validateDateField,
  validateSlotField,
  validateGlucoseValue,
  validateCreateReading,
  validateUpdateReading,
  validateReportDateQuery,
  parsePositiveIntParam,
};
