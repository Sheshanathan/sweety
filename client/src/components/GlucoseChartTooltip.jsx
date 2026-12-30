import React from 'react';
import { formatReadableDate, formatAverage } from '../utils/constants';

export default function GlucoseChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #cbd9ea',
        borderRadius: 10,
        padding: '10px 14px',
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.1)',
        fontSize: '0.83rem',
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 6, color: '#0f172a' }}>
        {formatReadableDate(label)}
      </div>
      <div style={{ color: '#2563eb', fontWeight: 600 }}>
        Average: {formatAverage(row.average)} mg/dL
      </div>
      <div style={{ color: '#475569' }}>
        Range: {row.lowest} &ndash; {row.highest} mg/dL
      </div>
      <div style={{ color: '#64748b' }}>
        Readings: {row.count}
      </div>
    </div>
  );
}
