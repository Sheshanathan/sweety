const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const {
  listPatients,
  assignPatient,
  removePatient,
  dailyReport,
  mtdReport,
  monthlyReport,
  patientReadings,
} = require('../controllers/doctorController');

const router = express.Router();

router.use(authenticate, requireRole('DOCTOR'));

router.get('/patients', listPatients);
router.post('/patients', assignPatient);
router.delete('/patients/:patientId', removePatient);
router.get('/patients/:patientId/readings', patientReadings);
router.get('/patients/:patientId/reports/daily', dailyReport);
router.get('/patients/:patientId/reports/month-to-date', mtdReport);
router.get('/patients/:patientId/reports/monthly', monthlyReport);

module.exports = router;
