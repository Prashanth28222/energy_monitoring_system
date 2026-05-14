# ⚡ EnergyWatch — Cloud Energy Monitoring System

Full-stack energy monitoring with React.js, Node.js/Express, and MongoDB.
Matches all requirements from the SKIT Full Stack Mini Project presentation.

---

## 📁 Project Structure

```
energy-monitor/
├── backend/
│   ├── server.js        # Express entry point
│   ├── routes.js        # All API routes
│   ├── models.js        # Mongoose models
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── public/index.html
    └── src/
        ├── App.jsx            # Root + navigation + auth guard
        ├── index.css          # Global dark theme styles
        ├── pages/
        │   ├── Login.jsx          # JWT login / register
        │   ├── Dashboard.jsx      # Stats, charts, budget bar
        │   ├── Analytics.jsx      # Daily / weekly / monthly tabs
        │   ├── Devices.jsx        # Appliance CRUD
        │   ├── Readings.jsx       # Readings log + CSV export
        │   ├── BillCalculator.jsx # Cost calc + budget tracking
        │   ├── Recommendations.jsx# Smart energy-saving tips
        │   └── Alerts.jsx         # Alerts management
        └── utils/api.js           # Axios + JWT helper
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 16+, MongoDB running locally

### 1. Backend
```bash
cd backend
npm install          # installs: express, mongoose, cors, dotenv, jsonwebtoken, bcryptjs
cp .env.example .env
npm start            # → http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm start            # → http://localhost:3000
```

### 3. Seed Demo Data
- Register an account OR sign in with: `admin@energywatch.com` / `admin123`
- Click **"🌱 Load Demo Data"** on the Dashboard

---

## ✅ PPT Requirements Coverage

| Requirement (from PPT slide) | Status |
|---|---|
| Real-time energy logging | ✅ Readings page |
| Appliance-wise tracking | ✅ Appliances page (CRUD) |
| Graphical analytics — daily, weekly, monthly | ✅ Analytics page with tabs |
| Budget tracking and alerts | ✅ Bill Calculator + auto budget alerts |
| Cost calculation system | ✅ Bill Calculator with full breakdown |
| Smart energy-saving recommendations | ✅ Recommendations page |
| CSV export of data | ✅ "Export CSV" button on Readings |
| Secure authentication using JWT | ✅ Login/Register with JWT |
| Real-time data updates | ✅ 30s auto-refresh on stats |
| Accessible from anywhere | ✅ Web-based React app |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login (returns JWT) |
| GET | /api/auth/me | Get current user |
| GET | /api/devices | List appliances |
| POST | /api/devices | Add appliance |
| PUT | /api/devices/:id | Update appliance |
| DELETE | /api/devices/:id | Delete appliance |
| GET | /api/readings | Get readings (filterable) |
| POST | /api/readings | Log reading + auto-alerts |
| GET | /api/readings/export | Download CSV |
| GET | /api/stats | Dashboard statistics |
| GET | /api/analytics | Daily/weekly/monthly data |
| GET | /api/budget | Budget history |
| POST | /api/budget | Set monthly budget |
| GET | /api/recommendations | Smart energy tips |
| GET | /api/alerts | Active alerts |
| PUT | /api/alerts/:id/resolve | Resolve alert |
| POST | /api/seed | Seed all demo data |

---

## 🗄️ MongoDB Models

- **User** — name, email, password (bcrypt), role, createdAt
- **Device** — deviceId, name, location, type, status, ratedPower, hoursPerDay
- **EnergyReading** — deviceId, voltage, current, power, energyConsumed, powerFactor, frequency, timestamp
- **Alert** — type, message, severity, resolved
- **Budget** — month (YYYY-MM), budgetAmount, ratePerKwh

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Recharts, Axios |
| Backend | Node.js, Express.js |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Database | MongoDB, Mongoose |
| Styling | Custom CSS (dark theme) |
