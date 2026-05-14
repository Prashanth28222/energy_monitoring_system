// routes/reports.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const EnergyLog = require('../models/EnergyLog');
const ApplianceLog = require('../models/Appliance');
const IndustryMachine = require('../models/IndustryMachine');
const Notification = require('../models/Notification');

// Get notifications
router.get('/notifications', protect, async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ success: true, notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Mark notification as read
router.put('/notifications/:id/read', protect, async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Mark all notifications as read
router.put('/notifications/read-all', protect, async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Download CSV report
router.get('/download-csv', protect, async (req, res) => {
  try {
    const { type = 'energy', startDate, endDate } = req.query;
    const query = { userId: req.user._id };

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    let data = [];
    let filename = 'energy-report.csv';

    if (type === 'energy') {
      const logs = await EnergyLog.find(query).sort({ timestamp: -1 });
      data = logs.map(l => ({
        Date: new Date(l.timestamp).toLocaleString(),
        'Energy (kWh)': l.energyUsage,
        'Cost (₹)': l.cost?.toFixed(2),
        Source: l.source,
        Notes: l.notes || ''
      }));
    } else if (type === 'appliance') {
      const logs = await ApplianceLog.find(query).sort({ timestamp: -1 });
      data = logs.map(l => ({
        Date: new Date(l.timestamp).toLocaleString(),
        Appliance: l.applianceName,
        'Energy (kWh)': l.energyUsage,
        'Hours Used': l.hoursUsed,
        'Cost (₹)': l.cost?.toFixed(2)
      }));
      filename = 'appliance-report.csv';
    } else if (type === 'industry') {
      const logs = await IndustryMachine.find(query).sort({ timestamp: -1 });
      data = logs.map(l => ({
        Date: new Date(l.timestamp).toLocaleString(),
        Machine: l.machineName,
        Department: l.department,
        Shift: l.shift,
        'Energy (kWh)': l.energyUsage,
        'Cost (₹)': l.cost?.toFixed(2),
        'Carbon (kg)': l.carbonEmission,
        'Efficiency (%)': l.efficiencyScore
      }));
      filename = 'industry-report.csv';
    }

    if (data.length === 0) {
      return res.status(404).json({ success: false, message: 'No data found for the selected period' });
    }

    // Convert to CSV
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map(row => headers.map(h => `"${row[h] ?? ''}"`).join(','))
    ];
    const csvContent = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Bill calculation
router.get('/bill', protect, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user._id);
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const [energyData, applianceData] = await Promise.all([
      EnergyLog.aggregate([
        { $match: { userId: req.user._id, timestamp: { $gte: monthStart } } },
        { $group: { _id: null, totalUsage: { $sum: '$energyUsage' }, totalCost: { $sum: '$cost' } } }
      ]),
      ApplianceLog.aggregate([
        { $match: { userId: req.user._id, timestamp: { $gte: monthStart } } },
        {
          $group: {
            _id: '$applianceName',
            usage: { $sum: '$energyUsage' },
            cost: { $sum: '$cost' }
          }
        },
        { $sort: { cost: -1 } }
      ])
    ]);

    const totalUsage = energyData[0]?.totalUsage || 0;
    const totalCost = energyData[0]?.totalCost || 0;
    const rate = user.electricityRate || 7;
    const budget = user.monthlyBudget || 2000;

    // Simulate utility bill components
    const fixedCharge = 50;
    const energyCharge = totalUsage * rate;
    const taxes = energyCharge * 0.05;
    const subsidyDiscount = totalUsage < 100 ? energyCharge * 0.1 : 0;
    const finalBill = fixedCharge + energyCharge + taxes - subsidyDiscount;

    res.json({
      success: true,
      bill: {
        totalUsage: parseFloat(totalUsage.toFixed(2)),
        rate,
        fixedCharge,
        energyCharge: parseFloat(energyCharge.toFixed(2)),
        taxes: parseFloat(taxes.toFixed(2)),
        subsidyDiscount: parseFloat(subsidyDiscount.toFixed(2)),
        finalBill: parseFloat(finalBill.toFixed(2)),
        budget,
        budgetUsed: parseFloat(((finalBill / budget) * 100).toFixed(1)),
        applianceBreakdown: applianceData
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
