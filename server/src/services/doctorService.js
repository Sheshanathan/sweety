const prisma = require('../config/prisma');
const AppError = require('../utils/errors');
const { getTodayDateString, parseDateToUTC } = require('../utils/date');
const { getDailyReport, getMonthToDateReport, getMonthlyReport } = require('./reportService');
const { listReadings } = require('./readingService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function assertDoctorPatientAccess(doctorId, patientId) {
  const assignment = await prisma.doctorPatient.findUnique({
    where: {
      unique_doctor_patient: {
        doctorId,
        patientId,
      },
    },
    include: {
      patient: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  if (!assignment) {
    throw new AppError('Patient is not assigned to your account.', 404);
  }

  return assignment.patient;
}

async function listAssignedPatients(doctorId) {
  const todayObj = parseDateToUTC(getTodayDateString());

  const assignments = await prisma.doctorPatient.findMany({
    where: { doctorId },
    include: {
      patient: {
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          readings: {
            where: { date: todayObj },
            select: { value: true },
          },
          _count: {
            select: { readings: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return assignments.map(({ patient, createdAt }) => {
    const todayCount = patient.readings.length;
    const todayAvg =
      todayCount > 0
        ? Math.round((patient.readings.reduce((acc, r) => acc + r.value, 0) / todayCount) * 10) / 10
        : null;

    return {
      id: patient.id,
      name: patient.name,
      email: patient.email,
      assignedAt: createdAt,
      totalReadings: patient._count.readings,
      todayCount,
      todayAverage: todayAvg,
    };
  });
}

async function assignPatientByEmail(doctorId, rawEmail) {
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!email) {
    throw new AppError('Please enter the patient email address.', 400);
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError('Please enter a valid email address.', 400);
  }

  const patient = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  if (!patient || patient.role !== 'PATIENT') {
    throw new AppError('No patient account found with this email.', 404);
  }

  if (patient.id === doctorId) {
    throw new AppError('You cannot assign yourself as a patient.', 400);
  }

  const existing = await prisma.doctorPatient.findUnique({
    where: {
      unique_doctor_patient: {
        doctorId,
        patientId: patient.id,
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new AppError('This patient is already assigned to your account.', 409);
  }

  const assignment = await prisma.doctorPatient.create({
    data: {
      doctorId,
      patientId: patient.id,
    },
  });

  return {
    id: patient.id,
    name: patient.name,
    email: patient.email,
    assignedAt: assignment.createdAt,
  };
}

async function unassignPatient(doctorId, patientId) {
  const deleted = await prisma.doctorPatient.deleteMany({
    where: {
      doctorId,
      patientId,
    },
  });

  if (deleted.count === 0) {
    throw new AppError('Patient is not assigned to your account.', 404);
  }

  return { patientId };
}

async function getPatientDailyReport(doctorId, patientId, dateStr) {
  const patient = await assertDoctorPatientAccess(doctorId, patientId);
  const report = await getDailyReport(patientId, dateStr);
  return { patient, report };
}

async function getPatientMtdReport(doctorId, patientId, dateStr) {
  const patient = await assertDoctorPatientAccess(doctorId, patientId);
  const report = await getMonthToDateReport(patientId, dateStr);
  return { patient, report };
}

async function getPatientMonthlyReport(doctorId, patientId, dateStr) {
  const patient = await assertDoctorPatientAccess(doctorId, patientId);
  const report = await getMonthlyReport(patientId, dateStr);
  return { patient, report };
}

async function getPatientReadings(doctorId, patientId, filters = {}) {
  const patient = await assertDoctorPatientAccess(doctorId, patientId);
  const result = await listReadings(patientId, filters);
  return { patient, ...result };
}

module.exports = {
  listAssignedPatients,
  assignPatientByEmail,
  unassignPatient,
  getPatientDailyReport,
  getPatientMtdReport,
  getPatientMonthlyReport,
  getPatientReadings,
};
