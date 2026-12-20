import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-card">
        <div className="row-wrap" style={{ marginBottom: 12 }}>
          <div
            className="stat-icon"
            style={{
              background: danger ? '#fef2f2' : '#eff6ff',
              color: danger ? '#dc2626' : '#2563eb',
            }}
          >
            <AlertTriangle size={20} />
          </div>
          <h3 id="modal-title" style={{ fontSize: '1.15rem' }}>
            {title}
          </h3>
        </div>
        <p className="text-secondary text-sm" style={{ marginBottom: 22, lineHeight: 1.6 }}>
          {message}
        </p>
        <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
