const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function pad2(num) {
  return String(num).padStart(2, '0');
}

function getTodayDateString() {
  const now = new Date();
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

function isFutureDate(dateStr) {
  return dateStr > getTodayDateString();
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
  getTodayDateString,
  isValidDateString,
  parseDateToUTC,
  formatDateFromUTC,
  isFutureDate,
  getMonthToDateRange,
  getPreviousMonthRange,
};
