import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import ReadingModal from '../components/ReadingModal';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  getTodayDateString,
  formatReadableDate,
  formatShortAxisDate,
  formatAverage,
  getGlucoseStatus,
} from '../utils/constants';
import { CalendarIcon, PlusIcon, DropletIcon, EditIcon, TrashIcon, AlertIcon } from '../components/Icons';

function ReportCard({ title, subtitle, report, highlight = false, onAddFirst }) {
  const rangeText = report?.range
    ? report.range.start === report.range.end
      ? formatReadableDate(report.range.start)
      : `${formatReadableDate(report.range.start)} – ${formatReadableDate(report.range.end)}`
    : '';

  return (
    <div className={`report-summary-card ${highlight ? 'highlight' : ''}`}>
      <div>
        <h2 className="card-title">{title}</h2>
        <p className="card-subtitle">{subtitle}</p>
        {rangeText && (
          <p style={{ margin: '6px 0 0', fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>
            {rangeText}
          </p>
        )}
      </div>

      {report?.hasReadings ? (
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
      ) : (
        <div className="empty-state" style={{ padding: '18px 8px' }}>
          <div className="empty-icon" style={{ width: 42, height: 42, borderRadius: 12 }}>
            <DropletIcon size={18} />
          </div>
          <p style={{ fontSize: '0.84rem' }}>No readings recorded for this period yet.</p>
          <button type="button" className="btn btn-soft btn-sm" onClick={onAddFirst}>
            <PlusIcon size={14} /> Add first reading
          </button>
        </div>
      )}
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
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

export default function ReportsPage() {
  const { showToast } = useToast();
  const today = getTodayDateString();

  const [selectedDate, setSelectedDate] = useState(today);
  const [dailyReport, setDailyReport] = useState(null);
  const [mtdReport, setMtdReport] = useState(null);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [chartTab, setChartTab] = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalState, setModalState] = useState({
    open: false,
    mode: 'create',
    reading: null,
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchReports = useCallback(async (date) => {
    setLoading(true);
    setError('');
    try {
      const [dailyRes, mtdRes, monthlyRes] = await Promise.all([
        api.get(`/reports/daily?date=${date}`),
        api.get(`/reports/month-to-date?date=${date}`),
        api.get(`/reports/monthly?date=${date}`),
      ]);
      setDailyReport(dailyRes.data.data);
      setMtdReport(mtdRes.data.data);
      setMonthlyReport(monthlyRes.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load reports.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports(selectedDate);
  }, [selectedDate, fetchReports]);

  const handleSaved = (_, message) => {
    setModalState({ open: false, mode: 'create', reading: null });
    showToast(message || 'Reading saved successfully.');
    fetchReports(selectedDate);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/readings/${deleteTarget.id}`);
      showToast('Reading deleted successfully.');
      setDeleteTarget(null);
      fetchReports(selectedDate);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete reading.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openCreateModal = () => {
    setModalState({ open: true, mode: 'create', reading: null });
  };

  const activeChartReport = chartTab === 'monthly' ? monthlyReport : mtdReport;
  const chartSeries = activeChartReport?.dailySeries || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Glucose Reports</h1>
          <p className="page-subtitle">
            Review daily, month-to-date, and previous calendar month statistics.
          </p>
        </div>

        <div className="header-actions">
          <label className="date-control" aria-label="Select reference date">
            <CalendarIcon size={16} />
            <input
              type="date"
              value={selectedDate}
              max={today}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
            />
          </label>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <PlusIcon size={18} />
            Add reading
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertIcon size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
          Calculating reports…
        </div>
      ) : (
        <>
          <section className="reports-grid">
            <ReportCard
              title="Daily Report"
              subtitle="Selected date only"
              report={dailyReport}
              highlight
              onAddFirst={openCreateModal}
            />
            <ReportCard
              title="Month-to-Date Report"
              subtitle="1st of month through selected date"
              report={mtdReport}
              onAddFirst={openCreateModal}
            />
            <ReportCard
              title="Monthly Report"
              subtitle="Entire previous calendar month"
              report={monthlyReport}
              onAddFirst={openCreateModal}
            />
          </section>

          {/* Glucose Trend Chart (Recharts) */}
          <section className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <div>
                <h2 className="card-title">Glucose Average Trend</h2>
                <p className="card-subtitle">Daily average values in mg/dL</p>
              </div>
              <div className="tabs" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className={`tab-btn ${chartTab === 'monthly' ? 'active' : ''}`}
                  onClick={() => setChartTab('monthly')}
                >
                  Previous month
                </button>
                <button
                  type="button"
                  className={`tab-btn ${chartTab === 'mtd' ? 'active' : ''}`}
                  onClick={() => setChartTab('mtd')}
                >
                  Month-to-date
                </button>
              </div>
            </div>

            {chartSeries.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <DropletIcon size={22} />
                </div>
                <h3>No trend data available</h3>
                <p>Once you record readings in this date range, your trend chart will appear here.</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                  <PlusIcon size={15} /> Add your first reading
                </button>
              </div>
            ) : (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartSeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="sweetyBlueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2ecf6" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatShortAxisDate}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={{ stroke: '#cbd9ea' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={['dataMin - 15', 'dataMax + 15']}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="average"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#sweetyBlueGradient)"
                      dot={{ r: 4, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: '#1d4ed8', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Daily Individual Readings */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Daily Readings Breakdown</h2>
                <p className="card-subtitle">
                  Individual slot readings for {formatReadableDate(selectedDate)}
                </p>
              </div>
            </div>

            {!dailyReport?.readings || dailyReport.readings.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <DropletIcon size={24} />
                </div>
                <h3>No readings on {formatReadableDate(selectedDate)}</h3>
                <p>Record a morning, breakfast, lunch, or dinner reading for this date.</p>
                <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                  <PlusIcon size={16} /> Add first reading
                </button>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Time slot</th>
                      <th>Glucose value</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailyReport.readings.map((reading) => {
                      const status = getGlucoseStatus(reading.value);
                      return (
                        <tr key={reading.id}>
                          <td style={{ fontWeight: 600 }}>{reading.slotLabel}</td>
                          <td className="reading-value-cell">
                            {reading.value} <span className="reading-unit">mg/dL</span>
                          </td>
                          <td>
                            <span className={`badge ${status.className}`}>{status.label}</span>
                          </td>
                          <td>
                            <div className="row-actions">
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon"
                                onClick={() =>
                                  setModalState({ open: true, mode: 'edit', reading })
                                }
                                aria-label={`Edit ${reading.slotLabel} reading`}
                              >
                                <EditIcon size={16} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon btn-icon-danger"
                                onClick={() => setDeleteTarget(reading)}
                                aria-label={`Delete ${reading.slotLabel} reading`}
                              >
                                <TrashIcon size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <ReadingModal
        open={modalState.open}
        mode={modalState.mode}
        initialReading={modalState.reading}
        defaultDate={selectedDate}
        onClose={() => setModalState({ open: false, mode: 'create', reading: null })}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete glucose reading?"
        message={
          deleteTarget
            ? `Are you sure you want to delete the ${deleteTarget.slotLabel.toLowerCase()} reading (${deleteTarget.value} mg/dL) from ${formatReadableDate(deleteTarget.date)}?`
            : ''
        }
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
