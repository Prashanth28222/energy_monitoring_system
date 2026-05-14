// routes/energy.js
const express = require('express');
const router = express.Router();
const { logEnergy, getLogs, getAnalysis, getRecommendations } = require('../controllers/energyController');
const { protect } = require('../middleware/auth');

router.post('/log', protect, logEnergy);
router.get('/logs', protect, getLogs);
router.get('/analysis', protect, getAnalysis);
router.get('/recommendations', protect, getRecommendations);

module.exports = router;
