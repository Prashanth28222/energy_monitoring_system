// controllers/adminController.js
const User = require('../models/User');
const EnergyLog = require('../models/EnergyLog');
const IndustryMachine = require('../models/IndustryMachine');

// @desc   Get all users
// @route  GET /api/admin/users
// @access Private (admin)
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users, count: users.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get global statistics
// @route  GET /api/admin/stats
// @access Private (admin)
const getGlobalStats = async (req, res) => {
  try {
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const [totalUsers, householdUsers, industryUsers, totalEnergy, industryEnergy] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'household' }),
      User.countDocuments({ role: 'industry' }),
      EnergyLog.aggregate([
        { $match: { timestamp: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$energyUsage' }, cost: { $sum: '$cost' } } }
      ]),
      IndustryMachine.aggregate([
        { $match: { timestamp: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$energyUsage' }, carbon: { $sum: '$carbonEmission' } } }
      ])
    ]);

    // Daily trend (last 30 days)
    const days30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const dailyTrend = await EnergyLog.aggregate([
      { $match: { timestamp: { $gte: days30 } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          household: {
            $sum: { $cond: [{ $eq: ['$userType', 'household'] }, '$energyUsage', 0] }
          },
          industry: {
            $sum: { $cond: [{ $eq: ['$userType', 'industry'] }, '$energyUsage', 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        householdUsers,
        industryUsers,
        totalEnergyMonth: totalEnergy[0]?.total?.toFixed(2) || 0,
        totalCostMonth: totalEnergy[0]?.cost?.toFixed(2) || 0,
        industryEnergyMonth: industryEnergy[0]?.total?.toFixed(2) || 0,
        totalCarbonMonth: industryEnergy[0]?.carbon?.toFixed(2) || 0,
        dailyTrend
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Delete user
// @route  DELETE /api/admin/users/:id
// @access Private (admin)
const deleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await EnergyLog.deleteMany({ userId: req.params.id });
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllUsers, getGlobalStats, deleteUser };
