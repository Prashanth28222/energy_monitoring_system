// socket/energySocket.js
const EnergyLog = require('../models/EnergyLog');
const User = require('../models/User');

// Simulate realistic energy readings per appliance type
const applianceWattage = {
  'Air Conditioner': [900, 2500],
  'Refrigerator': [100, 400],
  'Washing Machine': [400, 1300],
  'Water Heater': [1000, 3000],
  'Television': [80, 400],
  'Computer/Laptop': [20, 300],
  'Lighting': [10, 200],
  'Fan': [20, 75],
  'Microwave': [600, 1200],
};

const getRandomInRange = (min, max) => Math.random() * (max - min) + min;

const simulateReading = (role = 'household') => {
  if (role === 'industry') {
    // Industrial readings are much higher
    return parseFloat((getRandomInRange(50, 500)).toFixed(2));
  }
  // Household: 0.5 - 15 kWh per reading
  return parseFloat((getRandomInRange(0.5, 15)).toFixed(2));
};

// Connected users map: userId -> socketId
const connectedUsers = new Map();

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // User joins their personal room
    socket.on('join', (userId) => {
      if (userId) {
        socket.join(userId);
        connectedUsers.set(userId, socket.id);
        console.log(`👤 User ${userId} joined room`);

        // Send welcome message
        socket.emit('connected', {
          message: 'Real-time monitoring active',
          timestamp: new Date().toISOString()
        });
      }
    });

    // Start live simulation for a user
    socket.on('start_simulation', async (data) => {
      const { userId, role } = data;
      if (!userId) return;

      // Simulate live meter reading every 3 seconds
      const interval = setInterval(async () => {
        const reading = simulateReading(role);
        const currentWatts = parseFloat((reading * 1000 / 3).toFixed(0)); // Convert to approximate watts

        // Emit live meter data
        io.to(userId).emit('live_reading', {
          kWh: reading,
          watts: currentWatts,
          timestamp: new Date().toISOString(),
          voltage: parseFloat((220 + getRandomInRange(-10, 10)).toFixed(1)),
          current: parseFloat((currentWatts / 220).toFixed(2)),
          powerFactor: parseFloat((0.85 + getRandomInRange(-0.05, 0.1)).toFixed(2))
        });
      }, 3000);

      // Clear interval when user disconnects or stops simulation
      socket.on('stop_simulation', () => clearInterval(interval));
      socket.on('disconnect', () => clearInterval(interval));
    });

    // Real-time appliance toggle simulation
    socket.on('appliance_toggle', (data) => {
      const { applianceName, isOn } = data;
      const wattageRange = applianceWattage[applianceName] || [100, 500];
      const currentWatts = isOn ? getRandomInRange(...wattageRange) : 0;

      socket.emit('appliance_power', {
        applianceName,
        watts: parseFloat(currentWatts.toFixed(0)),
        isOn,
        timestamp: new Date().toISOString()
      });
    });

    socket.on('disconnect', () => {
      // Remove from connected users
      for (const [userId, sid] of connectedUsers.entries()) {
        if (sid === socket.id) {
          connectedUsers.delete(userId);
          break;
        }
      }
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  // Global simulation: broadcast aggregate stats every 10 seconds
  setInterval(() => {
    const globalStats = {
      totalActiveUsers: connectedUsers.size,
      globalLoad: parseFloat((getRandomInRange(1000, 5000)).toFixed(0)),
      timestamp: new Date().toISOString()
    };
    io.emit('global_stats', globalStats);
  }, 10000);
};
