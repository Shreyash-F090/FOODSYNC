import React from 'react';
import { Info } from 'lucide-react';

export function StatCard({ label, value, unit, subtext, icon: Icon, tone = 'primary', tooltip }) {
  const iconStyles = {
    primary: 'bg-secondary text-primary',
    success: 'bg-status-success/10 text-status-success',
    warning: 'bg-status-warning/10 text-status-warning',
    danger: 'bg-status-danger/10 text-status-danger',
    info: 'bg-status-info/10 text-status-info',
    accent: 'bg-accent/20 text-ink-primary',
  }[tone];

  return (
    <div className="card-surface p-4 flex flex-col justify-between gap-3 hover:border-primary/30 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs font-medium text-ink-secondary truncate">{label}</span>
          {tooltip && (
            <span title={tooltip} className="text-ink-secondary/70 hover:text-primary cursor-help shrink-0">
              <Info className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
        {Icon && (
          <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${iconStyles}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight text-ink-primary">{value}</span>
          {unit && <span className="text-xs font-medium text-ink-secondary">{unit}</span>}
        </div>
        {subtext && <p className="text-xs text-ink-secondary mt-1">{subtext}</p>}
      </div>
    </div>
  );
}
