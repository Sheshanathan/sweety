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
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import GlucoseChartTooltip from '../components/GlucoseChartTooltip';
import {
  buildReportCsv,
  buildReportFilename,
  downloadCsv,
  printReportPdf,
} from '../utils/exportReport';
import {
  getTodayDateString,
  formatReadableDate,
  formatShortAxisDate,
  formatAverage,
  getGlucoseStatus,
} from '../utils/constants';
import {
  CalendarIcon,
  PlusIcon,
  TrashIcon,
  DropletIcon,
  AlertIcon,
  DownloadIcon,
  PrinterIcon,
} from '../components/Icons';

function ReportSummaryBox({ title, report, onExportCsv, onExportPdf }) {
  const rangeText = report?.range
    ? report.range.start === report.range.end
      ? formatReadableDate(report.range.start)
      : `${formatReadableDate(report.range.start)} – ${formatReadableDate(report.range.end)}`
    : '';

  return (
    <div className="report-summary-card">
      <div>
        <h3 className="card-title">{title}</h3>
        {rangeText && (
          <p style={{ margin: '4px 0 0', fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>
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
              aria-label={`Export patient ${title} report as CSV`}
            >
              <DownloadIcon size={14} /> CSV
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onExportPdf}
              aria-label={`Save patient ${title} report as PDF`}
            >
              <PrinterIcon size={14} /> PDF
            </button>
          </div>
        </>
      ) : (
        <p style={{ margin: 0, fontSize: '0.87rem', color: 'var(--text-muted)' }}>
          No readings recorded for this period yet.
        </p>
      )}
    </div>
  );
}

export default function DoctorPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const today = getTodayDateString();

  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedDate, setSelectedDate] = useState(today);
  const [patientEmail, setPatientEmail] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState('');

  const [dailyReport, setDailyReport] = useState(null);
  const [mtdReport, setMtdReport] = useState(null);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingReports, setLoadingReports] = useState(false);
  const [error, setError] = useState('');

  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const fetchPatients = useCallback(async () => {
    setLoadingPatients(true);
    setError('');
    try {
      const res = await api.get('/doctor/patients');
      const list = res.data.data || [];
      setPatients(list);
      setSelectedPatientId((prev) => {
        if (prev && list.some((p) => p.id === prev)) return prev;
        return list[0]?.id || '';
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load assigned patients.'));
    } finally {
      setLoadingPatients(false);
    }
  }, []);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const fetchPatientReports = useCallback(async (patientId, date) => {
    if (!patientId) {
      setDailyReport(null);
      setMtdReport(null);
      setMonthlyReport(null);
      return;
    }

    setLoadingReports(true);
    setError('');
    try {
      const [dailyRes, mtdRes, monthlyRes] = await Promise.all([
        api.get(`/doctor/patients/${patientId}/reports/daily?date=${date}`),
        api.get(`/doctor/patients/${patientId}/reports/month-to-date?date=${date}`),
        api.get(`/doctor/patients/${patientId}/reports/monthly?date=${date}`),
      ]);
      setDailyReport(dailyRes.data.data.report);
      setMtdReport(mtdRes.data.data.report);
      setMonthlyReport(monthlyRes.data.data.report);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load patient reports.'));
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    fetchPatientReports(selectedPatientId, selectedDate);
  }, [selectedPatientId, selectedDate, fetchPatientReports]);

  const handleAssignPatient = async (e) => {
    e.preventDefault();
    setAssignError('');
    const trimmed = patientEmail.trim();
    if (!trimmed) {
      setAssignError('Please enter a patient email address.');
      return;
    }

    setAssigning(true);
    try {
      const res = await api.post('/doctor/patients', { email: trimmed });
      const created = res.data.data;
      setPatientEmail('');
      showToast(`Assigned ${created.name} to your patient list.`);
      await fetchPatients();
      setSelectedPatientId(created.id);
    } catch (err) {
      setAssignError(getApiErrorMessage(err, 'Could not assign patient.'));
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveConfirm = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await api.delete(`/doctor/patients/${removeTarget.id}`);
      showToast(`Removed ${removeTarget.name} from your list.`);
      setRemoveTarget(null);
      await fetchPatients();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not remove patient.'), 'error');
    } finally {
      setRemoving(false);
    }
  };

  const selectedPatient = patients.find((p) => p.id === selectedPatientId) || null;
  const chartSeries = monthlyReport?.dailySeries || [];

  const handleExportCsv = (title, report) => {
    if (!selectedPatient || !report?.hasReadings) return;
    const csv = buildReportCsv({
      title,
      ownerName: selectedPatient.name,
      ownerEmail: selectedPatient.email,
      report,
    });
    const filename = buildReportFilename({
      report,
      ownerName: selectedPatient.name,
      extension: 'csv',
    });
    downloadCsv(filename, csv);
    showToast(`Exported ${selectedPatient.name}'s ${title} as CSV.`);
  };

  const handleExportPdf = (title, report) => {
    if (!selectedPatient || !report?.hasReadings) return;
    printReportPdf({
      title,
      ownerName: selectedPatient.name,
      ownerEmail: selectedPatient.email,
      report,
    });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Patients</h1>
          <p className="page-subtitle">
            Welcome, {user?.name}. Review glucose reports for your assigned patients.
          </p>
        </div>

        <label className="date-control" aria-label="Select report date">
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
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertIcon size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="doctor-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Assigned Patients</h2>
              <p className="card-subtitle">Assign a patient using their account email</p>
            </div>
          </div>

          <form onSubmit={handleAssignPatient} className="assign-form" noValidate>
            <input
              type="email"
              className={`form-input ${assignError ? 'has-error' : ''}`}
              placeholder="patient@example.com"
              value={patientEmail}
              onChange={(e) => {
                setPatientEmail(e.target.value);
                if (assignError) setAssignError('');
              }}
              aria-label="Patient email address"
            />
            <button type="submit" className="btn btn-primary" disabled={assigning}>
              <PlusIcon size={16} />
              {assigning ? 'Adding…' : 'Assign'}
            </button>
          </form>
          {assignError && <div className="field-error" style={{ marginBottom: 12 }}>{assignError}</div>}

          {loadingPatients ? (
            <div style={{ padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Loading patients…
            </div>
          ) : patients.length === 0 ? (
            <div className="empty-state" style={{ padding: '20px 8px' }}>
              <div className="empty-icon">
                <DropletIcon size={20} />
              </div>
              <h3>No assigned patients</h3>
              <p>Enter a patient email above (for example, demo@sweety.com) to view their reports.</p>
            </div>
          ) : (
            <div className="reading-list-compact">
              {patients.map((patient) => {
                const isSelected = patient.id === selectedPatientId;
                return (
                  <div
                    key={patient.id}
                    role="button"
                    tabIndex={0}
                    className={`reading-row-card ${isSelected ? 'selected' : ''}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedPatientId(patient.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedPatientId(patient.id);
                      }
                    }}
                  >
                    <div className="reading-row-left">
                      <span className="reading-row-slot">{patient.name}</span>
                      <span className="reading-row-date">{patient.email}</span>
                      <span className="reading-row-date">
                        Today: {patient.todayCount}/4 readings
                        {patient.todayAverage !== null ? ` · Avg ${formatAverage(patient.todayAverage)} mg/dL` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-icon-danger"
                      aria-label={`Remove ${patient.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRemoveTarget(patient);
                      }}
                    >
                      <TrashIcon size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card">
          {!selectedPatient ? (
            <div className="empty-state">
              <div className="empty-icon">
                <DropletIcon size={22} />
              </div>
              <h3>Select a patient</h3>
              <p>Choose an assigned patient from the list to inspect their daily and monthly reports.</p>
            </div>
          ) : loadingReports ? (
            <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading reports for {selectedPatient.name}…
            </div>
          ) : (
            <>
              <div className="card-header">
                <div>
                  <h2 className="card-title">{selectedPatient.name}&apos;s Reports</h2>
                  <p className="card-subtitle">
                    Read-only view · {selectedPatient.email} · Reference date {formatReadableDate(selectedDate)}
                  </p>
                </div>
              </div>

              <div className="reports-grid-compact">
                <ReportSummaryBox
                  title="Daily"
                  report={dailyReport}
                  onExportCsv={() => handleExportCsv('Daily Report', dailyReport)}
                  onExportPdf={() => handleExportPdf('Daily Report', dailyReport)}
                />
                <ReportSummaryBox
                  title="Month-to-Date"
                  report={mtdReport}
                  onExportCsv={() => handleExportCsv('Month-to-Date Report', mtdReport)}
                  onExportPdf={() => handleExportPdf('Month-to-Date Report', mtdReport)}
                />
                <ReportSummaryBox
                  title="Previous Month"
                  report={monthlyReport}
                  onExportCsv={() => handleExportCsv('Monthly Report', monthlyReport)}
                  onExportPdf={() => handleExportPdf('Monthly Report', monthlyReport)}
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <h3 className="card-title" style={{ marginBottom: 6 }}>Previous Month Trend</h3>
                {chartSeries.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    No monthly trend data recorded yet.
                  </p>
                ) : (
                  <div className="chart-container" style={{ height: 220 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartSeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="doctorBlueGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#004aad" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#004aad" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#dbe5f3" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatShortAxisDate}
                          tick={{ fontSize: 12, fill: '#627898' }}
                          axisLine={{ stroke: '#c0d1e8' }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={['dataMin - 15', 'dataMax + 15']}
                          tick={{ fontSize: 12, fill: '#627898' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<GlucoseChartTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="average"
                          stroke="#004aad"
                          strokeWidth={2.5}
                          fill="url(#doctorBlueGradient)"
                          dot={{ r: 3.5, fill: '#004aad', stroke: '#ffffff', strokeWidth: 2 }}
                          activeDot={{ r: 5.5, fill: '#003a88', stroke: '#ffffff', strokeWidth: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <h3 className="card-title" style={{ marginBottom: 10 }}>
                Daily Readings ({formatReadableDate(selectedDate)})
              </h3>
              {!dailyReport?.readings || dailyReport.readings.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  No readings recorded on {formatReadableDate(selectedDate)}.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Time slot</th>
                        <th>Value</th>
                        <th>Status</th>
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
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove patient assignment?"
        message={
          removeTarget
            ? `Remove ${removeTarget.name} (${removeTarget.email}) from your assigned patient list? Their readings will not be deleted.`
            : ''
        }
        confirmLabel="Remove"
        loading={removing}
        onConfirm={handleRemoveConfirm}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
