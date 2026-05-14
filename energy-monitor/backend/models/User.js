// models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: 3
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['household', 'industry', 'admin'],
    default: 'household'
  },
  // Household-specific settings
  electricityRate: { type: Number, default: 7.0 }, // ₹ per kWh
  monthlyBudget: { type: Number, default: 2000 },  // ₹
  // Industry-specific settings
  companyName: { type: String },
  industry: { type: String },
  numberOfShifts: { type: Number, default: 3 },
  // Profile
  avatar: { type: String, default: 'default' },
  darkMode: { type: Boolean, default: false },
  notifications: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
