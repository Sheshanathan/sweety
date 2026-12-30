const prisma = require('../config/prisma');
const {
  parseDateToUTC,
  formatDateFromUTC,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require('../utils/date');
const { serializeReading, sortReadingsByDateAndSlot } = require('./readingService');
const { getCachedReport, setCachedReport } = require('./cacheService');

function roundOneDecimal(value) {
  return Math.round(value * 10) / 10;
}

function calculateStats(readings) {
  if (!readings || readings.length === 0) {
    return {
      hasReadings: false,
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      message: 'No readings recorded for this period yet.',
    };
  }

  let highest = readings[0].value;
  let lowest = readings[0].value;
  let sum = 0;

  for (const reading of readings) {
    if (reading.value > highest) highest = reading.value;
    if (reading.value < lowest) lowest = reading.value;
    sum += reading.value;
  }

  return {
    hasReadings: true,
    count: readings.length,
    highest,
    lowest,
    average: roundOneDecimal(sum / readings.length),
    message: null,
  };
}

function buildDailySeries(readings) {
  const grouped = new Map();

  for (const reading of readings) {
    const dateStr = formatDateFromUTC(reading.date);
    if (!grouped.has(dateStr)) {
      grouped.set(dateStr, []);
    }
    grouped.get(dateStr).push(reading.value);
  }

  return Array.from(grouped.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, values]) => {
      const sum = values.reduce((acc, v) => acc + v, 0);
      return {
        date,
        average: roundOneDecimal(sum / values.length),
        highest: Math.max(...values),
        lowest: Math.min(...values),
        count: values.length,
      };
    });
}

async function getDailyReport(userId, dateStr) {
  const cached = await getCachedReport(userId, 'daily', dateStr);
  if (cached) return cached;

  const dateObj = parseDateToUTC(dateStr);

  const rawReadings = await prisma.reading.findMany({
    where: {
      userId,
      date: dateObj,
    },
    orderBy: [{ slot: 'asc' }],
  });

  const sorted = sortReadingsByDateAndSlot(rawReadings, 'asc').map(serializeReading);
  const stats = calculateStats(rawReadings);

  const report = {
    type: 'daily',
    selectedDate: dateStr,
    date: dateStr,
    range: {
      start: dateStr,
      end: dateStr,
    },
    ...stats,
    readings: sorted,
  };

  await setCachedReport(userId, 'daily', dateStr, report);
  return report;
}

async function getMonthToDateReport(userId, dateStr) {
  const cached = await getCachedReport(userId, 'month-to-date', dateStr);
  if (cached) return cached;

  const { startDate, endDate, start, end } = getMonthToDateRange(dateStr);

  const rawReadings = await prisma.reading.findMany({
    where: {
      userId,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    orderBy: [{ date: 'asc' }, { slot: 'asc' }],
  });

  const stats = calculateStats(rawReadings);
  const dailySeries = buildDailySeries(rawReadings);

  const report = {
    type: 'month-to-date',
    selectedDate: dateStr,
    range: {
      start,
      end,
    },
    ...stats,
    dailySeries,
  };

  await setCachedReport(userId, 'month-to-date', dateStr, report);
  return report;
}

async function getMonthlyReport(userId, dateStr) {
  const cached = await getCachedReport(userId, 'monthly', dateStr);
  if (cached) return cached;

  const { startDate, endDate, start, end } = getPreviousMonthRange(dateStr);

  const rawReadings = await prisma.reading.findMany({
    where: {
      userId,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    orderBy: [{ date: 'asc' }, { slot: 'asc' }],
  });

  const stats = calculateStats(rawReadings);
  const dailySeries = buildDailySeries(rawReadings);

  const report = {
    type: 'monthly',
    selectedDate: dateStr,
    range: {
      start,
      end,
    },
    ...stats,
    dailySeries,
  };

  await setCachedReport(userId, 'monthly', dateStr, report);
  return report;
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
  calculateStats,
};
