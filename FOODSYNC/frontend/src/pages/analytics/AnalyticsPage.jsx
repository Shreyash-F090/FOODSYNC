import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Info } from 'lucide-react';
import { analyticsService } from '../../services/analyticsService';
import { METRIC_DEFINITIONS } from '../../data/mock/mockAnalytics';
import { CHART_COLORS, EVENT_TYPES, SIMULATION_STRATEGIES } from '../../utils/constants';
import { formatNumber, formatPercent, formatQty } from '../../utils/formatters';
import { PageHeader } from '../../components/common/PageHeader';
import { DemoBanner } from '../../components/common/DemoBanner';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';

export function AnalyticsPage() {
  const [eventTypeFilter, setEventTypeFilter] = useState('ALL');
  const [strategyFilter, setStrategyFilter] = useState('ALL');
  const [orgFilter, setOrgFilter] = useState('ALL');
  const [selectedSimId, setSelectedSimId] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => analyticsService.getDashboardOverview(),
  });

  const overview = data?.data;

  const filteredEvaluations = useMemo(() => {
    if (!overview) return [];
    return overview.evaluations.filter(
      (ev) => eventTypeFilter === 'ALL' || ev.eventType === eventTypeFilter
    );
  }, [overview, eventTypeFilter]);

  if (isLoading || !overview) return <LoadingSkeleton cards={6} rows={5} />;

  const s = overview.summary;
  const activeSim =
    overview.simulations.find((sim) => sim.id === selectedSimId) || overview.simulations[0];
  const strategyRows = (activeSim?.results || []).filter(
    (r) => strategyFilter === 'ALL' || r.strategyId === strategyFilter
  );

  // Strictly separated stage quantities — never merged or conflated
  const stageSeparationData = [
    { stage: 'Est. Avoidable', kg: s.avoidableSurplusKg, color: CHART_COLORS.muted },
    { stage: 'Actual Leftovers', kg: s.actualLeftoversKg, color: CHART_COLORS.info },
    { stage: 'Reported Surplus', kg: s.reportedSurplusKg, color: CHART_COLORS.warning },
    { stage: 'Verified Eligible', kg: s.verifiedEligibleKg, color: CHART_COLORS.success },
    { stage: 'Allocated', kg: s.foodAllocatedKg, color: CHART_COLORS.primary },
    { stage: 'Collected', kg: s.foodCollectedKg, color: '#3E6B56' },
    { stage: 'Distributed', kg: s.foodDistributedKg, color: CHART_COLORS.accent },
  ];

  return (
    <div>
      <PageHeader
        title="Research Analytics Dashboard"
        description="Methodologically separated forecasting, surplus verification, redistribution efficiency, and equity analytics."
        badge={<Badge tone="accent">Illustrative Demo Analytics</Badge>}
      />

      <DemoBanner message="Metrics shown represent illustrative synthetic demo data. Stage quantities (avoidable surplus, leftovers, reported, verified eligible, allocated, collected, distributed) are reported independently without unsupported environmental claims." />

      {/* Research Filters */}
      <div className="card-surface p-4 mb-6 flex flex-wrap items-center gap-3">
        <select value={eventTypeFilter} onChange={(e) => setEventTypeFilter(e.target.value)} className="input-base py-1.5 w-auto text-xs">
          <option value="ALL">All Event Types</option>
          {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={strategyFilter} onChange={(e) => setStrategyFilter(e.target.value)} className="input-base py-1.5 w-auto text-xs">
          <option value="ALL">All Allocation Strategies</option>
          {SIMULATION_STRATEGIES.map((st) => <option key={st.id} value={st.id}>{st.shortName}</option>)}
        </select>
        <select value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)} className="input-base py-1.5 w-auto text-xs">
          <option value="ALL">All Organisations</option>
          {(overview.organisations || []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        {overview.simulations?.length > 0 && (
          <select value={selectedSimId || activeSim?.id} onChange={(e) => setSelectedSimId(e.target.value)} className="input-base py-1.5 w-auto text-xs">
            {overview.simulations.map((sim) => (
              <option key={sim.id} value={sim.id}>Simulation: {sim.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* Research KPI Cards with Explicit Metric Tooltips */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Forecast MAE"
          value={s.mae != null ? formatNumber(s.mae, 2) : '—'}
          unit="kg"
          subtext={`RMSE: ${s.rmse != null ? formatNumber(s.rmse, 2) : '—'} kg`}
          tooltip={METRIC_DEFINITIONS.mae}
          tone="primary"
        />
        <StatCard
          label="Eligible Surplus Utilised"
          value={formatPercent(s.eligibleUtilisationPct)}
          subtext={`${formatQty(s.foodAllocatedKg)} of ${formatQty(s.verifiedEligibleKg)}`}
          tooltip={METRIC_DEFINITIONS.eligibleUtilisation}
          tone="success"
        />
        <StatCard
          label="Demand Fulfilment Rate"
          value={formatPercent(s.demandFulfilmentPct)}
          subtext={`Unmet demand: ${formatQty(s.pendingDemandKg)}`}
          tooltip={METRIC_DEFINITIONS.demandFulfilment}
          tone="info"
        />
        <StatCard
          label="Recipient Fulfilment Equity"
          value={formatPercent(s.fulfilmentEquityPct)}
          subtext={`Collection: ${formatPercent(s.collectionSuccessPct)} • Dist: ${formatPercent(s.distributionRatePct)}`}
          tooltip={METRIC_DEFINITIONS.fulfilmentEquity}
          tone="accent"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <Card
          title="Stage-Separated Food Mass Accounting (kg)"
          subtitle="Distinct research quantities — never merged across lifecycle definitions"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageSeparationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E3" />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#68736C' }} interval={0} angle={-15} textAnchor="end" height={50} />
                <YAxis unit=" kg" tick={{ fontSize: 11, fill: '#68736C' }} />
                <Tooltip formatter={(v) => `${v} kg`} />
                <Bar dataKey="kg" radius={[4, 4, 0, 0]}>
                  {stageSeparationData.map((entry) => (
                    <Cell key={entry.stage} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Preparation vs. Actual Consumption Variance"
          subtitle={`Filtered evaluations (${filteredEvaluations.length} events)`}
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={filteredEvaluations.map((e) => ({
                  name: e.eventName.split(' ').slice(0, 2).join(' '),
                  Prepared: e.actualPreparedKg,
                  Consumed: e.actualConsumedKg,
                  Leftovers: e.actualLeftoversKg,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E3" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#68736C' }} />
                <YAxis unit=" kg" tick={{ fontSize: 11, fill: '#68736C' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Prepared" fill={CHART_COLORS.primary} radius={[3, 3, 0, 0]} />
                <Bar dataKey="Consumed" fill={CHART_COLORS.success} radius={[3, 3, 0, 0]} />
                <Bar dataKey="Leftovers" fill={CHART_COLORS.warning} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Strategy Comparison Table */}
      <Card
        title="Allocation Strategy Comparative Matrix"
        subtitle={`Source: ${activeSim?.name || 'Illustrative Simulation Run'}`}
        className="mb-6"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border bg-background/70 text-[10px] uppercase text-ink-secondary">
                <th className="py-2.5 px-3">Strategy</th>
                <th className="py-2.5 px-3">Eligible Utilised</th>
                <th className="py-2.5 px-3">Demand Fulfilment</th>
                <th className="py-2.5 px-3">Unmet Demand</th>
                <th className="py-2.5 px-3">Collection Success</th>
                <th className="py-2.5 px-3">Distribution Rate</th>
                <th className="py-2.5 px-3">Fulfilment Equity</th>
                <th className="py-2.5 px-3">Est. Distance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {strategyRows.map((row) => (
                <tr key={row.strategyId}>
                  <td className="py-2.5 px-3 font-semibold text-ink-primary">{row.strategyName}</td>
                  <td className="py-2.5 px-3">{formatPercent(row.eligibleSurplusUtilisedPct)}</td>
                  <td className="py-2.5 px-3">{formatPercent(row.allocationFulfilmentRatePct)}</td>
                  <td className="py-2.5 px-3">{formatQty(row.unmetDemandKg)}</td>
                  <td className="py-2.5 px-3">{formatPercent(row.collectionSuccessPct)}</td>
                  <td className="py-2.5 px-3">{formatPercent(row.distributionRatePct)}</td>
                  <td className="py-2.5 px-3 font-semibold text-primary">{formatPercent(row.fulfilmentEquityPct)}</td>
                  <td className="py-2.5 px-3">{row.estimatedDistanceKm} km</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Metric Definitions Glossary */}
      <Card title="Research Metric Definitions" subtitle="Hover any KPI icon or consult definitions below">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {Object.entries(METRIC_DEFINITIONS).map(([key, def]) => (
            <div key={key} className="rounded-lg border border-border bg-background/60 p-3 flex items-start gap-2">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-ink-primary">{def}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
