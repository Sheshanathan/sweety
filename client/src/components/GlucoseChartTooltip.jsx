import React from 'react';
import { formatReadableDate, formatAverage } from '../utils/constants';

export default function GlucoseChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #c0d1e8',
        borderRadius: 10,
        padding: '10px 14px',
        boxShadow: '0 10px 26px rgba(0, 39, 96, 0.12)',
        fontSize: '0.83rem',
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 6, color: '#0a1d3a' }}>
        {formatReadableDate(label)}
      </div>
      <div style={{ color: '#004aad', fontWeight: 700 }}>
        Average: {formatAverage(row.average)} mg/dL
      </div>
      <div style={{ color: '#3b5170' }}>
        Range: {row.lowest} &ndash; {row.highest} mg/dL
      </div>
      <div style={{ color: '#627898' }}>
        Readings: {row.count}
      </div>
    </div>
  );
}
