// controllers/energyController.js
const EnergyLog = require('../models/EnergyLog');
const User = require('../models/User');
const Notification = require('../models/Notification');

// @desc   Log energy usage
// @route  POST /api/energy/log
// @access Private
const logEnergy = async (req, res) => {
  try {
    const { energyUsage, notes, source } = req.body;
    const user = await User.findById(req.user.id);

    const cost = energyUsage * (user.electricityRate || 7.0);

    const log = await EnergyLog.create({
      userId: req.user.id,
      username: user.username,
      energyUsage,
      cost,
      notes,
      source: source || 'manual',
      userType: user.role
    });

    // Check budget alert
    const currentMonth = new Date();
    const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const monthLogs = await EnergyLog.aggregate([
      { $match: { userId: req.user._id, timestamp: { $gte: monthStart } } },
      { $group: { _id: null, totalCost: { $sum: '$cost' } } }
    ]);

    const totalCost = monthLogs[0]?.totalCost || 0;
    const budget = user.monthlyBudget || 2000;

    if (totalCost >= budget * 0.9 && totalCost < budget) {
      await Notification.create({
        userId: req.user.id,
        type: 'budget_alert',
        title: '⚠️ Budget Alert',
        message: `You've used ₹${totalCost.toFixed(0)} of your ₹${budget} budget (${((totalCost/budget)*100).toFixed(0)}%)`,
        priority: 'high'
      });
    } else if (totalCost >= budget) {
      await Notification.create({
        userId: req.user.id,
        type: 'budget_alert',
        title: '🚨 Budget Exceeded!',
        message: `Monthly budget of ₹${budget} exceeded! Current spend: ₹${totalCost.toFixed(0)}`,
        priority: 'high'
      });
    }

    // Emit real-time update
    if (req.io) {
      req.io.to(req.user.id.toString()).emit('energy_logged', {
        log,
        totalCost,
        budgetPercentage: Math.min((totalCost / budget) * 100, 100)
      });
    }

    res.status(201).json({ success: true, log, totalCost });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get energy logs
// @route  GET /api/energy/logs
// @access Private
const getLogs = async (req, res) => {
  try {
    const { limit = 50, page = 1, startDate, endDate } = req.query;
    const query = { userId: req.user.id };

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const logs = await EnergyLog.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await EnergyLog.countDocuments(query);

    res.json({ success: true, logs, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get energy analysis
// @route  GET /api/energy/analysis
// @access Private
const getAnalysis = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const user = await User.findById(userId);

    // Total usage this month
    const monthlyData = await EnergyLog.aggregate([
      { $match: { userId, timestamp: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: '$energyUsage' }, totalCost: { $sum: '$cost' }, count: { $sum: 1 } } }
    ]);

    // Daily average
    const allTime = await EnergyLog.aggregate([
      { $match: { userId } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }, daily: { $sum: '$energyUsage' } } },
      { $group: { _id: null, avgDaily: { $avg: '$daily' }, totalDays: { $sum: 1 } } }
    ]);

    // Weekly summary (last 7 days)
    const weeklySummary = await EnergyLog.aggregate([
      { $match: { userId, timestamp: { $gte: weekStart } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          usage: { $sum: '$energyUsage' },
          cost: { $sum: '$cost' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Monthly summary (current month by day)
    const monthlySummary = await EnergyLog.aggregate([
      { $match: { userId, timestamp: { $gte: monthStart } } },
      {
        $group: {
          _id: { $dayOfMonth: '$timestamp' },
          usage: { $sum: '$energyUsage' },
          cost: { $sum: '$cost' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Simple linear forecast (next 7 days)
    const avgDaily = allTime[0]?.avgDaily || 5;
    const forecast = Array.from({ length: 7 }, (_, i) => ({
      day: i + 1,
      predicted: parseFloat((avgDaily * (0.9 + Math.random() * 0.2)).toFixed(2))
    }));

    const monthlyUsage = monthlyData[0]?.total || 0;
    const monthlyCost = monthlyData[0]?.totalCost || 0;
    const budget = user.monthlyBudget || 2000;

    res.json({
      success: true,
      analysis: {
        monthlyUsage: parseFloat(monthlyUsage.toFixed(2)),
        monthlyCost: parseFloat(monthlyCost.toFixed(2)),
        dailyAverage: parseFloat((allTime[0]?.avgDaily || 0).toFixed(2)),
        budget,
        budgetUsed: parseFloat(((monthlyCost / budget) * 100).toFixed(1)),
        budgetRemaining: parseFloat((budget - monthlyCost).toFixed(2)),
        weeklySummary,
        monthlySummary,
        forecast
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get recommendations
// @route  GET /api/energy/recommendations
// @access Private
const getRecommendations = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const weeklyData = await EnergyLog.aggregate([
      { $match: { userId, timestamp: { $gte: weekStart } } },
      { $group: { _id: null, total: { $sum: '$energyUsage' }, avg: { $avg: '$energyUsage' } } }
    ]);

    const avgUsage = weeklyData[0]?.avg || 5;

    const recommendations = [];

    if (avgUsage > 10) {
      recommendations.push({
        icon: '❄️', title: 'AC Optimization',
        tip: 'Set AC temperature to 24°C instead of 18°C to save up to 30% energy',
        saving: '~₹200/month', priority: 'high'
      });
    }
    recommendations.push(
      { icon: '💡', title: 'LED Lighting', tip: 'Replace all incandescent bulbs with LED bulbs to reduce lighting costs by 75%', saving: '~₹150/month', priority: 'medium' },
      { icon: '🌅', title: 'Off-Peak Usage', tip: 'Run heavy appliances (washer, dishwasher) during off-peak hours (10 PM - 6 AM)', saving: '~₹100/month', priority: 'medium' },
      { icon: '🔌', title: 'Standby Power', tip: 'Unplug electronics when not in use. Standby power can account for 10% of your bill', saving: '~₹80/month', priority: 'low' },
      { icon: '🌡️', title: 'Water Heater', tip: 'Set water heater to 50°C and use insulation blankets to reduce heating energy', saving: '~₹120/month', priority: 'medium' },
      { icon: '🪟', title: 'Natural Ventilation', tip: 'Use ceiling fans instead of AC during mild weather to save significantly', saving: '~₹250/month', priority: 'high' }
    );

    res.json({ success: true, recommendations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { logEnergy, getLogs, getAnalysis, getRecommendations };
