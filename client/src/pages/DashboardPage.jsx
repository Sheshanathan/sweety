import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ReadingModal from '../components/ReadingModal';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  SLOTS,
  getTodayDateString,
  formatReadableDate,
  formatLongDate,
  getGlucoseStatus,
  formatAverage,
} from '../utils/constants';
import {
  PlusIcon,
  CalendarIcon,
  ActivityIcon,
  TrendUpIcon,
  TrendDownIcon,
  DropletIcon,
  EditIcon,
  TrashIcon,
  AlertIcon,
} from '../components/Icons';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const today = getTodayDateString();

  const [selectedDate, setSelectedDate] = useState(today);
  const [dailyReport, setDailyReport] = useState(null);
  const [mtdReport, setMtdReport] = useState(null);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [recentReadings, setRecentReadings] = useState([]);
  const [activeReportTab, setActiveReportTab] = useState('daily');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalState, setModalState] = useState({
    open: false,
    mode: 'create',
    reading: null,
    defaultSlot: 'MORNING',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDashboardData = useCallback(async (date) => {
    setLoading(true);
    setError('');
    try {
      const [dailyRes, mtdRes, monthlyRes, recentRes] = await Promise.all([
        api.get(`/reports/daily?date=${date}`),
        api.get(`/reports/month-to-date?date=${date}`),
        api.get(`/reports/monthly?date=${date}`),
        api.get('/readings?page=1&limit=6'),
      ]);

      setDailyReport(dailyRes.data.data);
      setMtdReport(mtdRes.data.data);
      setMonthlyReport(monthlyRes.data.data);
      setRecentReadings(recentRes.data.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData(selectedDate);
  }, [selectedDate, fetchDashboardData]);

  const dailyReadings = dailyReport?.readings || [];
  const readingBySlot = new Map(dailyReadings.map((r) => [r.slot, r]));
  const firstOpenSlot = SLOTS.find((s) => !readingBySlot.has(s.value))?.value || 'MORNING';

  const openCreateModal = (slot = firstOpenSlot) => {
    setModalState({
      open: true,
      mode: 'create',
      reading: null,
      defaultSlot: slot,
    });
  };

  const openEditModal = (reading) => {
    setModalState({
      open: true,
      mode: 'edit',
      reading,
      defaultSlot: reading.slot,
    });
  };

  const handleSaved = (_, message) => {
    setModalState((prev) => ({ ...prev, open: false, reading: null }));
    showToast(message || 'Reading saved successfully.');
    fetchDashboardData(selectedDate);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/readings/${deleteTarget.id}`);
      showToast('Reading deleted successfully.');
      setDeleteTarget(null);
      fetchDashboardData(selectedDate);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete reading.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const activeReport =
    activeReportTab === 'daily'
      ? dailyReport
      : activeReportTab === 'mtd'
      ? mtdReport
      : monthlyReport;

  const firstName = (user?.name || 'there').split(' ')[0];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {firstName}</h1>
          <p className="page-subtitle">
            {formatLongDate(selectedDate)}
            {selectedDate === today ? ' (Today)' : ''}
          </p>
        </div>

        <div className="header-actions">
          <label className="date-control" aria-label="Select date">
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
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openCreateModal()}
          >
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

      {/* Daily KPI Cards */}
      <section className="stats-grid" aria-label="Daily summary statistics">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Readings Logged</span>
            <span className="stat-icon stat-icon-blue">
              <DropletIcon size={18} />
            </span>
          </div>
          <div className="stat-value">
            {loading ? '…' : `${dailyReport?.count ?? 0}`}
            <span className="stat-unit">/ 4</span>
          </div>
          <span className="stat-meta">
            {dailyReport?.count === 4
              ? 'All daily slots completed'
              : `${Math.max(0, 4 - (dailyReport?.count ?? 0))} slot(s) remaining`}
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Daily Highest</span>
            <span className="stat-icon stat-icon-red">
              <TrendUpIcon size={18} />
            </span>
          </div>
          <div className="stat-value">
            {loading ? '…' : dailyReport?.hasReadings ? dailyReport.highest : '—'}
            {dailyReport?.hasReadings && !loading && <span className="stat-unit">mg/dL</span>}
          </div>
          <span className="stat-meta">
            {dailyReport?.hasReadings ? 'Peak for selected date' : 'No readings yet'}
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Daily Lowest</span>
            <span className="stat-icon stat-icon-amber">
              <TrendDownIcon size={18} />
            </span>
          </div>
          <div className="stat-value">
            {loading ? '…' : dailyReport?.hasReadings ? dailyReport.lowest : '—'}
            {dailyReport?.hasReadings && !loading && <span className="stat-unit">mg/dL</span>}
          </div>
          <span className="stat-meta">
            {dailyReport?.hasReadings ? 'Lowest for selected date' : 'No readings yet'}
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Daily Average</span>
            <span className="stat-icon stat-icon-green">
              <ActivityIcon size={18} />
            </span>
          </div>
          <div className="stat-value">
            {loading ? '…' : dailyReport?.hasReadings ? formatAverage(dailyReport.average) : '—'}
            {dailyReport?.hasReadings && !loading && <span className="stat-unit">mg/dL</span>}
          </div>
          <span className="stat-meta">
            {dailyReport?.hasReadings ? 'Rounded to 1 decimal place' : 'No readings yet'}
          </span>
        </div>
      </section>

      <div className="dashboard-grid">
        {/* Daily Slots */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Daily Slot Breakdown</h2>
              <p className="card-subtitle">Readings for {formatReadableDate(selectedDate)}</p>
            </div>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => openCreateModal()}
              disabled={dailyReport?.count >= 4}
            >
              <PlusIcon size={15} />
              Quick add
            </button>
          </div>

          <div className="slots-grid">
            {SLOTS.map((slot) => {
              const reading = readingBySlot.get(slot.value);
              const status = reading ? getGlucoseStatus(reading.value) : null;

              return (
                <div key={slot.value} className={`slot-tile ${reading ? 'filled' : ''}`}>
                  <div className="slot-tile-head">
                    <span className="slot-tile-name">{slot.label}</span>
                    {reading && <span className={`badge ${status.className}`}>{status.label}</span>}
                  </div>

                  {reading ? (
                    <>
                      <div className="slot-tile-value">
                        {reading.value} <span className="reading-unit">mg/dL</span>
                      </div>
                      <div className="slot-tile-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openEditModal(reading)}
                          style={{ padding: '4px 8px' }}
                        >
                          <EditIcon size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon-danger btn-sm"
                          onClick={() => setDeleteTarget(reading)}
                          style={{ padding: '4px 8px' }}
                        >
                          <TrashIcon size={14} /> Delete
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem', margin: '4px 0' }}>
                        Not logged yet
                      </div>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        style={{ alignSelf: 'flex-start' }}
                        onClick={() => openCreateModal(slot.value)}
                      >
                        <PlusIcon size={14} /> Log reading
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Report Snapshot Tabs */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Reports Summary</h2>
              <p className="card-subtitle">Compare daily, month-to-date, and last month</p>
            </div>
            <Link to="/reports" className="btn btn-ghost btn-sm">
              Full reports
            </Link>
          </div>

          <div className="tabs" role="tablist" aria-label="Report period">
            <button
              type="button"
              role="tab"
              aria-selected={activeReportTab === 'daily'}
              className={`tab-btn ${activeReportTab === 'daily' ? 'active' : ''}`}
              onClick={() => setActiveReportTab('daily')}
            >
              Daily
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeReportTab === 'mtd'}
              className={`tab-btn ${activeReportTab === 'mtd' ? 'active' : ''}`}
              onClick={() => setActiveReportTab('mtd')}
            >
              Month-to-date
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeReportTab === 'monthly'}
              className={`tab-btn ${activeReportTab === 'monthly' ? 'active' : ''}`}
              onClick={() => setActiveReportTab('monthly')}
            >
              Previous month
            </button>
          </div>

          {activeReport?.range && (
            <p style={{ margin: '0 0 14px', fontSize: '0.83rem', color: 'var(--text-muted)' }}>
              Range:{' '}
              {activeReport.range.start === activeReport.range.end
                ? formatReadableDate(activeReport.range.start)
                : `${formatReadableDate(activeReport.range.start)} – ${formatReadableDate(activeReport.range.end)}`}
            </p>
          )}

          {loading ? (
            <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading report…
            </div>
          ) : activeReport?.hasReadings ? (
            <div className="report-metrics-grid">
              <div className="mini-metric">
                <div className="mini-metric-label">Highest</div>
                <div className="mini-metric-value">
                  {activeReport.highest} <span className="reading-unit">mg/dL</span>
                </div>
              </div>
              <div className="mini-metric">
                <div className="mini-metric-label">Lowest</div>
                <div className="mini-metric-value">
                  {activeReport.lowest} <span className="reading-unit">mg/dL</span>
                </div>
              </div>
              <div className="mini-metric">
                <div className="mini-metric-label">Average</div>
                <div className="mini-metric-value">
                  {formatAverage(activeReport.average)} <span className="reading-unit">mg/dL</span>
                </div>
              </div>
              <div className="mini-metric">
                <div className="mini-metric-label">Total Readings</div>
                <div className="mini-metric-value">{activeReport.count}</div>
              </div>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '20px 10px' }}>
              <div className="empty-icon">
                <DropletIcon size={22} />
              </div>
              <h3>No readings yet</h3>
              <p>Add your first reading for this period to view statistics.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => openCreateModal()}
              >
                <PlusIcon size={15} /> Add first reading
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Recent Readings */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Recent Readings</h2>
            <p className="card-subtitle">Your latest logged blood glucose values</p>
          </div>
          <Link to="/history" className="btn btn-secondary btn-sm">
            View all history
          </Link>
        </div>

        {loading ? (
          <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading readings…
          </div>
        ) : recentReadings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <DropletIcon size={24} />
            </div>
            <h3>No readings recorded yet</h3>
            <p>Start logging your daily glucose readings to build your history and unlock reports.</p>
            <button type="button" className="btn btn-primary" onClick={() => openCreateModal()}>
              <PlusIcon size={16} /> Add your first reading
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time slot</th>
                  <th>Value</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentReadings.map((reading) => {
                  const status = getGlucoseStatus(reading.value);
                  return (
                    <tr key={reading.id}>
                      <td>{formatReadableDate(reading.date)}</td>
                      <td>{reading.slotLabel}</td>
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
                            onClick={() => openEditModal(reading)}
                            aria-label={`Edit reading from ${reading.date}`}
                          >
                            <EditIcon size={16} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-icon-danger"
                            onClick={() => setDeleteTarget(reading)}
                            aria-label={`Delete reading from ${reading.date}`}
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

      <ReadingModal
        open={modalState.open}
        mode={modalState.mode}
        initialReading={modalState.reading}
        defaultDate={selectedDate}
        defaultSlot={modalState.defaultSlot}
        onClose={() => setModalState((prev) => ({ ...prev, open: false, reading: null }))}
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
