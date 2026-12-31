import React, { useState, useEffect, useCallback } from 'react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ReadingModal from '../components/ReadingModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { buildReadingsCsv, downloadCsv, slugifyFilenamePart } from '../utils/exportReport';
import {
  SLOTS,
  getTodayDateString,
  formatReadableDate,
  getGlucoseStatus,
} from '../utils/constants';
import { PlusIcon, EditIcon, TrashIcon, DropletIcon, AlertIcon, DownloadIcon } from '../components/Icons';

const PAGE_LIMIT = 12;

export default function HistoryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const today = getTodayDateString();

  const [readings, setReadings] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });
  const [filterDate, setFilterDate] = useState('');
  const [filterSlot, setFilterSlot] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalState, setModalState] = useState({
    open: false,
    mode: 'create',
    reading: null,
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const fetchReadings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(PAGE_LIMIT));
      if (filterDate) params.set('date', filterDate);
      if (filterSlot) params.set('slot', filterSlot);

      const res = await api.get(`/readings?${params.toString()}`);
      setReadings(res.data.data || []);
      if (res.data.meta) {
        setMeta(res.data.meta);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load reading history.'));
    } finally {
      setLoading(false);
    }
  }, [page, filterDate, filterSlot]);

  useEffect(() => {
    fetchReadings();
  }, [fetchReadings]);

  const handleClearFilters = () => {
    setFilterDate('');
    setFilterSlot('');
    setPage(1);
  };

  const handleSaved = (_, message) => {
    setModalState({ open: false, mode: 'create', reading: null });
    showToast(message || 'Reading saved successfully.');
    fetchReadings();
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/readings/${deleteTarget.id}`);
      showToast('Reading deleted successfully.');
      setDeleteTarget(null);
      if (readings.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        fetchReadings();
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete reading.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(filterDate || filterSlot);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (filterDate) params.set('date', filterDate);
      if (filterSlot) params.set('slot', filterSlot);
      const query = params.toString();
      const res = await api.get(query ? `/readings?${query}` : '/readings');
      const allReadings = res.data.data || [];
      if (allReadings.length === 0) {
        showToast('No readings available to export.', 'error');
        return;
      }
      const csv = buildReadingsCsv(allReadings);
      const ownerSlug = slugifyFilenamePart(user?.name || 'user');
      const dateSuffix = filterDate || today;
      downloadCsv(`sweety-${ownerSlug}-history-${dateSuffix}.csv`, csv);
      showToast(`Exported ${allReadings.length} reading(s) as CSV.`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not export readings.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reading History</h1>
          <p className="page-subtitle">Browse, filter, edit, or delete all of your glucose readings.</p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCsv}
            disabled={exporting || loading || meta.total === 0}
          >
            <DownloadIcon size={17} />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModalState({ open: true, mode: 'create', reading: null })}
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

      <section className="card">
        <div className="filters-bar">
          <div className="form-group">
            <label className="form-label" htmlFor="filter-date">Filter by date</label>
            <input
              id="filter-date"
              type="date"
              max={today}
              className="form-input"
              value={filterDate}
              onChange={(e) => {
                setFilterDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="filter-slot">Filter by time slot</label>
            <select
              id="filter-slot"
              className="form-select"
              value={filterSlot}
              onChange={(e) => {
                setFilterSlot(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All slots</option>
              {SLOTS.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleClearFilters}
            >
              Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading readings…
          </div>
        ) : readings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <DropletIcon size={24} />
            </div>
            <h3>{hasFilters ? 'No matching readings found' : 'No readings recorded yet'}</h3>
            <p>
              {hasFilters
                ? 'Try clearing your date or time slot filter to see more readings.'
                : 'Add your first blood glucose reading to begin building your history.'}
            </p>
            {hasFilters ? (
              <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setModalState({ open: true, mode: 'create', reading: null })}
              >
                <PlusIcon size={16} /> Add first reading
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time slot</th>
                    <th>Glucose value</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.map((reading) => {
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
                              onClick={() =>
                                setModalState({ open: true, mode: 'edit', reading })
                              }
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

            <div className="pagination">
              <span>
                Showing {(meta.page - 1) * meta.limit + 1}&ndash;
                {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} reading(s)
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span style={{ fontWeight: 600 }}>
                  Page {meta.page} of {meta.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <ReadingModal
        open={modalState.open}
        mode={modalState.mode}
        initialReading={modalState.reading}
        defaultDate={filterDate || today}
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
