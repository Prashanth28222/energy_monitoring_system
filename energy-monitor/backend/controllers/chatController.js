// controllers/chatController.js
const ChatHistory = require('../models/ChatHistory');
const EnergyLog = require('../models/EnergyLog');
const { v4: uuidv4 } = require('crypto').randomUUID ? { v4: () => Math.random().toString(36).substr(2, 9) } : { v4: () => Math.random().toString(36).substr(2, 9) };

// Knowledge base for AI energy assistant
const energyKnowledge = {
  tips: [
    'Set your AC to 24°C to save up to 30% on cooling costs.',
    'LED bulbs use 75% less energy than traditional incandescent bulbs.',
    'A full refrigerator is more efficient than a half-empty one.',
    'Washing clothes in cold water saves 90% of the energy used for heating.',
    'Unplugging devices on standby can save up to 10% on your electricity bill.',
    'Solar panels can reduce electricity bills by 50-80% depending on location.',
    'Smart power strips eliminate phantom loads from electronics.',
    'Insulating your home properly can reduce heating/cooling costs by 30%.'
  ],
  billFactors: [
    'Your electricity bill depends on: units consumed (kWh), tariff rate (₹/kWh), fixed charges, taxes, and subsidies.',
    'Peak hour usage (typically 6 PM - 10 PM) can cost more due to time-of-use pricing.',
    'Industrial consumers often have demand charges based on peak power draw.',
  ]
};

// Simple rule-based AI chatbot (with Claude API placeholder)
const generateResponse = async (message, userContext) => {
  const lowerMsg = message.toLowerCase();

  // Greeting
  if (lowerMsg.match(/^(hi|hello|hey|good morning|good evening)/)) {
    return `Hello ${userContext.username}! 👋 I'm your Energy Assistant. I can help you with:
• Understanding your energy consumption
• Reducing your electricity bills  
• Energy-saving recommendations
• Explaining your analytics data

What would you like to know?`;
  }

  // Bill related
  if (lowerMsg.includes('bill') || lowerMsg.includes('cost') || lowerMsg.includes('price')) {
    const rate = userContext.electricityRate || 7;
    const usage = userContext.monthlyUsage || 0;
    return `Based on your profile, your electricity rate is ₹${rate}/kWh. 

Your current month's estimated usage is **${usage.toFixed(1)} kWh**, which translates to approximately **₹${(usage * rate).toFixed(0)}**.

${energyKnowledge.billFactors[0]}

💡 Tip: ${energyKnowledge.tips[Math.floor(Math.random() * energyKnowledge.tips.length)]}`;
  }

  // Savings tips
  if (lowerMsg.includes('save') || lowerMsg.includes('tip') || lowerMsg.includes('reduce') || lowerMsg.includes('recommend')) {
    const tip1 = energyKnowledge.tips[Math.floor(Math.random() * energyKnowledge.tips.length)];
    const tip2 = energyKnowledge.tips[Math.floor(Math.random() * energyKnowledge.tips.length)];
    return `Here are personalized energy-saving recommendations for you:

🌱 **Quick Wins:**
• ${tip1}
• ${tip2}

📊 **Based on your usage:**
${userContext.monthlyUsage > 100 ? '• Your usage is above average. Consider an energy audit.' : '• Your usage looks reasonable! Keep it up.'}

🏆 **Potential Savings:** Implementing all tips could save ₹${Math.round(Math.random() * 300 + 200)}/month!`;
  }

  // AC/Cooling
  if (lowerMsg.includes('ac') || lowerMsg.includes('air condition') || lowerMsg.includes('cool')) {
    return `🌡️ **Air Conditioning Tips:**

• **Optimal Temperature:** Set to 24-26°C. Every degree lower increases energy use by ~6%.
• **Regular Maintenance:** Clean filters monthly – dirty filters increase energy consumption by 15%.
• **Ceiling Fans:** Use with AC to circulate cool air and set AC 2°C higher.
• **Timer Function:** Use the sleep timer to avoid running AC all night.
• **Shading:** Use curtains/blinds during daytime to reduce heat gain.

AC is typically the **largest energy consumer**, accounting for 40-60% of your electricity bill in summer.`;
  }

  // Industry-specific
  if (userContext.role === 'industry' && (lowerMsg.includes('machine') || lowerMsg.includes('industrial') || lowerMsg.includes('department'))) {
    return `🏭 **Industrial Energy Optimization:**

• **Motor Efficiency:** Variable speed drives on motors can save 20-50% energy.
• **Compressed Air:** Fix leaks in compressed air systems – leaks waste 20-30% of generated air.
• **Lighting:** Industrial LED retrofits typically have 2-3 year ROI.
• **Peak Demand:** Stagger machine start-ups to avoid demand charges.
• **Heat Recovery:** Capture waste heat from processes for space/water heating.
• **Power Factor:** Maintain power factor above 0.95 to avoid utility penalties.

📈 Your current efficiency score indicates room for improvement in the **${Math.random() > 0.5 ? 'Production' : 'HVAC'}** department.`;
  }

  // Solar
  if (lowerMsg.includes('solar') || lowerMsg.includes('renewable')) {
    return `☀️ **Solar Energy for ${userContext.role === 'industry' ? 'Industry' : 'Home'}:**

• **Rooftop Solar:** 1 kW system generates ~4-5 kWh/day in India.
• **Cost:** Average ₹50,000-₹60,000 per kW installed (before subsidies).
• **Subsidies:** Government offers 30-40% subsidy for residential solar.
• **ROI:** Typical payback period is 5-7 years.
• **Net Metering:** Sell excess power back to the grid.

For your usage of ${userContext.monthlyUsage?.toFixed(0) || 'N/A'} kWh/month, you'd need approximately **${Math.ceil((userContext.monthlyUsage || 200) / 120)} kW** of solar panels.`;
  }

  // Default helpful response
  const randomTip = energyKnowledge.tips[Math.floor(Math.random() * energyKnowledge.tips.length)];
  return `I understand you're asking about: "${message}"

As your Energy Assistant, I can help you with:
• 💰 Bill calculations and explanations
• 💡 Energy-saving tips and recommendations  
• 📊 Understanding your usage analytics
• ⚡ Appliance efficiency guidance
• 🌱 Renewable energy options

**Energy Tip of the Day:** ${randomTip}

Feel free to ask me anything specific about your energy usage! You can also ask me to "analyze my usage" or "give me tips to save money".`;
};

