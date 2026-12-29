export const SLOTS = [
  { value: 'MORNING', label: 'Morning (fasting)', shortLabel: 'Morning' },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast', shortLabel: 'After breakfast' },
  { value: 'AFTER_LUNCH', label: 'After lunch', shortLabel: 'After lunch' },
  { value: 'AFTER_DINNER', label: 'After dinner', shortLabel: 'After dinner' },
];

export const SLOT_LABEL_MAP = {
  MORNING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};

export function getTodayDateString() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function formatReadableDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(year, month - 1, day);
  return dt.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatLongDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(year, month - 1, day);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortAxisDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(year, month - 1, day);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getGlucoseStatus(value) {
  if (value === null || value === undefined) {
    return { label: '—', className: 'badge-neutral' };
  }
  if (value < 70) {
    return { label: 'Low', className: 'badge-low' };
  }
  if (value <= 140) {
    return { label: 'In range', className: 'badge-normal' };
  }
  if (value <= 180) {
    return { label: 'Elevated', className: 'badge-elevated' };
  }
  return { label: 'High', className: 'badge-high' };
}

export function formatAverage(value) {
  if (value === null || value === undefined) return '—';
  return Number(value).toFixed(1);
}
