// src/components/household/EnergyCharts.js
import React, { useEffect, useRef, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler
);

const chartDefaults = {
  plugins: { legend: { labels: { color: 'var(--text-muted)', font: { family: 'Space Grotesk', size: 12 } } } },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'var(--text-muted)', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'var(--text-muted)', font: { size: 11 } } }
  },
  responsive: true, maintainAspectRatio: false
};

export function WeeklyBarChart({ data }) {
  if (!data?.length) return <div className="empty-state"><div className="empty-state-icon">📊</div><div className="empty-state-text">No weekly data yet</div></div>;

  const labels = data.map(d => {
    const date = new Date(d._id);
    return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
  });

  const chartData = {
    labels,
    datasets: [{
      label: 'Energy (kWh)',
      data: data.map(d => d.usage?.toFixed(2)),
      backgroundColor: 'rgba(0, 212, 170, 0.2)',
      borderColor: '#00d4aa',
      borderWidth: 2,
      borderRadius: 8,
      borderSkipped: false,
    }, {
      label: 'Cost (₹)',
      data: data.map(d => d.cost?.toFixed(2)),
      backgroundColor: 'rgba(255, 107, 53, 0.2)',
      borderColor: '#ff6b35',
      borderWidth: 2,
      borderRadius: 8,
      borderSkipped: false,
    }]
  };

  return <Bar data={chartData} options={{ ...chartDefaults, plugins: { ...chartDefaults.plugins, title: { display: false } } }} height={220} />;
}

export function MonthlyLineChart({ data }) {
  if (!data?.length) return <div className="empty-state"><div className="empty-state-icon">📈</div><div className="empty-state-text">No monthly data yet</div></div>;

  const chartData = {
    labels: data.map(d => `Day ${d._id}`),
    datasets: [{
      label: 'Daily Usage (kWh)',
      data: data.map(d => d.usage?.toFixed(2)),
      borderColor: '#00d4aa',
      backgroundColor: 'rgba(0, 212, 170, 0.08)',
      borderWidth: 2.5,
      pointBackgroundColor: '#00d4aa',
      pointRadius: 4,
      pointHoverRadius: 6,
      tension: 0.4,
      fill: true,
    }]
  };

  return <Line data={chartData} options={chartDefaults} height={220} />;
}

export function ForecastChart({ data }) {
  if (!data?.length) return null;

  const labels = data.map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
  });

  const chartData = {
    labels,
    datasets: [{
      label: 'Predicted (kWh)',
      data: data.map(d => d.predicted),
      borderColor: '#a78bfa',
      backgroundColor: 'rgba(167,139,250,0.1)',
      borderWidth: 2,
      borderDash: [6, 3],
      pointBackgroundColor: '#a78bfa',
      pointRadius: 5,
      tension: 0.4,
      fill: true,
    }]
  };

  return <Line data={chartData} options={{
    ...chartDefaults,
    plugins: {
      ...chartDefaults.plugins,
      tooltip: { callbacks: { label: ctx => ` ${ctx.raw} kWh (predicted)` } }
    }
  }} height={200} />;
}

export function ApplianceDoughnut({ data }) {
  if (!data?.length) return <div className="empty-state"><div className="empty-state-icon">🔌</div><div className="empty-state-text">Log appliance usage to see breakdown</div></div>;

  const colors = ['#00d4aa','#ff6b35','#a78bfa','#38bdf8','#fb923c','#34d399','#f472b6','#60a5fa'];

  const chartData = {
    labels: data.map(d => d._id),
    datasets: [{
      data: data.map(d => d.totalEnergy?.toFixed(2)),
      backgroundColor: colors.slice(0, data.length).map(c => c + 'cc'),
      borderColor: colors.slice(0, data.length),
      borderWidth: 2,
      hoverOffset: 8,
    }]
  };

  return (
    <Doughnut data={chartData} options={{
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { color: 'var(--text-muted)', font: { family: 'Space Grotesk', size: 11 }, boxWidth: 12, padding: 14 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw} kWh` } }
      },
      cutout: '65%'
    }} height={220} />
  );
}

export function DepartmentBarChart({ data }) {
  if (!data?.length) return <div className="empty-state"><div className="empty-state-icon">🏢</div><div className="empty-state-text">No department data yet</div></div>;

  const colors = ['#ff8c00','#ffb347','#ff6b35','#ffd700','#ff4444','#ff9900','#ffcc00'];

  const chartData = {
    labels: data.map(d => d._id),
    datasets: [{
      label: 'Energy (kWh)',
      data: data.map(d => d.totalEnergy?.toFixed(0)),
      backgroundColor: colors.slice(0, data.length).map(c => c + '55'),
      borderColor: colors.slice(0, data.length),
      borderWidth: 2, borderRadius: 6, borderSkipped: false,
    }]
  };

  const opts = {
    ...chartDefaults,
    indexAxis: 'y',
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'var(--text-muted)', font: { size: 11 } } },
      y: { grid: { display: false }, ticks: { color: 'var(--text-muted)', font: { size: 11 } } }
    }
  };

  return <Bar data={chartData} options={opts} height={220} />;
}

export function ShiftPieChart({ data }) {
  if (!data?.length) return null;

  const colors = ['#ff8c00', '#ffb347', '#ff4444'];
  const chartData = {
    labels: data.map(d => d._id || 'Unknown'),
    datasets: [{
      data: data.map(d => d.totalEnergy?.toFixed(0)),
      backgroundColor: colors.map(c => c + 'bb'),
      borderColor: colors,
      borderWidth: 2,
    }]
  };

  return <Doughnut data={chartData} options={{
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { color: 'var(--text-muted)', font: { size: 11 }, boxWidth: 12, padding: 12 } }
    },
    cutout: '60%'
  }} height={200} />;
}

export function GlobalTrendChart({ data }) {
  if (!data?.length) return null;

  const chartData = {
    labels: data.map(d => d._id),
    datasets: [
      {
        label: 'Household (kWh)',
        data: data.map(d => d.household?.toFixed(1)),
        borderColor: '#00d4aa',
        backgroundColor: 'rgba(0,212,170,0.1)',
        borderWidth: 2, tension: 0.4, fill: true,
      },
      {
        label: 'Industry (kWh)',
        data: data.map(d => d.industry?.toFixed(1)),
        borderColor: '#ff8c00',
        backgroundColor: 'rgba(255,140,0,0.1)',
        borderWidth: 2, tension: 0.4, fill: true,
      }
    ]
  };

  return <Line data={chartData} options={chartDefaults} height={240} />;
}
