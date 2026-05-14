const mongoose = require('mongoose');

const EnergyReadingSchema = new mongoose.Schema({
  deviceId: { type: String, required: true },
  deviceName: { type: String, required: true },
  location: { type: String, required: true },
  voltage: { type: Number, required: true },
  current: { type: Number, required: true },
  power: { type: Number, required: true },
  energyConsumed: { type: Number, required: true },
  powerFactor: { type: Number, default: 0.95 },
  frequency: { type: Number, default: 50 },
  timestamp: { type: Date, default: Date.now }
});

const DeviceSchema = new mongoose.Schema({
  deviceId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  location: { type: String, required: true },
  type: { type: String, enum: ['HVAC', 'Lighting', 'Industrial', 'Office', 'Residential', 'Appliance'], default: 'Appliance' },
  status: { type: String, enum: ['active', 'inactive', 'maintenance'], default: 'active' },
  ratedPower: { type: Number, required: true },
  hoursPerDay: { type: Number, default: 8 },
  installDate: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

const AlertSchema = new mongoose.Schema({
  deviceId: { type: String, required: true },
  deviceName: { type: String, required: true },
  type: { type: String, enum: ['high_consumption', 'voltage_spike', 'overload', 'low_power_factor', 'budget_exceeded'], required: true },
  message: { type: String, required: true },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  resolved: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now }
});

const BudgetSchema = new mongoose.Schema({
  month: { type: String, required: true, unique: true }, // "YYYY-MM"
  budgetAmount: { type: Number, required: true },
  ratePerKwh: { type: Number, default: 0.12 },
  updatedAt: { type: Date, default: Date.now }
});

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'user'], default: 'user' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = {
  EnergyReading: mongoose.model('EnergyReading', EnergyReadingSchema),
  Device: mongoose.model('Device', DeviceSchema),
  Alert: mongoose.model('Alert', AlertSchema),
  Budget: mongoose.model('Budget', BudgetSchema),
  User: mongoose.model('User', UserSchema)
};
