import React from 'react';
import { CloseIcon, AlertIcon } from './Icons';

export default function ConfirmDialog({
  open,
  title = 'Delete reading?',
  message = 'This action cannot be undone. Your reports will update automatically.',
  confirmLabel = 'Delete',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="modal-dialog" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <h3 id="confirm-dialog-title" className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'var(--danger-bg)',
                color: 'var(--danger)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AlertIcon size={18} />
            </span>
            {title}
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close confirmation dialog"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <p style={{ margin: '0 0 8px', color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
          {message}
        </p>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? (
              <>
                <span className="spinner-sm" />
                Deleting…
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
