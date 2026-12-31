require('dotenv').config({ quiet: true });
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toUTCDate(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day));
}

function getPreviousMonthInfo(now) {
  const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  const month = now.getMonth() === 0 ? 12 : now.getMonth();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { year, month, days };
}

function buildSampleReadings(userId) {
  const now = new Date();
  const currYear = now.getFullYear();
  const currMonth = now.getMonth() + 1;
  const currDay = now.getDate();

  const readings = [];

  // Realistic glucose pattern for current month (up to today)
  const currPatterns = [
    { MORNING: 94, AFTER_BREAKFAST: 132, AFTER_LUNCH: 124, AFTER_DINNER: 118 },
    { MORNING: 98, AFTER_BREAKFAST: 141, AFTER_LUNCH: 136, AFTER_DINNER: 122 },
    { MORNING: 91, AFTER_BREAKFAST: 126, AFTER_LUNCH: 119, AFTER_DINNER: 114 },
    { MORNING: 105, AFTER_BREAKFAST: 152, AFTER_LUNCH: 144, AFTER_DINNER: 131 },
    { MORNING: 96, AFTER_BREAKFAST: 134, AFTER_LUNCH: 128, AFTER_DINNER: 120 },
  ];

  // Add readings across recent days in the current month (including today with 3 slots so user can test adding a 4th)
  for (let d = Math.max(1, currDay - 14); d <= currDay; d += 1) {
    const pattern = currPatterns[d % currPatterns.length];
    const date = toUTCDate(currYear, currMonth, d);

    if (d === currDay) {
      readings.push({ userId, date, slot: 'MORNING', value: pattern.MORNING });
      readings.push({ userId, date, slot: 'AFTER_BREAKFAST', value: pattern.AFTER_BREAKFAST });
      readings.push({ userId, date, slot: 'AFTER_LUNCH', value: pattern.AFTER_LUNCH });
    } else if (d % 3 === 0) {
      readings.push({ userId, date, slot: 'MORNING', value: pattern.MORNING });
      readings.push({ userId, date, slot: 'AFTER_LUNCH', value: pattern.AFTER_LUNCH });
      readings.push({ userId, date, slot: 'AFTER_DINNER', value: pattern.AFTER_DINNER });
    } else {
      readings.push({ userId, date, slot: 'MORNING', value: pattern.MORNING });
      readings.push({ userId, date, slot: 'AFTER_BREAKFAST', value: pattern.AFTER_BREAKFAST });
      readings.push({ userId, date, slot: 'AFTER_LUNCH', value: pattern.AFTER_LUNCH });
      readings.push({ userId, date, slot: 'AFTER_DINNER', value: pattern.AFTER_DINNER });
    }
  }

  // Also add readings across the previous calendar month so the Monthly Report is populated
  const prev = getPreviousMonthInfo(now);
  const prevDays = [2, 5, 8, 11, 14, 17, 20, 23, 26, Math.min(28, prev.days)];
  const prevPatterns = [
    { MORNING: 102, AFTER_BREAKFAST: 148, AFTER_LUNCH: 139, AFTER_DINNER: 127 },
    { MORNING: 95, AFTER_BREAKFAST: 138, AFTER_LUNCH: 130, AFTER_DINNER: 119 },
    { MORNING: 108, AFTER_BREAKFAST: 162, AFTER_LUNCH: 149, AFTER_DINNER: 135 },
    { MORNING: 92, AFTER_BREAKFAST: 129, AFTER_LUNCH: 121, AFTER_DINNER: 116 },
  ];

  prevDays.forEach((day, idx) => {
    const pattern = prevPatterns[idx % prevPatterns.length];
    const date = toUTCDate(prev.year, prev.month, day);
    readings.push({ userId, date, slot: 'MORNING', value: pattern.MORNING });
    readings.push({ userId, date, slot: 'AFTER_BREAKFAST', value: pattern.AFTER_BREAKFAST });
    readings.push({ userId, date, slot: 'AFTER_LUNCH', value: pattern.AFTER_LUNCH });
    if (idx % 2 === 0) {
      readings.push({ userId, date, slot: 'AFTER_DINNER', value: pattern.AFTER_DINNER });
    }
  });

  return readings;
}

async function seed() {
  const demoPassword = process.env.DEMO_USER_PASSWORD;
  if (!demoPassword || demoPassword.length < 8) {
    throw new Error('DEMO_USER_PASSWORD must be set in server/.env (minimum 8 characters) before running db:seed.');
  }

  const email = 'demo@sweety.com';
  const hashedPassword = await bcrypt.hash(demoPassword, 10);

  const demoUser = await prisma.user.upsert({
    where: { email },
    update: {
      name: 'Sweety Demo',
      role: 'PATIENT',
    },
    create: {
      name: 'Sweety Demo',
      email,
      password: hashedPassword,
      role: 'PATIENT',
    },
  });

  const doctorEmail = 'doctor@sweety.com';
  const doctorUser = await prisma.user.upsert({
    where: { email: doctorEmail },
    update: {
      name: 'Dr. Sweety Care',
      role: 'DOCTOR',
    },
    create: {
      name: 'Dr. Sweety Care',
      email: doctorEmail,
      password: hashedPassword,
      role: 'DOCTOR',
    },
  });

  await prisma.doctorPatient.upsert({
    where: {
      unique_doctor_patient: {
        doctorId: doctorUser.id,
        patientId: demoUser.id,
      },
    },
    update: {},
    create: {
      doctorId: doctorUser.id,
      patientId: demoUser.id,
    },
  });

  const sampleReadings = buildSampleReadings(demoUser.id);
  let seededCount = 0;

  for (const reading of sampleReadings) {
    await prisma.reading.upsert({
      where: {
        unique_user_date_slot: {
          userId: reading.userId,
          date: reading.date,
          slot: reading.slot,
        },
      },
      update: {},
      create: reading,
    });
    seededCount += 1;
  }

  console.log(`Seed complete: patient (${email}), doctor (${doctorEmail}) assigned, ${seededCount} sample readings processed.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
