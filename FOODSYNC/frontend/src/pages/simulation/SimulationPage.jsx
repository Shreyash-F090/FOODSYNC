import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FlaskConical, Play, Save, Trash2 } from 'lucide-react';
import { simulationService } from '../../services/simulationService';
import { CHART_COLORS, EVENT_TYPES, SIMULATION_STRATEGIES } from '../../utils/constants';
import { formatDateTime, formatPercent, formatQty } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { DemoBanner } from '../../components/common/DemoBanner';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { FormField } from '../../components/forms/FormField';

const DEFAULT_INPUTS = {
  scenarioName: 'Campus Symposium Policy Comparison',
  eventType: 'College event',
  attendance: 450,
  baseKgPerPerson: 0.52,
  consumptionVariabilityPct: 12,
  surplusAvailabilityPct: 18,
  recipientDemandKg: 58,
  eligibilityRatePct: 82,
  collectionWindowHours: 5,
  transportConstraintKm: 12,
  cancellationRatePct: 6,
  randomSeed: 42,
  selectedStrategy: 'all',
};

export function SimulationPage() {
  const [activeTab, setActiveTab] = useState('lab');
  const [inputs, setInputs] = useState(DEFAULT_INPUTS);
  const [currentRun, setCurrentRun] = useState(null);
  const [compareIds, setCompareIds] = useState([]);

  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: historyRes } = useQuery({
    queryKey: ['simulations'],
    queryFn: () => simulationService.getSavedSimulations(),
  });
  const history = historyRes?.data || [];

  const runMutation = useMutation({
    mutationFn: (payload) => simulationService.runSimulation(payload),
    onSuccess: (res) => {
      setCurrentRun(res.data);
      toast.success('Reproducible mock simulation completed.');
    },
    onError: (err) => toast.error(err?.message || 'Simulation run failed'),
  });

  const saveMutation = useMutation({
    mutationFn: (payload) => simulationService.saveSimulation(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
      toast.success(res.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => simulationService.deleteSimulation(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
      toast.info(res.message);
    },
  });

  const updateInput = (key, val) => {
    setInputs((prev) => ({ ...prev, [key]: val }));
  };

  const handleRun = (e) => {
    e.preventDefault();
    runMutation.mutate({
      ...inputs,
      attendance: Number(inputs.attendance),
      baseKgPerPerson: Number(inputs.baseKgPerPerson),
      consumptionVariabilityPct: Number(inputs.consumptionVariabilityPct),
      surplusAvailabilityPct: Number(inputs.surplusAvailabilityPct),
      recipientDemandKg: Number(inputs.recipientDemandKg),
      eligibilityRatePct: Number(inputs.eligibilityRatePct),
      collectionWindowHours: Number(inputs.collectionWindowHours),
      transportConstraintKm: Number(inputs.transportConstraintKm),
      cancellationRatePct: Number(inputs.cancellationRatePct),
      randomSeed: Number(inputs.randomSeed),
    });
  };

  const exportResults = (runData, formatType = 'json') => {
    const filenameBase = `ifrms-simulation-seed-${runData.inputs.randomSeed}`;
    let blob;
    if (formatType === 'csv') {
      const headers = [
        'Strategy',
        'PredictionErrorKg',
        'AvoidableSurplusKg',
        'EligibleUtilisedPct',
        'FulfilmentRatePct',
        'UnmetDemandKg',
        'CollectionSuccessPct',
        'DistributionRatePct',
        'FulfilmentEquityPct',
        'EstimatedDistanceKm',
      ];
      const rows = runData.results.map((r) => [
        `"${r.strategyName}"`,
        r.predictionErrorKg,
        r.avoidableSurplusKg,
        r.eligibleSurplusUtilisedPct,
        r.allocationFulfilmentRatePct,
        r.unmetDemandKg,
        r.collectionSuccessPct,
        r.distributionRatePct,
        r.fulfilmentEquityPct,
        r.estimatedDistanceKm,
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    } else {
      blob = new Blob([JSON.stringify(runData, null, 2)], { type: 'application/json' });
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenameBase}.${formatType}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported simulation results as ${formatType.toUpperCase()}.`);
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const activeResults = currentRun?.results || history[0]?.results || [];

  return (
    <div>
      <PageHeader
        title="Research Simulation Lab"
        description="Configure reproducible scenarios to compare baseline preparation and redistribution strategies across efficiency, collection, and equity KPIs."
        badge={<Badge tone="accent">Seeded Deterministic Engine (Illustrative)</Badge>}
      />

      <DemoBanner message="Frontend mock simulations execute a deterministic seeded model (Mulberry32 PRNG) so identical parameters + seed always reproduce identical outputs. Clearly labelled as illustrative until linked to the backend simulation engine." />

      <div className="mb-5">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'lab', label: 'Scenario Lab & Comparison' },
            { id: 'history', label: 'Saved Simulation History', count: history.length },
          ]}
        />
      </div>

      {activeTab === 'lab' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Scenario Config Form */}
          <div className="lg:col-span-4">
            <Card title="Scenario Configuration" subtitle="Parameters for reproducible experiment run">
              <form onSubmit={handleRun} className="space-y-3">
                <FormField label="Scenario Label">
                  <input value={inputs.scenarioName} onChange={(e) => updateInput('scenarioName', e.target.value)} className="input-base" />
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Event Type">
                    <select value={inputs.eventType} onChange={(e) => updateInput('eventType', e.target.value)} className="input-base">
                      {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </FormField>
                  <FormField label="Attendance">
                    <input type="number" min={50} max={10000} value={inputs.attendance} onChange={(e) => updateInput('attendance', e.target.value)} className="input-base" />
                  </FormField>
                  <FormField label="Base Food (kg/person)">
                    <input type="number" step="0.02" min={0.2} max={1.5} value={inputs.baseKgPerPerson} onChange={(e) => updateInput('baseKgPerPerson', e.target.value)} className="input-base" />
                  </FormField>
                  <FormField label="Consumption Var. (%)">
                    <input type="number" min={1} max={45} value={inputs.consumptionVariabilityPct} onChange={(e) => updateInput('consumptionVariabilityPct', e.target.value)} className="input-base" />
                  </FormField>
                  <FormField label="Surplus Rate (%)">
                    <input type="number" min={2} max={50} value={inputs.surplusAvailabilityPct} onChange={(e) => updateInput('surplusAvailabilityPct', e.target.value)} className="input-base" />
                  </FormField>
                  <FormField label="Recipient Demand (kg)">
                    <input type="number" min={10} max={2000} value={inputs.recipientDemandKg} onChange={(e) => updateInput('recipientDemandKg', e.target.value)} className="input-base" />
                  </FormField>
                  <FormField label="Eligibility Rate (%)">
                    <input type="number" min={20} max={100} value={inputs.eligibilityRatePct} onChange={(e) => updateInput('eligibilityRatePct', e.target.value)} className="input-base" />
                  </FormField>
                  <FormField label="Collection Window (h)">
                    <input type="number" min={1} max={18} value={inputs.collectionWindowHours} onChange={(e) => updateInput('collectionWindowHours', e.target.value)} className="input-base" />
                  </FormField>
                  <FormField label="Transport Radius (km)">
                    <input type="number" min={2} max={50} value={inputs.transportConstraintKm} onChange={(e) => updateInput('transportConstraintKm', e.target.value)} className="input-base" />
                  </FormField>
                  <FormField label="Cancellation Rate (%)">
                    <input type="number" min={0} max={40} value={inputs.cancellationRatePct} onChange={(e) => updateInput('cancellationRatePct', e.target.value)} className="input-base" />
                  </FormField>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Allocation Strategy">
                    <select value={inputs.selectedStrategy} onChange={(e) => updateInput('selectedStrategy', e.target.value)} className="input-base">
                      <option value="all">Compare All 4 Strategies</option>
                      {SIMULATION_STRATEGIES.map((s) => (
                        <option key={s.id} value={s.id}>{s.shortName}</option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Random Seed">
                    <input type="number" value={inputs.randomSeed} onChange={(e) => updateInput('randomSeed', e.target.value)} className="input-base font-mono" />
                  </FormField>
                </div>

                <Button type="submit" loading={runMutation.isPending} className="w-full">
                  <Play className="h-4 w-4" /> Run Deterministic Simulation
                </Button>
              </form>
            </Card>
          </div>

          {/* Results & Charts */}
          <div className="lg:col-span-8 space-y-5">
            {runMutation.isPending && (
              <div className="card-surface p-5 flex items-center gap-3 text-sm text-primary">
                <FlaskConical className="h-5 w-5 animate-pulse" />
                Evaluating allocation policies with seed #{inputs.randomSeed}...
              </div>
            )}

            <Card
              title={currentRun ? `Simulation Output — ${inputs.scenarioName}` : 'Latest Illustrative Benchmark Output'}
              subtitle={`Seed: ${currentRun?.inputs?.randomSeed ?? history[0]?.inputs?.randomSeed ?? 42} • Illustrative Mock Simulation`}
              action={
                currentRun && (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => exportResults(currentRun, 'csv')}
                    >
                      <Download className="h-3.5 w-3.5" /> CSV
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => exportResults(currentRun, 'json')}
                    >
                      <Download className="h-3.5 w-3.5" /> JSON
                    </Button>
                    <Button
                      size="sm"
                      loading={saveMutation.isPending}
                      onClick={() =>
                        saveMutation.mutate({
                          name: inputs.scenarioName || `Scenario (Seed ${inputs.randomSeed})`,
                          inputs: currentRun.inputs,
                          results: currentRun.results,
                        })
                      }
                    >
                      <Save className="h-3.5 w-3.5" /> Save Run
                    </Button>
                  </div>
                )
              }
            >
              <div className="h-72 mb-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={activeResults.map((r) => ({
                      name: r.shortName || r.strategyName.split(' ').slice(0, 2).join(' '),
                      'Eligible Utilised (%)': r.eligibleSurplusUtilisedPct,
                      'Demand Fulfilment (%)': r.allocationFulfilmentRatePct,
                      'Fulfilment Equity (%)': r.fulfilmentEquityPct,
                      'Distribution Rate (%)': r.distributionRatePct,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E3" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#68736C' }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#68736C' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Eligible Utilised (%)" fill={CHART_COLORS.primary} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Demand Fulfilment (%)" fill={CHART_COLORS.info} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Fulfilment Equity (%)" fill={CHART_COLORS.accent} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Distribution Rate (%)" fill={CHART_COLORS.success} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-background/70 text-[10px] uppercase text-ink-secondary">
                      <th className="py-2.5 px-2.5">Strategy</th>
                      <th className="py-2.5 px-2.5">Pred. Error</th>
                      <th className="py-2.5 px-2.5">Avoidable</th>
                      <th className="py-2.5 px-2.5">Elig. Utilised</th>
                      <th className="py-2.5 px-2.5">Fulfilment</th>
                      <th className="py-2.5 px-2.5">Unmet</th>
                      <th className="py-2.5 px-2.5">Collection</th>
                      <th className="py-2.5 px-2.5">Distribution</th>
                      <th className="py-2.5 px-2.5">Equity</th>
                      <th className="py-2.5 px-2.5">Distance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {activeResults.map((r) => (
                      <tr key={r.strategyId} className={r.strategyId === 'equity_constrained' ? 'bg-secondary/25 font-medium' : ''}>
                        <td className="py-2.5 px-2.5 font-semibold text-ink-primary">{r.strategyName}</td>
                        <td className="py-2.5 px-2.5">{formatQty(r.predictionErrorKg)}</td>
                        <td className="py-2.5 px-2.5">{formatQty(r.avoidableSurplusKg)}</td>
                        <td className="py-2.5 px-2.5">{formatPercent(r.eligibleSurplusUtilisedPct)}</td>
                        <td className="py-2.5 px-2.5">{formatPercent(r.allocationFulfilmentRatePct)}</td>
                        <td className="py-2.5 px-2.5">{formatQty(r.unmetDemandKg)}</td>
                        <td className="py-2.5 px-2.5">{formatPercent(r.collectionSuccessPct)}</td>
                        <td className="py-2.5 px-2.5">{formatPercent(r.distributionRatePct)}</td>
                        <td className="py-2.5 px-2.5 font-semibold text-primary">{formatPercent(r.fulfilmentEquityPct)}</td>
                        <td className="py-2.5 px-2.5">{r.estimatedDistanceKm} km</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          <Card title="Saved Simulation Runs" subtitle="Select up to 3 runs to compare side-by-side or export results">
            <div className="divide-y divide-border">
              {history.map((run) => {
                const proposed = run.results.find((r) => r.strategyId === 'equity_constrained') || run.results[0];
                return (
                  <div key={run.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(run.id)}
                        onChange={() => toggleCompare(run.id)}
                        className="mt-1 rounded border-border text-primary"
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-ink-primary">{run.name}</span>
                          <Badge tone="accent">Seed {run.inputs.randomSeed}</Badge>
                        </div>
                        <p className="text-ink-secondary mt-0.5">
                          {run.inputs.eventType} • Attendance: {run.inputs.attendance} • Demand: {run.inputs.recipientDemandKg} kg • Saved {formatDateTime(run.createdAt)}
                        </p>
                        {proposed && (
                          <p className="text-primary font-medium mt-1">
                            Best Equity: {formatPercent(proposed.fulfilmentEquityPct)} • Fulfilment: {formatPercent(proposed.allocationFulfilmentRatePct)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button size="sm" variant="secondary" onClick={() => { setCurrentRun(run); setActiveTab('lab'); }}>
                        Load
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => exportResults(run, 'csv')}>
                        <Download className="h-3.5 w-3.5" /> CSV
                      </Button>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(run.id)}
                        className="btn-ghost p-1.5 text-status-danger"
                        aria-label="Delete simulation"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {compareIds.length >= 2 && (
            <Card title="Side-by-Side Saved Run Comparison" subtitle="Comparing Proposed Equity-Aware Strategy metrics across selected runs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-background/70 text-[10px] uppercase text-ink-secondary">
                      <th className="py-2 px-3">Run Name</th>
                      <th className="py-2 px-3">Attendance</th>
                      <th className="py-2 px-3">Demand</th>
                      <th className="py-2 px-3">Elig. Rate</th>
                      <th className="py-2 px-3">Fulfilment</th>
                      <th className="py-2 px-3">Equity</th>
                      <th className="py-2 px-3">Distance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {history
                      .filter((h) => compareIds.includes(h.id))
                      .map((run) => {
                        const eq = run.results.find((r) => r.strategyId === 'equity_constrained') || run.results[0];
                        return (
                          <tr key={run.id}>
                            <td className="py-2 px-3 font-semibold">{run.name}</td>
                            <td className="py-2 px-3">{run.inputs.attendance}</td>
                            <td className="py-2 px-3">{run.inputs.recipientDemandKg} kg</td>
                            <td className="py-2 px-3">{run.inputs.eligibilityRatePct}%</td>
                            <td className="py-2 px-3">{formatPercent(eq?.allocationFulfilmentRatePct)}</td>
                            <td className="py-2 px-3 font-semibold text-primary">{formatPercent(eq?.fulfilmentEquityPct)}</td>
                            <td className="py-2 px-3">{eq?.estimatedDistanceKm} km</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
