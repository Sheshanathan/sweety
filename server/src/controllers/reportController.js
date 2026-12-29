const { sendSuccess } = require('../utils/response');
const { validateReportDateQuery } = require('../validators/readingValidator');
const {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
} = require('../services/reportService');

async function daily(req, res) {
  const dateStr = validateReportDateQuery(req.query.date);
  const report = await getDailyReport(req.user.id, dateStr);
  return sendSuccess(res, 200, 'Daily report retrieved successfully.', report);
}

async function monthToDate(req, res) {
  const dateStr = validateReportDateQuery(req.query.date);
  const report = await getMonthToDateReport(req.user.id, dateStr);
  return sendSuccess(res, 200, 'Month-to-date report retrieved successfully.', report);
}

async function monthly(req, res) {
  const dateStr = validateReportDateQuery(req.query.date);
  const report = await getMonthlyReport(req.user.id, dateStr);
  return sendSuccess(res, 200, 'Monthly report retrieved successfully.', report);
}

module.exports = {
  daily,
  monthToDate,
  monthly,
};
