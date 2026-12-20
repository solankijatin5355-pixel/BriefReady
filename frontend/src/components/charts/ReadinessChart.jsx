import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

export function RequirementDistributionChart({ confirmed = 0, unclear = 0, missing = 0 }) {
  const data = [
    { name: 'Confirmed', value: confirmed, color: '#10b981' },
    { name: 'Unclear', value: unclear, color: '#f59e0b' },
    { name: 'Missing', value: missing, color: '#ef4444' },
  ].filter((d) => d.value > 0);

  if (data.length === 0) {
    return (
      <div className="text-muted text-sm" style={{ padding: '44px 0', textAlign: 'center' }}>
        Analyze and save a project to view requirement distribution.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: 240 }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={56}
            outerRadius={86}
            paddingAngle={3}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: 10,
              border: '1px solid #e2e8f0',
              boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
            }}
          />
          <Legend verticalAlign="bottom" height={28} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReadinessBarChart({ projects = [] }) {
  const data = projects.slice(0, 6).map((p) => ({
    name: p.projectName.length > 14 ? `${p.projectName.slice(0, 14)}…` : p.projectName,
    readiness: p.readinessScore,
    confirmed: p.confirmedCount,
  }));

  if (data.length === 0) {
    return (
      <div className="text-muted text-sm" style={{ padding: '44px 0', textAlign: 'center' }}>
        No saved projects yet. Readiness trends will appear here automatically.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: 240 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={(val) => [`${val}%`, 'Readiness']}
            contentStyle={{
              borderRadius: 10,
              border: '1px solid #e2e8f0',
              boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
            }}
          />
          <Bar dataKey="readiness" fill="url(#briefreadyBarGrad)" radius={[7, 7, 0, 0]} maxBarSize={42} />
          <defs>
            <linearGradient id="briefreadyBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>
          </defs>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
