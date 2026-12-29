const express = require('express');
const { authenticate } = require('../middleware/auth');
const { daily, monthToDate, monthly } = require('../controllers/reportController');

const router = express.Router();

router.use(authenticate);

router.get('/daily', daily);
router.get('/month-to-date', monthToDate);
router.get('/monthly', monthly);

module.exports = router;
