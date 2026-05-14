// routes/industry.js
const express = require('express');
const router = express.Router();
const { logMachine, getDepartmentBreakdown, getPeakLoad, getMachines } = require('../controllers/industryController');
const { protect, authorize } = require('../middleware/auth');

router.post('/log', protect, authorize('industry', 'admin'), logMachine);
router.get('/departments', protect, authorize('industry', 'admin'), getDepartmentBreakdown);
router.get('/peak-load', protect, authorize('industry', 'admin'), getPeakLoad);
router.get('/machines', protect, authorize('industry', 'admin'), getMachines);

module.exports = router;
