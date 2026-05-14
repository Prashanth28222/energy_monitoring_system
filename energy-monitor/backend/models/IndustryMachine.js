// models/IndustryMachine.js
const mongoose = require('mongoose');

const industryMachineSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  machineName: { type: String, required: true },
  department: {
    type: String,
    required: true,
    enum: [
      'Production', 'Assembly', 'Packaging', 'HVAC', 'Lighting',
      'IT/Servers', 'Compressors', 'Pumps', 'Conveyors', 'Welding',
      'Quality Control', 'Warehouse', 'Administration', 'Other'
    ]
  },
  shift: {
    type: String,
    enum: ['Morning', 'Afternoon', 'Night', 'Full Day'],
    default: 'Full Day'
  },
  energyUsage: { type: Number, required: true }, // kWh
  powerRating: { type: Number },                  // kW
  hoursOperated: { type: Number, default: 8 },
  efficiencyScore: { type: Number, min: 0, max: 100 },
  carbonEmission: { type: Number },               // kg CO2
  cost: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['operational', 'maintenance', 'idle', 'offline'],
    default: 'operational'
  },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

industryMachineSchema.index({ userId: 1, timestamp: -1 });
industryMachineSchema.index({ department: 1 });

module.exports = mongoose.model('IndustryMachine', industryMachineSchema);
