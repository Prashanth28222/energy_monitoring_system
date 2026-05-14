const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { EnergyReading, Device, Alert, Budget, User } = require('./models');

const JWT_SECRET = process.env.JWT_SECRET || 'energywatch_secret_2024';

// ── AUTH MIDDLEWARE ───────────────────────────────────────
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

// ── AUTH ROUTES ───────────────────────────────────────────
router.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'All fields required' });
    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ success: false, message: 'Email already registered' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed });
    const token = jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    const token = jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/auth/me', auth, (req, res) => {
  res.json({ success: true, user: req.user });
});

// ── DEVICES ──────────────────────────────────────────────
router.get('/devices', async (req, res) => {
  try {
    const devices = await Device.find().sort({ createdAt: -1 });
    res.json({ success: true, data: devices });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/devices', async (req, res) => {
  try {
    const device = new Device(req.body);
    await device.save();
    res.status(201).json({ success: true, data: device });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/devices/:id', async (req, res) => {
  try {
    const device = await Device.findOneAndUpdate({ deviceId: req.params.id }, req.body, { new: true });
    if (!device) return res.status(404).json({ success: false, message: 'Device not found' });
    res.json({ success: true, data: device });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.delete('/devices/:id', async (req, res) => {
  try {
    await Device.findOneAndDelete({ deviceId: req.params.id });
    res.json({ success: true, message: 'Device removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── ENERGY READINGS ──────────────────────────────────────
router.post('/readings', async (req, res) => {
  try {
    const reading = new EnergyReading(req.body);
    await reading.save();

    if (reading.power > 5000) {
      await Alert.create({
        deviceId: reading.deviceId, deviceName: reading.deviceName,
        type: 'high_consumption',
        message: `High power consumption detected: ${reading.power}W`,
        severity: reading.power > 8000 ? 'critical' : 'high'
      });
    }
    if (reading.voltage > 250 || reading.voltage < 210) {
      await Alert.create({
        deviceId: reading.deviceId, deviceName: reading.deviceName,
        type: 'voltage_spike',
        message: `Abnormal voltage detected: ${reading.voltage}V`,
        severity: 'medium'
      });
    }

    // Budget check
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const budget = await Budget.findOne({ month: monthKey });
    if (budget) {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthReadings = await EnergyReading.find({ timestamp: { $gte: monthStart } });
      const totalCost = monthReadings.reduce((s, r) => s + r.energyConsumed, 0) * budget.ratePerKwh;
      if (totalCost > budget.budgetAmount * 0.9) {
        const existing = await Alert.findOne({ type: 'budget_exceeded', resolved: false });
        if (!existing) {
          await Alert.create({
            deviceId: 'SYSTEM', deviceName: 'System',
            type: 'budget_exceeded',
            message: `Monthly cost $${totalCost.toFixed(2)} is approaching budget of $${budget.budgetAmount}`,
            severity: totalCost > budget.budgetAmount ? 'critical' : 'high'
          });
        }
      }
    }

    res.status(201).json({ success: true, data: reading });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/readings', async (req, res) => {
  try {
    const { deviceId, limit = 100, from, to } = req.query;
    const filter = {};
    if (deviceId) filter.deviceId = deviceId;
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to) filter.timestamp.$lte = new Date(to);
    }
    const readings = await EnergyReading.find(filter).sort({ timestamp: -1 }).limit(parseInt(limit));
    res.json({ success: true, data: readings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── CSV EXPORT ────────────────────────────────────────────
router.get('/readings/export', async (req, res) => {
  try {
    const { deviceId, from, to } = req.query;
    const filter = {};
    if (deviceId) filter.deviceId = deviceId;
    if (from || to) {
      filter.timestamp = {};
      if (from) filter.timestamp.$gte = new Date(from);
      if (to) filter.timestamp.$lte = new Date(to);
    }
    const readings = await EnergyReading.find(filter).sort({ timestamp: -1 }).limit(5000);

    const headers = ['Timestamp', 'Device ID', 'Device Name', 'Location', 'Voltage (V)', 'Current (A)', 'Power (W)', 'Energy (kWh)', 'Power Factor', 'Frequency (Hz)'];
    const rows = readings.map(r => [
      new Date(r.timestamp).toISOString(),
      r.deviceId, r.deviceName, r.location,
      r.voltage, r.current, r.power,
      r.energyConsumed, r.powerFactor, r.frequency
    ]);
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=energy-readings-${Date.now()}.csv`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── ANALYTICS (daily / weekly / monthly) ─────────────────
router.get('/analytics', async (req, res) => {
  try {
    const now = new Date();

    // Daily: last 7 days grouped by day
    const sevenDaysAgo = new Date(now - 7 * 86400000);
    const dailyReadings = await EnergyReading.find({ timestamp: { $gte: sevenDaysAgo } });
    const dailyMap = {};
    dailyReadings.forEach(r => {
      const day = new Date(r.timestamp).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      if (!dailyMap[day]) dailyMap[day] = { energy: 0, cost: 0 };
      dailyMap[day].energy += r.energyConsumed;
    });

    // Weekly: last 4 weeks
    const fourWeeksAgo = new Date(now - 28 * 86400000);
    const weeklyReadings = await EnergyReading.find({ timestamp: { $gte: fourWeeksAgo } });
    const weeklyMap = {};
    weeklyReadings.forEach(r => {
      const d = new Date(r.timestamp);
      const weekNum = Math.floor((now - d) / (7 * 86400000));
      const label = weekNum === 0 ? 'This week' : weekNum === 1 ? 'Last week' : `${weekNum + 1} weeks ago`;
      if (!weeklyMap[label]) weeklyMap[label] = { energy: 0 };
      weeklyMap[label].energy += r.energyConsumed;
    });

    // Monthly: last 6 months
    const sixMonthsAgo = new Date(now);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyReadings = await EnergyReading.find({ timestamp: { $gte: sixMonthsAgo } });
    const monthlyMap = {};
    monthlyReadings.forEach(r => {
      const key = new Date(r.timestamp).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      if (!monthlyMap[key]) monthlyMap[key] = { energy: 0 };
      monthlyMap[key].energy += r.energyConsumed;
    });

    // Get rate for cost calc
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const budget = await Budget.findOne({ month: monthKey });
    const rate = budget?.ratePerKwh || 0.12;

    const format = (map) => Object.entries(map).map(([label, d]) => ({
      label,
      energy: parseFloat(d.energy.toFixed(2)),
      cost: parseFloat((d.energy * rate).toFixed(2))
    }));

    // Per-appliance breakdown this month
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthReadings = await EnergyReading.find({ timestamp: { $gte: monthStart } });
    const applianceMap = {};
    thisMonthReadings.forEach(r => {
      if (!applianceMap[r.deviceId]) applianceMap[r.deviceId] = { name: r.deviceName, energy: 0 };
      applianceMap[r.deviceId].energy += r.energyConsumed;
    });
    const applianceBreakdown = Object.values(applianceMap)
      .map(a => ({ name: a.name, energy: parseFloat(a.energy.toFixed(2)), cost: parseFloat((a.energy * rate).toFixed(2)) }))
      .sort((a, b) => b.energy - a.energy);

    res.json({
      success: true,
      data: {
        daily: format(dailyMap).slice(-7),
        weekly: format(weeklyMap),
        monthly: format(monthlyMap),
        applianceBreakdown,
        ratePerKwh: rate
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── DASHBOARD STATS ───────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const now = new Date();
    const dayAgo = new Date(now - 24 * 3600000);
    const weekAgo = new Date(now - 7 * 86400000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalDevices, activeDevices, recentReadings, weekReadings, monthReadings, unresolvedAlerts] =
      await Promise.all([
        Device.countDocuments(),
        Device.countDocuments({ status: 'active' }),
        EnergyReading.find({ timestamp: { $gte: dayAgo } }),
        EnergyReading.find({ timestamp: { $gte: weekAgo } }),
        EnergyReading.find({ timestamp: { $gte: monthStart } }),
        Alert.countDocuments({ resolved: false })
      ]);

    const totalEnergyToday = recentReadings.reduce((s, r) => s + r.energyConsumed, 0);
    const totalEnergyWeek = weekReadings.reduce((s, r) => s + r.energyConsumed, 0);
    const totalEnergyMonth = monthReadings.reduce((s, r) => s + r.energyConsumed, 0);
    const avgPower = recentReadings.length
      ? recentReadings.reduce((s, r) => s + r.power, 0) / recentReadings.length : 0;

    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const budget = await Budget.findOne({ month: monthKey });
    const rate = budget?.ratePerKwh || 0.12;

    const hourlyMap = {};
    recentReadings.forEach(r => {
      const h = new Date(r.timestamp).getHours();
      if (!hourlyMap[h]) hourlyMap[h] = { power: 0, count: 0 };
      hourlyMap[h].power += r.power;
      hourlyMap[h].count++;
    });
    const hourlyData = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      avgPower: hourlyMap[i] ? Math.round(hourlyMap[i].power / hourlyMap[i].count) : 0
    }));

    const deviceStats = {};
    weekReadings.forEach(r => {
      if (!deviceStats[r.deviceId]) deviceStats[r.deviceId] = { name: r.deviceName, energy: 0, location: r.location };
      deviceStats[r.deviceId].energy += r.energyConsumed;
    });
    const topDevices = Object.values(deviceStats).sort((a, b) => b.energy - a.energy).slice(0, 6);

    res.json({
      success: true,
      data: {
        totalDevices, activeDevices,
        totalEnergyToday: parseFloat(totalEnergyToday.toFixed(2)),
        totalEnergyWeek: parseFloat(totalEnergyWeek.toFixed(2)),
        totalEnergyMonth: parseFloat(totalEnergyMonth.toFixed(2)),
        avgPower: parseFloat(avgPower.toFixed(2)),
        unresolvedAlerts,
        estimatedCostToday: parseFloat((totalEnergyToday * rate).toFixed(2)),
        estimatedCostMonth: parseFloat((totalEnergyMonth * rate).toFixed(2)),
        budget: budget ? { amount: budget.budgetAmount, rate: budget.ratePerKwh } : null,
        budgetUsedPct: budget ? Math.min(100, Math.round((totalEnergyMonth * rate / budget.budgetAmount) * 100)) : null,
        hourlyData, topDevices
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── BUDGET ────────────────────────────────────────────────
router.get('/budget', async (req, res) => {
  try {
    const budgets = await Budget.find().sort({ month: -1 }).limit(12);
    res.json({ success: true, data: budgets });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/budget', async (req, res) => {
  try {
    const { month, budgetAmount, ratePerKwh } = req.body;
    const budget = await Budget.findOneAndUpdate(
      { month },
      { budgetAmount, ratePerKwh: ratePerKwh || 0.12, updatedAt: new Date() },
      { upsert: true, new: true }
    );
    res.json({ success: true, data: budget });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ── RECOMMENDATIONS ───────────────────────────────────────
router.get('/recommendations', async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const [thisMonthReadings, prevMonthReadings, devices, budget] = await Promise.all([
      EnergyReading.find({ timestamp: { $gte: monthStart } }),
      EnergyReading.find({ timestamp: { $gte: prevMonthStart, $lte: prevMonthEnd } }),
      Device.find({ status: 'active' }),
      Budget.findOne({ month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}` })
    ]);

    const rate = budget?.ratePerKwh || 0.12;
    const thisEnergy = thisMonthReadings.reduce((s, r) => s + r.energyConsumed, 0);
    const prevEnergy = prevMonthReadings.reduce((s, r) => s + r.energyConsumed, 0);
    const changePct = prevEnergy > 0 ? ((thisEnergy - prevEnergy) / prevEnergy) * 100 : 0;

    // Per-device this month
    const devMap = {};
    thisMonthReadings.forEach(r => {
      if (!devMap[r.deviceId]) devMap[r.deviceId] = { name: r.deviceName, energy: 0 };
      devMap[r.deviceId].energy += r.energyConsumed;
    });
    const sorted = Object.values(devMap).sort((a, b) => b.energy - a.energy);
    const topConsumer = sorted[0];

    // Low power factor devices
    const lowPfDevices = [];
    for (const r of thisMonthReadings) {
      if (r.powerFactor < 0.85 && !lowPfDevices.find(d => d.id === r.deviceId)) {
        lowPfDevices.push({ id: r.deviceId, name: r.deviceName, pf: r.powerFactor });
      }
    }

    const recs = [];

    if (changePct > 10) {
      recs.push({
        id: 'monthly-increase',
        priority: 'high',
        icon: '📈',
        title: 'Consumption increased this month',
        detail: `Usage is up ${changePct.toFixed(1)}% vs last month. Review high-usage appliances.`,
        saving: `~$${((thisEnergy - prevEnergy) * rate).toFixed(2)}/month potential savings`
      });
    }
    if (topConsumer) {
      recs.push({
        id: 'top-consumer',
        priority: 'medium',
        icon: '⚡',
        title: `${topConsumer.name} is your top consumer`,
        detail: `It consumed ${topConsumer.energy.toFixed(1)} kWh this month ($${(topConsumer.energy * rate).toFixed(2)}). Consider scheduling it during off-peak hours.`,
        saving: `~$${(topConsumer.energy * rate * 0.2).toFixed(2)}/month if reduced 20%`
      });
    }
    if (lowPfDevices.length > 0) {
      recs.push({
        id: 'low-pf',
        priority: 'medium',
        icon: '🔧',
        title: 'Low power factor detected',
        detail: `${lowPfDevices.map(d => d.name).join(', ')} have power factors below 0.85. This causes energy waste and may increase utility charges.`,
        saving: 'Install power factor correction capacitors'
      });
    }
    if (budget && (thisEnergy * rate) > budget.budgetAmount * 0.8) {
      recs.push({
        id: 'budget-warning',
        priority: 'high',
        icon: '💰',
        title: 'Approaching monthly budget',
        detail: `You've used $${(thisEnergy * rate).toFixed(2)} of your $${budget.budgetAmount} budget (${Math.round((thisEnergy * rate / budget.budgetAmount) * 100)}%).`,
        saving: 'Reduce usage on non-essential appliances'
      });
    }
    // Generic tips
    recs.push({
      id: 'off-peak',
      priority: 'low',
      icon: '🌙',
      title: 'Use appliances during off-peak hours',
      detail: 'Running heavy appliances (dishwasher, washing machine) between 10 PM and 6 AM can reduce costs by 20-30% with time-of-use tariffs.',
      saving: 'Up to 30% cost reduction'
    });
    recs.push({
      id: 'lighting',
      priority: 'low',
      icon: '💡',
      title: 'Switch to LED lighting',
      detail: 'LED bulbs use 75% less energy than incandescent bulbs and last 25x longer.',
      saving: `~$${(devices.filter(d => d.type === 'Lighting').reduce((s, d) => s + d.ratedPower, 0) * 0.75 * 8 * 30 / 1000 * rate).toFixed(2)}/month`
    });

    res.json({ success: true, data: recs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── ALERTS ────────────────────────────────────────────────
router.get('/alerts', async (req, res) => {
  try {
    const alerts = await Alert.find({ resolved: false }).sort({ timestamp: -1 }).limit(50);
    res.json({ success: true, data: alerts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/alerts/:id/resolve', async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(req.params.id, { resolved: true }, { new: true });
    res.json({ success: true, data: alert });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── SEED DATA ─────────────────────────────────────────────
router.post('/seed', async (req, res) => {
  try {
    await Device.deleteMany({});
    await EnergyReading.deleteMany({});
    await Alert.deleteMany({});
    await Budget.deleteMany({});
    await User.deleteMany({});

    // Default admin user
    const hashed = await bcrypt.hash('admin123', 10);
    await User.create({ name: 'Admin User', email: 'admin@energywatch.com', password: hashed, role: 'admin' });

    // Budget for current month
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    await Budget.create({ month: monthKey, budgetAmount: 500, ratePerKwh: 0.12 });

    const devices = [
      { deviceId: 'D001', name: 'Main HVAC Unit', location: 'Floor 1', type: 'HVAC', ratedPower: 3500, hoursPerDay: 10, status: 'active' },
      { deviceId: 'D002', name: 'Server Room Cooling', location: 'Basement', type: 'HVAC', ratedPower: 4200, hoursPerDay: 24, status: 'active' },
      { deviceId: 'D003', name: 'Office Lighting A', location: 'Floor 2', type: 'Lighting', ratedPower: 800, hoursPerDay: 10, status: 'active' },
      { deviceId: 'D004', name: 'Manufacturing Line 1', location: 'Factory', type: 'Industrial', ratedPower: 12000, hoursPerDay: 8, status: 'active' },
      { deviceId: 'D005', name: 'Cafeteria Equipment', location: 'Ground Floor', type: 'Appliance', ratedPower: 2200, hoursPerDay: 6, status: 'active' },
      { deviceId: 'D006', name: 'Parking Lot Lights', location: 'Exterior', type: 'Lighting', ratedPower: 600, hoursPerDay: 12, status: 'inactive' }
    ];
    await Device.insertMany(devices);

    // 7 days of readings every 30 minutes
    const readings = [];
    for (let d = 6; d >= 0; d--) {
      for (let h = 0; h < 24; h++) {
        for (let m = 0; m < 60; m += 30) {
          const ts = new Date(now - d * 86400000 - (23 - h) * 3600000 - m * 60000);
          const isWorking = h >= 8 && h <= 18;
          for (const dev of devices.slice(0, 5)) {
            const factor = isWorking ? 1 : 0.3;
            const power = Math.round(dev.ratedPower * factor * (0.7 + Math.random() * 0.3));
            const voltage = 220 + (Math.random() * 10 - 5);
            const current = power / voltage;
            readings.push({
              deviceId: dev.deviceId, deviceName: dev.name, location: dev.location,
              voltage: parseFloat(voltage.toFixed(1)),
              current: parseFloat(current.toFixed(2)),
              power,
              energyConsumed: parseFloat((power * 0.5 / 1000).toFixed(3)),
              powerFactor: parseFloat((0.9 + Math.random() * 0.08).toFixed(2)),
              frequency: 50, timestamp: ts
            });
          }
        }
      }
    }
    await EnergyReading.insertMany(readings);

    res.json({ success: true, message: `Seeded 1 admin user, ${devices.length} devices, ${readings.length} readings, 1 budget` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
