// models/Appliance.js
const mongoose = require('mongoose');

const applianceLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  applianceName: {
    type: String,
    required: true,
    enum: [
      'Air Conditioner', 'Refrigerator', 'Washing Machine', 'Dishwasher',
      'Water Heater', 'Microwave', 'Television', 'Computer/Laptop',
      'Lighting', 'Fan', 'Iron', 'Vacuum Cleaner', 'Electric Oven',
      'Water Pump', 'Other'
    ]
  },
  energyUsage: { type: Number, required: true }, // kWh
  hoursUsed: { type: Number, default: 1 },
  wattage: { type: Number },
  cost: { type: Number, default: 0 },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

applianceLogSchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model('ApplianceLog', applianceLogSchema);
