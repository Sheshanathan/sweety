const prisma = require('../config/prisma');
const { getTodayDateString, parseDateToUTC } = require('../utils/date');
const { MAX_READINGS_PER_DAY } = require('../services/readingService');
const logger = require('../utils/logger');

async function findUsersNeedingReminders(dateStr = getTodayDateString()) {
  const dateObj = parseDateToUTC(dateStr);

  const patients = await prisma.user.findMany({
    where: { role: 'PATIENT' },
    select: {
      id: true,
      name: true,
      email: true,
      readings: {
        where: { date: dateObj },
        select: { id: true },
      },
    },
    orderBy: { email: 'asc' },
  });

  return patients
    .map((patient) => {
      const loggedCount = patient.readings.length;
      const remaining = MAX_READINGS_PER_DAY - loggedCount;
      return {
        userId: patient.id,
        name: patient.name,
        email: patient.email,
        date: dateStr,
        loggedCount,
        remaining,
      };
    })
    .filter((entry) => entry.remaining > 0);
}

async function logDailyReminders(dateStr = getTodayDateString()) {
  const pending = await findUsersNeedingReminders(dateStr);
  for (const item of pending) {
    logger.info('Daily glucose reminder pending.', {
      date: item.date,
      name: item.name,
      email: item.email,
      loggedCount: item.loggedCount,
      maxPerDay: MAX_READINGS_PER_DAY,
      remaining: item.remaining,
    });
  }
  return pending;
}

module.exports = {
  findUsersNeedingReminders,
  logDailyReminders,
};
