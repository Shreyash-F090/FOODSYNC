import React from 'react';

export function FormField({ label, error, hint, required, children, className = '' }) {
  return (
    <div className={`space-y-1 ${className}`}>
      {label && (
        <label className="block text-xs font-medium text-ink-primary">
          {label}
          {required && <span className="text-status-danger ml-0.5">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[11px] text-ink-secondary">{hint}</p>}
      {error && <p className="text-xs text-status-danger">{error}</p>}
    </div>
  );
}
