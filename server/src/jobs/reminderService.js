const prisma = require('../config/prisma');
const { getTodayDateString, parseDateToUTC } = require('../utils/date');
const { MAX_READINGS_PER_DAY } = require('../services/readingService');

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
    console.log(
      `[Reminder] ${item.date} | ${item.name} <${item.email}> has ${item.loggedCount}/${MAX_READINGS_PER_DAY} readings (${item.remaining} remaining).`
    );
  }
  return pending;
}

module.exports = {
  findUsersNeedingReminders,
  logDailyReminders,
};
