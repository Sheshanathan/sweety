const prisma = require('../config/prisma');
const { logDailyReminders } = require('./reminderService');

async function run() {
  const dateArg = process.argv[2];
  const results = await logDailyReminders(dateArg);
  console.log(`Reminder check complete: ${results.length} patient(s) need reminders.`);
}

run()
  .catch((err) => {
    console.error('Reminder script failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
