const { sendSuccess } = require('../utils/response');
const { validateUuid, validateReportDateQuery, parsePositiveIntParam } = require('../validators/readingValidator');
const {
  listAssignedPatients,
  assignPatientByEmail,
  unassignPatient,
  getPatientDailyReport,
  getPatientMtdReport,
  getPatientMonthlyReport,
  getPatientReadings,
} = require('../services/doctorService');

async function listPatients(req, res) {
  const patients = await listAssignedPatients(req.user.id);
  return sendSuccess(res, 200, 'Assigned patients retrieved successfully.', patients);
}

async function assignPatient(req, res) {
  const assigned = await assignPatientByEmail(req.user.id, req.body?.email);
  return sendSuccess(res, 201, 'Patient assigned successfully.', assigned);
}

async function removePatient(req, res) {
  const patientId = validateUuid(req.params.patientId, 'patient ID');
  const result = await unassignPatient(req.user.id, patientId);
  return sendSuccess(res, 200, 'Patient removed from your list.', result);
}

async function dailyReport(req, res) {
  const patientId = validateUuid(req.params.patientId, 'patient ID');
  const dateStr = validateReportDateQuery(req.query.date);
  const data = await getPatientDailyReport(req.user.id, patientId, dateStr);
  return sendSuccess(res, 200, 'Patient daily report retrieved successfully.', data);
}

async function mtdReport(req, res) {
  const patientId = validateUuid(req.params.patientId, 'patient ID');
  const dateStr = validateReportDateQuery(req.query.date);
  const data = await getPatientMtdReport(req.user.id, patientId, dateStr);
  return sendSuccess(res, 200, 'Patient month-to-date report retrieved successfully.', data);
}

async function monthlyReport(req, res) {
  const patientId = validateUuid(req.params.patientId, 'patient ID');
  const dateStr = validateReportDateQuery(req.query.date);
  const data = await getPatientMonthlyReport(req.user.id, patientId, dateStr);
  return sendSuccess(res, 200, 'Patient monthly report retrieved successfully.', data);
}

async function patientReadings(req, res) {
  const patientId = validateUuid(req.params.patientId, 'patient ID');
  const page = parsePositiveIntParam(req.query.page, 'page') || 1;
  const limit = parsePositiveIntParam(req.query.limit, 'limit') || 12;
  const data = await getPatientReadings(req.user.id, patientId, { page, limit });
  return sendSuccess(res, 200, 'Patient readings retrieved successfully.', data);
}

module.exports = {
  listPatients,
  assignPatient,
  removePatient,
  dailyReport,
  mtdReport,
  monthlyReport,
  patientReadings,
};
