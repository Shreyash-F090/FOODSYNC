import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
import { Calculator, Info, Plus, Trash2 } from 'lucide-react';
import { eventService } from '../../services/eventService';
import { preparationService } from '../../services/preparationService';
import { CHART_COLORS, FOOD_CATEGORIES, SERVING_STYLES } from '../../utils/constants';
import {
  calculateAbsoluteError,
  calculateMAE,
  calculatePercentageError,
  calculateRMSE,
} from '../../utils/calculations';
import { feedbackSchema } from '../../utils/validators';
import { formatCurrency, formatNumber, formatPercent, formatQty } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { DemoBanner } from '../../components/common/DemoBanner';
import { Tabs } from '../../components/ui/Tabs';
import { Card } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/forms/FormField';

export function PreparationPage() {
  const [activeTab, setActiveTab] = useState('planner');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [expectedAttendees, setExpectedAttendees] = useState(420);
  const [servingStyle, setServingStyle] = useState('Buffet');
  const [bufferPercent, setBufferPercent] = useState(5);
  const [constraintsNote, setConstraintsNote] = useState('Keep dairy trays chilled; avoid >8% rice over-production.');
  const [menuItems, setMenuItems] = useState([
    { id: 'm-1', name: 'Jeera Rice', category: 'Cooked Grains & Rice', portionGrams: 180 },
    { id: 'm-2', name: 'Dal Tadka', category: 'Prepared Curries & Stews', portionGrams: 140 },
    { id: 'm-3', name: 'Paneer Matar Curry', category: 'Prepared Curries & Stews', portionGrams: 130 },
  ]);
  const [forecastResult, setForecastResult] = useState(null);
  const [editableIngredients, setEditableIngredients] = useState([]);

  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: eventsRes } = useQuery({
    queryKey: ['events'],
    queryFn: () => eventService.getEvents(),
  });
  const { data: evalRes } = useQuery({
    queryKey: ['forecast-evaluations'],
    queryFn: () => preparationService.getEvaluations(),
  });

  const events = eventsRes?.data || [];
  const evaluations = evalRes?.data || [];

  useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      const first = events[0];
      setSelectedEventId(first.id);
      setExpectedAttendees(first.expectedAttendance);
      setServingStyle(first.servingStyle);
      if (first.menu?.length) setMenuItems(first.menu);
    }
  }, [events, selectedEventId]);

  const handleEventChange = (id) => {
    setSelectedEventId(id);
    const evt = events.find((e) => e.id === id);
    if (evt) {
      setExpectedAttendees(evt.expectedAttendance);
      setServingStyle(evt.servingStyle);
      if (evt.menu?.length) setMenuItems(evt.menu);
    }
  };

  const forecastMutation = useMutation({
    mutationFn: (payload) => preparationService.generateForecast(payload),
    onSuccess: (res) => {
      setForecastResult(res.data);
      setEditableIngredients(res.data.ingredientPlan || []);
      toast.success('Demo preparation estimate calculated.');
    },
    onError: (err) => toast.error(err?.message || 'Unable to generate forecast'),
  });

  const handleRunEstimate = (e) => {
    e.preventDefault();
    const evt = events.find((x) => x.id === selectedEventId);
    forecastMutation.mutate({
      eventId: selectedEventId,
      eventType: evt?.type,
      expectedAttendees: Number(expectedAttendees),
      servingStyle,
      menuItems,
      bufferPercent: Number(bufferPercent),
      constraintsNote,
    });
  };

  const addMenuItem = () => {
    setMenuItems((prev) => [
      ...prev,
      { id: `m-${Date.now()}`, name: 'New Dish', category: FOOD_CATEGORIES[0], portionGrams: 120 },
    ]);
  };

  const updateMenuItem = (id, key, value) => {
    setMenuItems((prev) => prev.map((m) => (m.id === id ? { ...m, [key]: value } : m)));
  };

  const removeMenuItem = (id) => {
    setMenuItems((prev) => prev.filter((m) => m.id !== id));
  };

  const updateIngredientRow = (idx, field, val) => {
    setEditableIngredients((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, [field]: Number(val) || 0 };
        next.procurementQty = Math.max(0, Number((next.requiredQty - next.availableInventory).toFixed(1)));
        next.estimatedCost = Math.round(next.requiredQty * next.pricePerUnit);
        return next;
      })
    );
  };

  // Actual Consumption Feedback Form
  const {
    register: registerFb,
    handleSubmit: handleSubmitFb,
    reset: resetFb,
    formState: { errors: fbErrors },
  } = useForm({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      eventId: '',
      actualPreparedKg: 210,
      actualConsumedKg: 192,
      actualLeftoversKg: 18,
      actualAttendance: 390,
      feedback: '',
      notes: '',
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: (payload) => preparationService.submitFeedback(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['forecast-evaluations'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      toast.success(res.message);
      resetFb();
      setActiveTab('evaluation');
    },
    onError: (err) => toast.error(err?.message || 'Failed to save feedback'),
  });

  const mae = calculateMAE(evaluations);
  const rmse = calculateRMSE(evaluations);
  const totalEditedCost = editableIngredients.reduce((s, r) => s + (r.estimatedCost || 0), 0);

  return (
    <div>
      <PageHeader
        title="Predictive Food Preparation Engine"
        description="Plan portion-based preparation quantities, inspect ingredient procurement gaps, log actual consumption, and evaluate forecast accuracy."
        badge={<Badge tone="accent">Demo Deterministic Estimator</Badge>}
      />

      <DemoBanner message="Frontend preparation forecasts use a documented deterministic portion-weight & historical-spread methodology (not live ML). Backend ML services integrate via POST /api/v1/preparation/forecast." />

      <div className="mb-5">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'planner', label: 'Preparation Planner & Forecast' },
            { id: 'feedback', label: 'Actual Consumption Feedback' },
            { id: 'evaluation', label: 'Forecast Evaluation', count: evaluations.length },
          ]}
        />
      </div>

      {activeTab === 'planner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5">
            <Card title="Preparation Inputs" subtitle="Configure event, menu portions, and preparation constraints">
              <form onSubmit={handleRunEstimate} className="space-y-4">
                <FormField label="Source Event">
                  <select
                    value={selectedEventId}
                    onChange={(e) => handleEventChange(e.target.value)}
                    className="input-base"
                  >
                    {events.map((evt) => (
                      <option key={evt.id} value={evt.id}>
                        {evt.name} ({evt.date})
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="grid grid-cols-3 gap-3">
                  <FormField label="Attendees">
                    <input
                      type="number"
                      min={10}
                      value={expectedAttendees}
                      onChange={(e) => setExpectedAttendees(e.target.value)}
                      className="input-base"
                    />
                  </FormField>
                  <FormField label="Serving Style">
                    <select
                      value={servingStyle}
                      onChange={(e) => setServingStyle(e.target.value)}
                      className="input-base"
                    >
                      {SERVING_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </FormField>
                  <FormField label="Buffer (%)">
                    <input
                      type="number"
                      min={0}
                      max={25}
                      value={bufferPercent}
                      onChange={(e) => setBufferPercent(e.target.value)}
                      className="input-base"
                    />
                  </FormField>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-ink-primary">Menu Items & Portion Sizes</label>
                    <button type="button" onClick={addMenuItem} className="btn-ghost text-xs text-primary py-1">
                      <Plus className="h-3.5 w-3.5" /> Add Item
                    </button>
                  </div>
                  <div className="space-y-2">
                    {menuItems.map((item) => (
                      <div key={item.id} className="grid grid-cols-12 gap-2 items-center rounded-lg border border-border p-2 bg-background/50">
                        <input
                          value={item.name}
                          onChange={(e) => updateMenuItem(item.id, 'name', e.target.value)}
                          className="input-base col-span-5 py-1.5 text-xs"
                          placeholder="Dish name"
                        />
                        <select
                          value={item.category}
                          onChange={(e) => updateMenuItem(item.id, 'category', e.target.value)}
                          className="input-base col-span-4 py-1.5 text-xs"
                        >
                          {FOOD_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <input
                          type="number"
                          min={20}
                          value={item.portionGrams}
                          onChange={(e) => updateMenuItem(item.id, 'portionGrams', e.target.value)}
                          className="input-base col-span-2 py-1.5 text-xs"
                          title="Grams per person"
                        />
                        <button
                          type="button"
                          onClick={() => removeMenuItem(item.id)}
                          disabled={menuItems.length <= 1}
                          className="col-span-1 text-ink-secondary hover:text-status-danger disabled:opacity-30 flex justify-center"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <FormField label="Preparation Constraints">
                  <textarea
                    rows={2}
                    value={constraintsNote}
                    onChange={(e) => setConstraintsNote(e.target.value)}
                    className="input-base"
                  />
                </FormField>

                <Button type="submit" loading={forecastMutation.isPending} className="w-full">
                  <Calculator className="h-4 w-4" /> Generate Demo Preparation Estimate
                </Button>
              </form>
            </Card>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {forecastResult ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatCard
                    label="Recommended Preparation"
                    value={formatNumber(forecastResult.recommendedKg)}
                    unit="kg"
                    subtext={`Range: ${forecastResult.minEstimateKg} – ${forecastResult.maxEstimateKg} kg`}
                    tone="primary"
                  />
                  <StatCard
                    label="Recommended Portions"
                    value={forecastResult.recommendedPortions}
                    unit="portions"
                    subtext={`Style factor: ${forecastResult.styleFactor}x`}
                    tone="info"
                  />
                  <StatCard
                    label="Est. Procurement Cost"
                    value={formatCurrency(totalEditedCost)}
                    subtext="Adjustable in table below"
                    tone="accent"
                  />
                </div>

                <Card title="Methodology & Data Adequacy" subtitle="Transparent uncertainty disclosure (Demo Estimate)">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-background p-3 border border-border">
                      <p className="text-ink-secondary">Data Adequacy</p>
                      <p className="font-semibold text-ink-primary mt-0.5">{forecastResult.dataAdequacy}</p>
                    </div>
                    <div className="rounded-lg bg-background p-3 border border-border">
                      <p className="text-ink-secondary">Forecast Methodology</p>
                      <p className="font-semibold text-ink-primary mt-0.5">{forecastResult.methodology}</p>
                    </div>
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-secondary">
                    <Info className="h-3.5 w-3.5 text-primary shrink-0" />
                    Uncertainty band (±{forecastResult.uncertaintyBandPercent}%) reflects documented historical sample count rather than an arbitrary confidence percentage.
                  </p>
                </Card>

                <Card
                  title="Estimated Ingredient Requirements (Editable Demo Table)"
                  subtitle="Modify required quantities or unit prices to inspect procurement cost sensitivity"
                >
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border bg-background/70 text-ink-secondary uppercase text-[10px]">
                          <th className="py-2 px-3">Ingredient</th>
                          <th className="py-2 px-3">Required</th>
                          <th className="py-2 px-3">In Stock</th>
                          <th className="py-2 px-3">To Procure</th>
                          <th className="py-2 px-3">Unit Price</th>
                          <th className="py-2 px-3">Est. Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {editableIngredients.map((row, idx) => (
                          <tr key={row.ingredientId}>
                            <td className="py-2 px-3 font-medium text-ink-primary">{row.name}</td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                step="0.5"
                                value={row.requiredQty}
                                onChange={(e) => updateIngredientRow(idx, 'requiredQty', e.target.value)}
                                className="input-base py-1 px-2 w-20 text-xs"
                              />{' '}
                              {row.unit}
                            </td>
                            <td className="py-2 px-3 text-ink-secondary">{formatQty(row.availableInventory, row.unit)}</td>
                            <td className="py-2 px-3">
                              <Badge tone={row.procurementQty > 0 ? 'warning' : 'success'}>
                                {formatQty(row.procurementQty, row.unit)}
                              </Badge>
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                value={row.pricePerUnit}
                                onChange={(e) => updateIngredientRow(idx, 'pricePerUnit', e.target.value)}
                                className="input-base py-1 px-2 w-20 text-xs"
                              />
                            </td>
                            <td className="py-2 px-3 font-semibold">{formatCurrency(row.estimatedCost)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </>
            ) : (
              <Card title="Preparation Estimate Output">
                <div className="py-12 text-center space-y-2">
                  <Calculator className="h-8 w-8 text-primary/60 mx-auto" />
                  <p className="text-sm font-medium text-ink-primary">Ready to compute preparation plan</p>
                  <p className="text-xs text-ink-secondary max-w-md mx-auto">
                    Select an event, review menu portion weights, and click <strong>Generate Demo Preparation Estimate</strong> to calculate recommended food quantities and ingredient requirements.
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {activeTab === 'feedback' && (
        <Card
          title="Record Actual Consumption Feedback"
          subtitle="Log post-event preparation, consumption, and leftover weights to evaluate forecasting accuracy"
          className="max-w-2xl"
        >
          <form onSubmit={handleSubmitFb((v) => feedbackMutation.mutate(v))} className="space-y-4">
            <FormField label="Event" required error={fbErrors.eventId?.message}>
              <select className="input-base" {...registerFb('eventId')}>
                <option value="">Select an event...</option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.date})
                  </option>
                ))}
              </select>
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Actual Food Prepared (kg)" required error={fbErrors.actualPreparedKg?.message}>
                <input type="number" step="0.1" className="input-base" {...registerFb('actualPreparedKg')} />
              </FormField>
              <FormField label="Actual Food Consumed (kg)" required error={fbErrors.actualConsumedKg?.message}>
                <input type="number" step="0.1" className="input-base" {...registerFb('actualConsumedKg')} />
              </FormField>
              <FormField label="Actual Leftovers (kg)" required error={fbErrors.actualLeftoversKg?.message}>
                <input type="number" step="0.1" className="input-base" {...registerFb('actualLeftoversKg')} />
              </FormField>
              <FormField label="Actual Attendance" required error={fbErrors.actualAttendance?.message}>
                <input type="number" className="input-base" {...registerFb('actualAttendance')} />
              </FormField>
            </div>
            <FormField label="Operational Feedback" required error={fbErrors.feedback?.message}>
              <textarea rows={2} className="input-base" placeholder="Observed turnout variance, dish popularity..." {...registerFb('feedback')} />
            </FormField>
            <FormField label="Additional Notes">
              <textarea rows={2} className="input-base" {...registerFb('notes')} />
            </FormField>
            <Button type="submit" loading={feedbackMutation.isPending}>
              Save Consumption Feedback
            </Button>
          </form>
        </Card>
      )}

      {activeTab === 'evaluation' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Mean Absolute Error (MAE)"
              value={mae != null ? formatNumber(mae, 2) : '—'}
              unit="kg"
              subtext="Predicted vs. actual consumed"
              tone="primary"
            />
            <StatCard
              label="Root Mean Squared Error (RMSE)"
              value={rmse != null ? formatNumber(rmse, 2) : '—'}
              unit="kg"
              subtext="Sensitivity to large deviations"
              tone="info"
            />
            <StatCard
              label="Evaluated Events"
              value={evaluations.length}
              unit="records"
              subtext="Completed post-event audits"
              tone="success"
            />
          </div>

          <Card title="Predicted vs. Actual Consumed Quantities (kg)">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={evaluations.map((e) => ({
                    name: e.eventName.split(' ').slice(0, 2).join(' '),
                    Predicted: e.predictedKg,
                    ActualConsumed: e.actualConsumedKg,
                    ActualPrepared: e.actualPreparedKg,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#68736C' }} />
                  <YAxis unit=" kg" tick={{ fontSize: 11, fill: '#68736C' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Predicted" name="Predicted (kg)" fill={CHART_COLORS.info} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ActualPrepared" name="Actual Prepared (kg)" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ActualConsumed" name="Actual Consumed (kg)" fill={CHART_COLORS.accent} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Historical Forecast Evaluation Ledger">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-background/70 text-ink-secondary uppercase text-[10px]">
                    <th className="py-2.5 px-3">Event</th>
                    <th className="py-2.5 px-3">Predicted</th>
                    <th className="py-2.5 px-3">Actual Consumed</th>
                    <th className="py-2.5 px-3">Actual Leftovers</th>
                    <th className="py-2.5 px-3">Abs. Error</th>
                    <th className="py-2.5 px-3">% Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {evaluations.map((ev) => {
                    const absErr = calculateAbsoluteError(ev.predictedKg, ev.actualConsumedKg);
                    const pctErr = calculatePercentageError(ev.predictedKg, ev.actualConsumedKg);
                    return (
                      <tr key={ev.id}>
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-ink-primary">{ev.eventName}</p>
                          <p className="text-[11px] text-ink-secondary">{ev.feedback}</p>
                        </td>
                        <td className="py-2.5 px-3">{formatQty(ev.predictedKg)}</td>
                        <td className="py-2.5 px-3">{formatQty(ev.actualConsumedKg)}</td>
                        <td className="py-2.5 px-3">{formatQty(ev.actualLeftoversKg)}</td>
                        <td className="py-2.5 px-3 font-semibold">{formatQty(absErr)}</td>
                        <td className="py-2.5 px-3">{formatPercent(pctErr)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
