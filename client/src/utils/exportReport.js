import { formatReadableDate, formatAverage, getGlucoseStatus } from './constants';

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export function escapeCsvCell(raw) {
  if (raw === null || raw === undefined) return '""';
  let str = String(raw);
  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function slugifyFilenamePart(value, fallback = 'user') {
  const cleaned = String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildReportFilename({ report, ownerName = '', extension = 'csv' }) {
  const ownerSlug = ownerName ? `-${slugifyFilenamePart(ownerName)}` : '';
  const typeSlug = slugifyFilenamePart(report?.type || 'report', 'report');
  const rangePart =
    report?.range?.start && report?.range?.end
      ? report.range.start === report.range.end
        ? report.range.start
        : `${report.range.start}_to_${report.range.end}`
      : 'export';
  return `sweety${ownerSlug}-${typeSlug}-${rangePart}.${extension}`;
}

export function buildReadingsCsv(readings = []) {
  const rows = [['Date', 'Time Slot', 'Glucose (mg/dL)', 'Status']];
  for (const r of readings) {
    rows.push([
      r.date,
      r.slotLabel || r.slot,
      r.value,
      getGlucoseStatus(r.value).label,
    ]);
  }
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function buildReportCsv({ title, ownerName = '', ownerEmail = '', report }) {
  const rangeText = report?.range
    ? report.range.start === report.range.end
      ? report.range.start
      : `${report.range.start} to ${report.range.end}`
    : '';

  const rows = [
    ['Sweety Glucose Report', title || report?.type || 'Report'],
    ['Name', ownerName || '—'],
    ['Email', ownerEmail || '—'],
    ['Date Range', rangeText],
    [],
    ['Summary Metric', 'Value'],
    ['Highest (mg/dL)', report?.hasReadings ? report.highest : '—'],
    ['Lowest (mg/dL)', report?.hasReadings ? report.lowest : '—'],
    ['Average (mg/dL)', report?.hasReadings ? formatAverage(report.average) : '—'],
    ['Total Readings', report?.count ?? 0],
    [],
  ];

  if (report?.type === 'daily') {
    rows.push(['Date', 'Time Slot', 'Glucose (mg/dL)', 'Status']);
    for (const r of report.readings || []) {
      rows.push([
        r.date,
        r.slotLabel || r.slot,
        r.value,
        getGlucoseStatus(r.value).label,
      ]);
    }
  } else {
    rows.push(['Date', 'Average (mg/dL)', 'Lowest (mg/dL)', 'Highest (mg/dL)', 'Readings Count']);
    for (const day of report?.dailySeries || []) {
      rows.push([
        day.date,
        formatAverage(day.average),
        day.lowest,
        day.highest,
        day.count,
      ]);
    }
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function downloadCsv(filename, csvContent) {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printReportPdf({ title, ownerName = '', ownerEmail = '', report }) {
  if (!report || !report.hasReadings) return;

  const rangeText = report.range
    ? report.range.start === report.range.end
      ? formatReadableDate(report.range.start)
      : `${formatReadableDate(report.range.start)} – ${formatReadableDate(report.range.end)}`
    : '';

  const logoUrl = `${window.location.origin}/sweety-logo.png`;
  const generatedAt = new Date().toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  let tableHtml = '';
  if (report.type === 'daily') {
    const bodyRows = (report.readings || [])
      .map((r) => {
        const status = getGlucoseStatus(r.value);
        return `
          <tr>
            <td>${escapeHtml(r.slotLabel || r.slot)}</td>
            <td><strong>${escapeHtml(r.value)}</strong> mg/dL</td>
            <td>${escapeHtml(status.label)}</td>
          </tr>`;
      })
      .join('');

    tableHtml = `
      <h3>Individual Readings</h3>
      <table>
        <thead>
          <tr><th>Time slot</th><th>Glucose value</th><th>Status</th></tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>`;
  } else {
    const bodyRows = (report.dailySeries || [])
      .map(
        (day) => `
          <tr>
            <td>${escapeHtml(formatReadableDate(day.date))}</td>
            <td><strong>${escapeHtml(formatAverage(day.average))}</strong> mg/dL</td>
            <td>${escapeHtml(day.lowest)} – ${escapeHtml(day.highest)} mg/dL</td>
            <td>${escapeHtml(day.count)}</td>
          </tr>`
      )
      .join('');

    tableHtml = `
      <h3>Daily Summary Breakdown</h3>
      <table>
        <thead>
          <tr><th>Date</th><th>Average</th><th>Range</th><th>Readings</th></tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>`;
  }

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(buildReportFilename({ report, ownerName, extension: 'pdf' }))}</title>
    <style>
      * { box-sizing: border-box; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
        color: #0a1d3a;
        margin: 0;
        padding: 32px;
        line-height: 1.45;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 3px solid #004aad;
        padding-bottom: 16px;
        margin-bottom: 22px;
      }
      .brand { display: flex; align-items: center; gap: 14px; }
      .brand img { width: 52px; height: 52px; border-radius: 50%; }
      .brand h1 { margin: 0; font-size: 22px; color: #004aad; }
      .brand p { margin: 2px 0 0; font-size: 12px; color: #627898; }
      .meta { text-align: right; font-size: 12px; color: #3b5170; }
      .summary-title { margin: 0 0 4px; font-size: 18px; }
      .range { margin: 0 0 18px; font-size: 13px; color: #004aad; font-weight: 600; }
      .metrics {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 12px;
        margin-bottom: 24px;
      }
      .metric {
        border: 1px solid #dbe5f3;
        background: #f3f7fd;
        border-radius: 10px;
        padding: 12px 14px;
      }
      .metric-label { font-size: 11px; text-transform: uppercase; color: #627898; font-weight: 700; }
      .metric-value { font-size: 20px; font-weight: 800; margin-top: 4px; color: #0a1d3a; }
      .metric-unit { font-size: 12px; font-weight: 500; color: #627898; }
      h3 { font-size: 14px; margin: 0 0 10px; color: #0a1d3a; }
      table { width: 100%; border-collapse: collapse; font-size: 13px; }
      th, td { padding: 9px 12px; border-bottom: 1px solid #dbe5f3; text-align: left; }
      th { background: #eaf1fb; color: #004aad; font-size: 11px; text-transform: uppercase; }
      .footer {
        margin-top: 28px;
        padding-top: 12px;
        border-top: 1px solid #dbe5f3;
        font-size: 11px;
        color: #627898;
      }
    </style>
  </head>
  <body>
    <div class="header">
      <div class="brand">
        <img src="${escapeHtml(logoUrl)}" alt="Sweety logo" />
        <div>
          <h1>Sweety</h1>
          <p>Blood Glucose Tracker</p>
        </div>
      </div>
      <div class="meta">
        <div><strong>${escapeHtml(ownerName || 'User')}</strong></div>
        <div>${escapeHtml(ownerEmail || '')}</div>
        <div>Generated ${escapeHtml(generatedAt)}</div>
      </div>
    </div>

    <h2 class="summary-title">${escapeHtml(title || 'Glucose Report')}</h2>
    <p class="range">Period: ${escapeHtml(rangeText)}</p>

    <div class="metrics">
      <div class="metric">
        <div class="metric-label">Highest</div>
        <div class="metric-value">${escapeHtml(report.highest)} <span class="metric-unit">mg/dL</span></div>
      </div>
      <div class="metric">
        <div class="metric-label">Lowest</div>
        <div class="metric-value">${escapeHtml(report.lowest)} <span class="metric-unit">mg/dL</span></div>
      </div>
      <div class="metric">
        <div class="metric-label">Average</div>
        <div class="metric-value">${escapeHtml(formatAverage(report.average))} <span class="metric-unit">mg/dL</span></div>
      </div>
      <div class="metric">
        <div class="metric-label">Total Readings</div>
        <div class="metric-value">${escapeHtml(report.count)}</div>
      </div>
    </div>

    ${tableHtml}

    <div class="footer">
      Generated by Sweety | Blood Glucose Tracker. Reference ranges shown are informational only and do not constitute medical advice.
    </div>
  </body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 500);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      cleanup();
    }
  };
}
