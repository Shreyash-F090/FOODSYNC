import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Info, MapPin, ShieldCheck, SlidersHorizontal, XCircle } from 'lucide-react';
import { allocationService } from '../../services/allocationService';
import { surplusService } from '../../services/surplusService';
import { demandService } from '../../services/demandService';
import { formatDateTime, formatQty } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { DemoBanner } from '../../components/common/DemoBanner';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { EmptyState } from '../../components/feedback/EmptyState';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';

const HARD_CONSTRAINTS = [
  'Only Verified Eligible surplus can be allocated',
  'Quantity cannot exceed remaining verified inventory',
  'Quantity cannot exceed recipient unmet demand',
  'Dietary classifications must be compatible',
  'Declared allergen restrictions strictly respected',
  'Collection deadline must remain feasible',
  'Recipient storage capacity cannot be exceeded',
  'Cancelled, expired, or ineligible batches excluded',
];

export function AllocationPage() {
  const [activeTab, setActiveTab] = useState('recommendations');
  const [editedQtyMap, setEditedQtyMap] = useState({});
  const [dismissedIds, setDismissedIds] = useState([]);

  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: recRes, isLoading: recLoading } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => allocationService.getRecommendations(),
  });
  const { data: allocRes } = useQuery({
    queryKey: ['allocations'],
    queryFn: () => allocationService.getAllocations(),
  });
  const { data: surplusRes } = useQuery({
    queryKey: ['surplus'],
    queryFn: () => surplusService.getSurplusReports(),
  });
  const { data: demandRes } = useQuery({
    queryKey: ['demands'],
    queryFn: () => demandService.getDemands(),
  });

  const confirmMutation = useMutation({
    mutationFn: (payload) => allocationService.createAllocation(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      queryClient.invalidateQueries({ queryKey: ['allocations'] });
      queryClient.invalidateQueries({ queryKey: ['surplus'] });
      queryClient.invalidateQueries({ queryKey: ['demands'] });
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      queryClient.invalidateQueries({ queryKey: ['distributions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success(res.message);
    },
    onError: (err) => toast.error(err?.message || 'Allocation constraint check failed'),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => allocationService.cancelAllocation(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      queryClient.invalidateQueries({ queryKey: ['allocations'] });
      queryClient.invalidateQueries({ queryKey: ['surplus'] });
      queryClient.invalidateQueries({ queryKey: ['demands'] });
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      toast.info(res.message);
    },
    onError: (err) => toast.error(err?.message || 'Cannot cancel allocation'),
  });

  const recommendations = (recRes?.data || []).filter((r) => !dismissedIds.includes(r.id));
  const allocations = allocRes?.data || [];
  const eligibleSurplus = (surplusRes?.data || []).filter(
    (s) => (s.status === 'Verified Eligible' || s.status === 'Partially Allocated') && s.remainingQty > 0
  );
  const activeDemands = (demandRes?.data || []).filter(
    (d) => ['Active', 'Partially Fulfilled', 'Submitted'].includes(d.status)
  );

  if (recLoading) return <LoadingSkeleton rows={6} />;

  return (
    <div>
      <PageHeader
        title="Intelligent Redistribution Engine"
        description="Constrained, explainable matching between Verified Eligible surplus inventory and active recipient demands."
        badge={<Badge tone="accent">Explainable Constrained Matching</Badge>}
      />

      <DemoBanner message="Recommendations in Mock Mode use a documented weighted heuristic (40% Urgency, 30% Unmet Equity, 15% Quantity Fit, 15% Distance). In API Mode, server-side optimization enforces all constraints authoritatively." />

      {/* Explicit Allocation Constraints Banner */}
      <Card
        title="Enforced Redistribution Constraints"
        subtitle="Frontend previews constraints transparently; backend independently enforces all rules on submission"
        className="mb-5"
        bodyClassName="p-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {HARD_CONSTRAINTS.map((c) => (
            <div key={c} className="flex items-center gap-1.5 text-xs text-ink-primary bg-background rounded-lg px-2.5 py-2 border border-border">
              <ShieldCheck className="h-3.5 w-3.5 text-status-success shrink-0" />
              <span>{c}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="mb-5">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'recommendations', label: 'Allocation Recommendations', count: recommendations.length },
            { id: 'inventory', label: 'Eligible Supply & Active Demand', count: eligibleSurplus.length + activeDemands.length },
            { id: 'history', label: 'Allocation History', count: allocations.length },
          ]}
        />
      </div>

      {activeTab === 'recommendations' && (
        recommendations.length === 0 ? (
          <Card>
            <EmptyState
              title="No feasible allocation matches right now"
              description="Approve pending surplus in Verification or add active recipient demands to generate compatible matches."
            />
          </Card>
        ) : (
          <div className="space-y-4">
            {recommendations.map((rec) => {
              const qtyValue = editedQtyMap[rec.id] ?? rec.recommendedQty;
              const maxAllowed = Math.min(rec.availableQty, rec.unmetDemandQty, rec.recipientCapacityKg || rec.unmetDemandQty);
              const qtyInvalid = Number(qtyValue) <= 0 || Number(qtyValue) > maxAllowed;

              return (
                <div key={rec.id} className="card-surface p-5">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-ink-primary">{rec.foodItem}</h3>
                        <Badge>{rec.urgency} Urgency</Badge>
                        <Badge tone="accent" title="Transparent weighted heuristic demo score">
                          Demo Score: {rec.demoScore}/100
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-secondary">
                        <strong>Donor:</strong> {rec.donorName} &rarr; <strong>Recipient:</strong> {rec.recipientName}
                      </p>

                      <div className="flex flex-wrap gap-4 text-xs text-ink-secondary pt-1">
                        <span>Available: <strong className="text-ink-primary">{formatQty(rec.availableQty, rec.unit)}</strong></span>
                        <span>Unmet Demand: <strong className="text-ink-primary">{formatQty(rec.unmetDemandQty, rec.unit)}</strong></span>
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-primary" /> ~{rec.estimatedDistanceKm} km</span>
                        <span>Deadline: <strong className="text-ink-primary">{formatDateTime(rec.deadline)}</strong></span>
                      </div>

                      <div className="mt-3 rounded-lg bg-secondary/30 border border-primary/15 p-3">
                        <p className="text-[11px] font-semibold text-primary flex items-center gap-1 mb-1">
                          <Info className="h-3.5 w-3.5" /> Transparent Allocation Explanation
                        </p>
                        <ul className="list-disc list-inside space-y-0.5 text-xs text-ink-primary">
                          {rec.explanations.map((ex, i) => <li key={i}>{ex}</li>)}
                        </ul>
                      </div>
                    </div>

                    <div className="lg:w-64 shrink-0 rounded-xl border border-border bg-background/60 p-4 space-y-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-ink-primary mb-1 flex items-center gap-1">
                          <SlidersHorizontal className="h-3 w-3" /> Allocation Quantity ({rec.unit})
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min={0.5}
                          max={maxAllowed}
                          value={qtyValue}
                          onChange={(e) => setEditedQtyMap((prev) => ({ ...prev, [rec.id]: e.target.value }))}
                          className="input-base py-1.5 text-sm font-semibold"
                        />
                        <p className="text-[11px] text-ink-secondary mt-1">
                          Constraint limit: max {formatQty(maxAllowed, rec.unit)}
                        </p>
                        {qtyInvalid && (
                          <p className="text-[11px] text-status-danger mt-0.5">
                            Must be between 0.5 and {maxAllowed} {rec.unit}.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        <Button
                          size="sm"
                          disabled={qtyInvalid}
                          loading={confirmMutation.isPending}
                          onClick={() =>
                            confirmMutation.mutate({
                              surplusId: rec.surplusId,
                              demandId: rec.demandId,
                              quantityKg: Number(qtyValue),
                              demoScore: rec.demoScore,
                              explanations: rec.explanations,
                            })
                          }
                        >
                          <CheckCircle2 className="h-4 w-4" /> Confirm Allocation
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setDismissedIds((prev) => [...prev, rec.id]);
                            toast.info('Recommendation dismissed for this session.');
                          }}
                        >
                          <XCircle className="h-4 w-4" /> Reject Recommendation
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {activeTab === 'inventory' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card title="Verified Eligible Surplus Inventory" subtitle={`${eligibleSurplus.length} allocatable batch(es)`}>
            <ul className="divide-y divide-border text-xs">
              {eligibleSurplus.map((s) => (
                <li key={s.id} className="py-3 flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink-primary">{s.foodItem}</p>
                    <p className="text-ink-secondary">{s.dietaryClassification} • Allergens: {s.declaredAllergens}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-status-success">{formatQty(s.remainingQty, s.unit)} avail.</p>
                    <Badge>{s.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Active Recipient Demands" subtitle={`${activeDemands.length} open demand(s)`}>
            <ul className="divide-y divide-border text-xs">
              {activeDemands.map((d) => (
                <li key={d.id} className="py-3 flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink-primary">{d.recipientName}</p>
                    <p className="text-ink-secondary">{d.dietaryRestrictions} • Excludes: {d.allergenRestrictions}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-status-danger">
                      {formatQty(Math.max(0, d.requiredQuantity - (d.fulfilledQuantity || 0)), d.unit)} unmet
                    </p>
                    <Badge>{d.urgency}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {activeTab === 'history' && (
        <Card title="Allocation Ledger" subtitle="Confirmed, completed, and cancelled allocations">
          <div className="divide-y divide-border text-xs">
            {allocations.map((a) => (
              <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] text-ink-secondary">{a.id}</span>
                    <span className="font-semibold text-sm text-ink-primary">{a.foodItem}</span>
                    <Badge>{a.status}</Badge>
                  </div>
                  <p className="text-ink-secondary mt-1">
                    {formatQty(a.quantityKg, a.unit)} &rarr; <strong>{a.recipientName}</strong> • Created {formatDateTime(a.createdAt)}
                  </p>
                </div>
                {a.status === 'Confirmed' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={cancelMutation.isPending}
                    onClick={() => cancelMutation.mutate(a.id)}
                  >
                    Cancel Allocation
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
