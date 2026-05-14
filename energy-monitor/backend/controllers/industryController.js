// controllers/industryController.js
const IndustryMachine = require('../models/IndustryMachine');
const User = require('../models/User');

// Carbon emission factor: 0.82 kg CO2 per kWh (India grid average)
const CARBON_FACTOR = 0.82;

// @desc   Log machine energy
// @route  POST /api/industry/log
// @access Private (industry)
const logMachine = async (req, res) => {
  try {
    const { machineName, department, shift, energyUsage, powerRating, hoursOperated, status } = req.body;
    const user = await User.findById(req.user.id);

    const cost = energyUsage * (user.electricityRate || 7.0);
    const carbonEmission = parseFloat((energyUsage * CARBON_FACTOR).toFixed(2));
    const efficiencyScore = powerRating && hoursOperated
      ? Math.min(100, Math.round((energyUsage / (powerRating * hoursOperated / 1000)) * 100))
      : Math.round(70 + Math.random() * 20);

    const machine = await IndustryMachine.create({
      userId: req.user.id,
      machineName, department, shift, energyUsage,
      powerRating, hoursOperated, cost,
      carbonEmission, efficiencyScore,
      status: status || 'operational'
    });

    if (req.io) {
      req.io.to(req.user.id.toString()).emit('machine_logged', { machine });
    }

    res.status(201).json({ success: true, machine });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get department breakdown
// @route  GET /api/industry/departments
// @access Private (industry)
const getDepartmentBreakdown = async (req, res) => {
  try {
    const userId = req.user._id;
    const { period = 'month' } = req.query;

    let startDate = new Date();
    if (period === 'week') startDate.setDate(startDate.getDate() - 7);
    else if (period === 'month') startDate.setMonth(startDate.getMonth() - 1);
    else startDate.setFullYear(startDate.getFullYear() - 1);

    const breakdown = await IndustryMachine.aggregate([
      { $match: { userId, timestamp: { $gte: startDate } } },
      {
        $group: {
          _id: '$department',
          totalEnergy: { $sum: '$energyUsage' },
          totalCost: { $sum: '$cost' },
          totalCarbon: { $sum: '$carbonEmission' },
          avgEfficiency: { $avg: '$efficiencyScore' },
          machineCount: { $sum: 1 }
        }
      },
      { $sort: { totalEnergy: -1 } }
    ]);

    res.json({ success: true, breakdown });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get peak load analysis
// @route  GET /api/industry/peak-load
// @access Private (industry)
const getPeakLoad = async (req, res) => {
  try {
    const userId = req.user._id;
    const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const shiftData = await IndustryMachine.aggregate([
      { $match: { userId, timestamp: { $gte: weekStart } } },
      {
        $group: {
          _id: '$shift',
          totalEnergy: { $sum: '$energyUsage' },
          avgEnergy: { $avg: '$energyUsage' },
          count: { $sum: 1 }
        }
      }
    ]);

    const dailyPeak = await IndustryMachine.aggregate([
      { $match: { userId, timestamp: { $gte: weekStart } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          totalEnergy: { $sum: '$energyUsage' },
          totalCost: { $sum: '$cost' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Sustainability score
    const totalCarbon = await IndustryMachine.aggregate([
      { $match: { userId, timestamp: { $gte: weekStart } } },
      { $group: { _id: null, total: { $sum: '$carbonEmission' }, avgEff: { $avg: '$efficiencyScore' } } }
    ]);

    const sustainabilityScore = Math.max(0, 100 - (totalCarbon[0]?.total || 0) / 10);

    res.json({
      success: true,
      shiftData,
      dailyPeak,
      sustainabilityScore: parseFloat(sustainabilityScore.toFixed(1)),
      totalCarbon: parseFloat((totalCarbon[0]?.total || 0).toFixed(2)),
      avgEfficiency: parseFloat((totalCarbon[0]?.avgEff || 75).toFixed(1))
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get machines list
// @route  GET /api/industry/machines
// @access Private (industry)
const getMachines = async (req, res) => {
  try {
    const { limit = 20, department } = req.query;
    const query = { userId: req.user._id };
    if (department) query.department = department;

    const machines = await IndustryMachine.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));

    res.json({ success: true, machines });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { logMachine, getDepartmentBreakdown, getPeakLoad, getMachines };
