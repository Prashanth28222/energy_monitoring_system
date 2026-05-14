// routes/appliance.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const ApplianceLog = require('../models/Appliance');
const User = require('../models/User');

// Log appliance usage
router.post('/log', protect, async (req, res) => {
  try {
    const { applianceName, energyUsage, hoursUsed, wattage } = req.body;
    const user = await User.findById(req.user.id);
    const cost = energyUsage * (user.electricityRate || 7.0);

    const log = await ApplianceLog.create({
      userId: req.user.id,
      applianceName, energyUsage, hoursUsed, wattage, cost
    });

    if (req.io) {
      req.io.to(req.user.id.toString()).emit('appliance_logged', { log });
    }

    res.status(201).json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get appliance breakdown
router.get('/breakdown', protect, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    let startDate = new Date();
    if (period === 'week') startDate.setDate(startDate.getDate() - 7);
    else startDate.setMonth(startDate.getMonth() - 1);

    const breakdown = await ApplianceLog.aggregate([
      { $match: { userId: req.user._id, timestamp: { $gte: startDate } } },
      {
        $group: {
          _id: '$applianceName',
          totalEnergy: { $sum: '$energyUsage' },
          totalCost: { $sum: '$cost' },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalEnergy: -1 } }
    ]);

    res.json({ success: true, breakdown });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get recent logs
router.get('/logs', protect, async (req, res) => {
  try {
    const logs = await ApplianceLog.find({ userId: req.user._id })
      .sort({ timestamp: -1 })
      .limit(20);
    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
