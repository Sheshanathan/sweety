import React from 'react';
import { formatReadableDate, formatAverage } from '../utils/constants';
import { DropletIcon, PlusIcon, DownloadIcon, PrinterIcon } from './Icons';

export default function ReportCard({
  title,
  subtitle = '',
  report,
  highlight = false,
  compact = false,
  onAddFirst = null,
  onExportCsv,
  onExportPdf,
  csvAriaLabel,
  pdfAriaLabel,
}) {
  const rangeText = report?.range
    ? report.range.start === report.range.end
      ? formatReadableDate(report.range.start)
      : `${formatReadableDate(report.range.start)} – ${formatReadableDate(report.range.end)}`
    : '';

  const HeadingTag = compact ? 'h3' : 'h2';

  return (
    <div className={`report-summary-card ${highlight ? 'highlight' : ''}`}>
      <div>
        <HeadingTag className="card-title">{title}</HeadingTag>
        {subtitle && <p className="card-subtitle">{subtitle}</p>}
        {rangeText && (
          <p
            style={{
              margin: compact ? '4px 0 0' : '6px 0 0',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--primary)',
            }}
          >
            {rangeText}
          </p>
        )}
      </div>

      {report?.hasReadings ? (
        <>
          <div className="report-metrics-grid">
            <div className="mini-metric">
              <div className="mini-metric-label">Highest</div>
              <div className="mini-metric-value">
                {report.highest} <span className="reading-unit">mg/dL</span>
              </div>
            </div>
            <div className="mini-metric">
              <div className="mini-metric-label">Lowest</div>
              <div className="mini-metric-value">
                {report.lowest} <span className="reading-unit">mg/dL</span>
              </div>
            </div>
            <div className="mini-metric">
              <div className="mini-metric-label">Average</div>
              <div className="mini-metric-value">
                {formatAverage(report.average)} <span className="reading-unit">mg/dL</span>
              </div>
            </div>
            <div className="mini-metric">
              <div className="mini-metric-label">Readings</div>
              <div className="mini-metric-value">{report.count}</div>
            </div>
          </div>

          <div className="report-export-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onExportCsv}
              aria-label={csvAriaLabel || `Export ${title} as CSV`}
            >
              <DownloadIcon size={14} /> CSV
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onExportPdf}
              aria-label={pdfAriaLabel || `Save ${title} as PDF`}
            >
              <PrinterIcon size={14} /> PDF
            </button>
          </div>
        </>
      ) : compact ? (
        <p style={{ margin: 0, fontSize: '0.87rem', color: 'var(--text-muted)' }}>
          No readings recorded for this period yet.
        </p>
      ) : (
        <div className="empty-state" style={{ padding: '18px 8px' }}>
          <div className="empty-icon" style={{ width: 42, height: 42, borderRadius: 12 }}>
            <DropletIcon size={18} />
          </div>
          <p style={{ fontSize: '0.84rem' }}>No readings recorded for this period yet.</p>
          {onAddFirst && (
            <button type="button" className="btn btn-soft btn-sm" onClick={onAddFirst}>
              <PlusIcon size={14} /> Add first reading
            </button>
          )}
        </div>
      )}
    </div>
  );
}
