import React, { useState, useEffect } from 'react';
import api, { getApiErrorMessage } from '../api/client';
import { SLOTS, getTodayDateString } from '../utils/constants';
import { CloseIcon, AlertIcon } from './Icons';

export default function ReadingModal({
  open,
  mode = 'create',
  initialReading = null,
  defaultDate = '',
  defaultSlot = '',
  onClose,
  onSaved,
}) {
  const today = getTodayDateString();

  const [date, setDate] = useState(defaultDate || today);
  const [slot, setSlot] = useState(defaultSlot || 'MORNING');
  const [value, setValue] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (mode === 'edit' && initialReading) {
      setDate(initialReading.date);
      setSlot(initialReading.slot);
      setValue(String(initialReading.value));
    } else {
      setDate(defaultDate || today);
      setSlot(defaultSlot || 'MORNING');
      setValue('');
    }
    setErrors({});
    setServerError('');
  }, [open, mode, initialReading, defaultDate, defaultSlot, today]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const validate = () => {
    const next = {};

    if (!date || !date.trim()) {
      next.date = 'Please select a date.';
    } else if (date > today) {
      next.date = 'Date cannot be in the future.';
    }

    if (!slot || !slot.trim()) {
      next.slot = 'Please select a time slot.';
    }

    const rawValue = String(value).trim();
    if (!rawValue) {
      next.value = 'Please enter a glucose value.';
    } else if (!/^-?\d+$/.test(rawValue)) {
      next.value = 'Value must be a whole number.';
    } else {
      const numeric = Number(rawValue);
      if (numeric < 40 || numeric > 600) {
        next.value = 'Value must be between 40 and 600 mg/dl.';
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        date: date.trim(),
        slot: slot.trim(),
        value: Number(String(value).trim()),
      };

      const res =
        mode === 'edit' && initialReading
          ? await api.put(`/readings/${initialReading.id}`, payload)
          : await api.post('/readings', payload);

      onSaved(res.data.data, res.data.message);
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Could not save reading. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const clearError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h3 id="reading-modal-title" className="modal-title">
            {mode === 'edit' ? 'Edit glucose reading' : 'Add glucose reading'}
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertIcon size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="reading-date">Date</label>
            <input
              id="reading-date"
              type="date"
              max={today}
              className={`form-input ${errors.date ? 'has-error' : ''}`}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                clearError('date');
              }}
            />
            {errors.date && <span className="field-error">{errors.date}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reading-slot">Time slot</label>
            <select
              id="reading-slot"
              className={`form-select ${errors.slot ? 'has-error' : ''}`}
              value={slot}
              onChange={(e) => {
                setSlot(e.target.value);
                clearError('slot');
              }}
            >
              <option value="">Select a time slot</option>
              {SLOTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            {errors.slot && <span className="field-error">{errors.slot}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reading-value">Glucose value</label>
            <div className="input-with-addon">
              <input
                id="reading-value"
                type="text"
                inputMode="numeric"
                className={`form-input ${errors.value ? 'has-error' : ''}`}
                placeholder="e.g. 115"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  clearError('value');
                }}
              />
              <span className="input-addon-right">mg/dL</span>
            </div>
            {errors.value ? (
              <span className="field-error">{errors.value}</span>
            ) : (
              <span className="field-hint">Enter a whole number between 40 and 600 mg/dL.</span>
            )}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner-sm" />
                  Saving…
                </>
              ) : mode === 'edit' ? (
                'Update reading'
              ) : (
                'Save reading'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