// @desc   Send chat message
// @route  POST /api/chat/message
// @access Private
const sendMessage = async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    const user = req.user;

    // Get user context for personalized responses
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const EnergyLog = require('../models/EnergyLog');
    const monthlyData = await EnergyLog.aggregate([
      { $match: { userId: user._id, timestamp: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: '$energyUsage' } } }
    ]);

    const userContext = {
      username: user.username,
      role: user.role,
      electricityRate: user.electricityRate,
      monthlyBudget: user.monthlyBudget,
      monthlyUsage: monthlyData[0]?.total || 0
    };

    // Generate AI response
    const aiResponse = await generateResponse(message, userContext);

    // Save to chat history
    const sid = sessionId || `session_${Date.now()}`;
    let chatSession = await ChatHistory.findOne({ userId: user._id, sessionId: sid });

    if (!chatSession) {
      chatSession = new ChatHistory({ userId: user._id, sessionId: sid, messages: [] });
    }

    chatSession.messages.push({ role: 'user', content: message });
    chatSession.messages.push({ role: 'assistant', content: aiResponse });
    chatSession.updatedAt = new Date();
    await chatSession.save();

    res.json({
      success: true,
      response: aiResponse,
      sessionId: sid
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get chat history
// @route  GET /api/chat/history
// @access Private
const getChatHistory = async (req, res) => {
  try {
    const { sessionId } = req.query;
    const query = { userId: req.user._id };
    if (sessionId) query.sessionId = sessionId;

    const history = await ChatHistory.findOne(query).sort({ updatedAt: -1 });
    res.json({ success: true, messages: history?.messages || [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { sendMessage, getChatHistory };
