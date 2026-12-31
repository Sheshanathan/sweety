const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function pad2(num) {
  return String(num).padStart(2, '0');
}

function isValidTimeZone(timeZone) {
  if (typeof timeZone !== 'string' || !timeZone.trim()) {
    return false;
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timeZone.trim() });
    return true;
  } catch {
    return false;
  }
}

function getTodayDateString(timeZone = undefined) {
  const now = new Date();
  if (timeZone && isValidTimeZone(timeZone)) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone.trim(),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  }
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function parseDateToUTC(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDateFromUTC(dateObj) {
  if (typeof dateObj === 'string') {
    return dateObj.slice(0, 10);
  }
  return dateObj.toISOString().slice(0, 10);
}

function isFutureDate(dateStr, timeZone = undefined) {
  return dateStr > getTodayDateString(timeZone);
}

function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const startStr = `${year}-${pad2(month)}-01`;
  return {
    startDate: parseDateToUTC(startStr),
    endDate: parseDateToUTC(dateStr),
    start: startStr,
    end: dateStr,
  };
}

function getPreviousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const prevMonthYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const daysInPrevMonth = new Date(Date.UTC(prevMonthYear, prevMonth, 0)).getUTCDate();
  const startStr = `${prevMonthYear}-${pad2(prevMonth)}-01`;
  const endStr = `${prevMonthYear}-${pad2(prevMonth)}-${pad2(daysInPrevMonth)}`;
  return {
    startDate: parseDateToUTC(startStr),
    endDate: parseDateToUTC(endStr),
    start: startStr,
    end: endStr,
  };
}

module.exports = {
  isValidTimeZone,
  getTodayDateString,
  isValidDateString,
  parseDateToUTC,
  formatDateFromUTC,
  isFutureDate,
  getMonthToDateRange,
  getPreviousMonthRange,
};
