const prisma = require('../../src/config/prisma');

async function resetTestDb() {
  const parsed = new URL(process.env.DATABASE_URL);
  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) {
    throw new Error(`Unsafe reset blocked for database "${dbName}".`);
  }
  await prisma.doctorPatient.deleteMany({});
  await prisma.reading.deleteMany({});
  await prisma.user.deleteMany({});
}

async function disconnectTestDb() {
  await prisma.$disconnect();
}

module.exports = {
  prisma,
  resetTestDb,
  disconnectTestDb,
};
