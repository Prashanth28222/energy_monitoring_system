// utils/seed.js - Sample data seeder
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: '../.env' });

const User = require('../models/User');
const EnergyLog = require('../models/EnergyLog');
const ApplianceLog = require('../models/Appliance');
const IndustryMachine = require('../models/IndustryMachine');
const Notification = require('../models/Notification');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/energy-monitor';

const appliances = ['Air Conditioner','Refrigerator','Washing Machine','Television','Computer/Laptop','Lighting','Fan','Water Heater'];
const departments = ['Production','Assembly','Packaging','HVAC','Lighting','IT/Servers','Compressors'];
const machines = ['CNC Machine A','Conveyor Belt 1','Hydraulic Press','Air Compressor','HVAC Unit','Welding Robot','Injection Molder'];
const shifts = ['Morning','Afternoon','Night'];

const randomBetween = (min, max) => Math.random() * (max - min) + min;
const randomInt = (min, max) => Math.floor(randomBetween(min, max));

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB Connected for seeding');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      EnergyLog.deleteMany({}),
      ApplianceLog.deleteMany({}),
      IndustryMachine.deleteMany({}),
      Notification.deleteMany({})
    ]);
    console.log('🗑️  Cleared existing data');

    // Create users
    const users = await User.create([
      {
        username: 'admin',
        email: 'admin@energymonitor.com',
        password: 'Admin@123',
        role: 'admin',
        electricityRate: 7.5,
        monthlyBudget: 5000
      },
      {
        username: 'rahul_sharma',
        email: 'rahul@example.com',
        password: 'Test@123',
        role: 'household',
        electricityRate: 6.5,
        monthlyBudget: 1500
      },
      {
        username: 'priya_patel',
        email: 'priya@example.com',
        password: 'Test@123',
        role: 'household',
        electricityRate: 7.0,
        monthlyBudget: 2000
      },
      {
        username: 'acme_factory',
        email: 'manager@acmefactory.com',
        password: 'Industry@123',
        role: 'industry',
        companyName: 'ACME Manufacturing Ltd.',
        industry: 'Automotive',
        electricityRate: 8.5,
        monthlyBudget: 150000
      },
      {
        username: 'tech_solutions',
        email: 'ops@techsolutions.com',
        password: 'Industry@123',
        role: 'industry',
        companyName: 'Tech Solutions Pvt. Ltd.',
        industry: 'IT/Software',
        electricityRate: 9.0,
        monthlyBudget: 80000
      }
    ]);
    console.log(`👥 Created ${users.length} users`);

    // Generate 60 days of energy logs for household users
    const householdUsers = users.filter(u => u.role === 'household');
    const energyLogs = [];

    for (const user of householdUsers) {
      for (let day = 59; day >= 0; day--) {
        const date = new Date();
        date.setDate(date.getDate() - day);
        const logsPerDay = randomInt(2, 5);

        for (let i = 0; i < logsPerDay; i++) {
          const energyUsage = parseFloat(randomBetween(0.5, 8).toFixed(2));
          energyLogs.push({
            userId: user._id,
            username: user.username,
            energyUsage,
            cost: parseFloat((energyUsage * user.electricityRate).toFixed(2)),
            source: Math.random() > 0.7 ? 'simulated' : 'manual',
            userType: 'household',
            timestamp: date
          });
        }
      }
    }

    await EnergyLog.insertMany(energyLogs);
    console.log(`⚡ Created ${energyLogs.length} energy logs`);

    // Generate appliance logs
    const applianceLogs = [];
    for (const user of householdUsers) {
      for (let day = 29; day >= 0; day--) {
        const date = new Date();
        date.setDate(date.getDate() - day);
        const count = randomInt(2, 4);

        for (let i = 0; i < count; i++) {
          const appliance = appliances[randomInt(0, appliances.length)];
          const hoursUsed = parseFloat(randomBetween(0.5, 8).toFixed(1));
          const wattage = randomInt(100, 2000);
          const energyUsage = parseFloat((wattage * hoursUsed / 1000).toFixed(2));

          applianceLogs.push({
            userId: user._id,
            applianceName: appliance,
            energyUsage,
            hoursUsed,
            wattage,
            cost: parseFloat((energyUsage * user.electricityRate).toFixed(2)),
            timestamp: date
          });
        }
      }
    }

    await ApplianceLog.insertMany(applianceLogs);
    console.log(`🔌 Created ${applianceLogs.length} appliance logs`);

    // Generate industry machine logs
    const industryUsers = users.filter(u => u.role === 'industry');
    const machineLogs = [];

    for (const user of industryUsers) {
      for (let day = 29; day >= 0; day--) {
        const date = new Date();
        date.setDate(date.getDate() - day);

        for (let m = 0; m < machines.length; m++) {
          const shift = shifts[randomInt(0, shifts.length)];
          const energyUsage = parseFloat(randomBetween(50, 500).toFixed(2));
          const carbonEmission = parseFloat((energyUsage * 0.82).toFixed(2));

          machineLogs.push({
            userId: user._id,
            machineName: machines[m],
            department: departments[m % departments.length],
            shift,
            energyUsage,
            powerRating: randomInt(10, 100),
            hoursOperated: randomInt(4, 16),
            cost: parseFloat((energyUsage * user.electricityRate).toFixed(2)),
            carbonEmission,
            efficiencyScore: randomInt(60, 98),
            status: Math.random() > 0.1 ? 'operational' : 'maintenance',
            timestamp: date
          });
        }
      }
    }

    await IndustryMachine.insertMany(machineLogs);
    console.log(`🏭 Created ${machineLogs.length} industry machine logs`);

    // Create notifications for household users
    for (const user of householdUsers) {
      await Notification.create([
        { userId: user._id, type: 'budget_alert', title: '⚠️ Budget Alert', message: `You've used 85% of your monthly budget of ₹${user.monthlyBudget}`, priority: 'high' },
        { userId: user._id, type: 'tip', title: '💡 Energy Saving Tip', message: 'Switch to LED bulbs and save up to 75% on lighting costs', priority: 'low' },
        { userId: user._id, type: 'peak_usage', title: '📈 Peak Usage Detected', message: 'High energy consumption detected between 6-9 PM. Consider shifting loads.', priority: 'medium' },
        { userId: user._id, type: 'report', title: '📊 Monthly Report Ready', message: 'Your monthly energy report is now available for download', priority: 'low' }
      ]);
    }
    console.log('🔔 Created notifications');

    console.log('\n✅ Seeding Complete!\n');
    console.log('📋 Test Credentials:');
    console.log('  Admin:    admin@energymonitor.com / Admin@123');
    console.log('  Household: rahul@example.com / Test@123');
    console.log('  Industry:  manager@acmefactory.com / Industry@123');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err);
    process.exit(1);
  }
}

seed();
