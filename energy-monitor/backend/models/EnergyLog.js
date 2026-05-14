// models/EnergyLog.js
const mongoose = require('mongoose');

const energyLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  username: { type: String, required: true },
  energyUsage: { type: Number, required: true }, // kWh
  cost: { type: Number, default: 0 },            // ₹
  source: {
    type: String,
    enum: ['manual', 'simulated', 'iot'],
    default: 'manual'
  },
  userType: {
    type: String,
    enum: ['household', 'industry'],
    default: 'household'
  },
  notes: { type: String },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

// Index for efficient queries
energyLogSchema.index({ userId: 1, timestamp: -1 });
energyLogSchema.index({ timestamp: -1 });

module.exports = mongoose.model('EnergyLog', energyLogSchema);
