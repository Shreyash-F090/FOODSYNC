import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../ui/Button';

export function ErrorState({ message = 'Unable to load data.', onRetry }) {
  return (
    <div className="card-surface p-8 flex flex-col items-center text-center">
      <AlertTriangle className="h-8 w-8 text-status-danger mb-2" />
      <h4 className="text-sm font-semibold text-ink-primary">Something went wrong</h4>
      <p className="text-xs text-ink-secondary mt-1 max-w-md">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}
