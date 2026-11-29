import React from 'react';
import { FlaskConical } from 'lucide-react';
import appConfig from '../../config/appConfig';

export function DemoBanner({ message }) {
  if (!appConfig.isMockMode) return null;
  return (
    <div className="mb-5 flex items-start sm:items-center gap-2.5 rounded-xl border border-accent/40 bg-accent/10 px-4 py-2.5 text-xs text-ink-primary">
      <FlaskConical className="h-4 w-4 text-status-warning shrink-0 mt-0.5 sm:mt-0" />
      <p>
        <span className="font-semibold">Demo Mode (Synthetic Data): </span>
        {message ||
          'Operating on local mock services with deterministic calculations. Switch VITE_APP_MODE=api to connect to the external REST backend.'}
      </p>
    </div>
  );
}
