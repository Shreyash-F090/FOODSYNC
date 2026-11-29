import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ClipboardCheck, FileText, MessageSquareWarning, ShieldCheck, XCircle } from 'lucide-react';
import { verificationService } from '../../services/verificationService';
import { formatDateTime, formatQty } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { EmptyState } from '../../components/feedback/EmptyState';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';

const CHECKLIST_ITEMS = [
  { key: 'descriptionReviewed', label: 'Food description and batch origin reviewed' },
  { key: 'prepTimeDocumented', label: 'Preparation timestamp & availability deadline documented' },
  { key: 'storageReviewed', label: 'Storage temperature/conditions reviewed' },
  { key: 'handlingReviewed', label: 'Handling & buffet-exposure history verified' },
  { key: 'allergensReviewed', label: 'Declared allergens and dietary labels checked' },
  { key: 'supportingInfoReviewed', label: 'Supporting photos / temperature logs inspected' },
];

export function VerificationPage() {
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedId, setSelectedId] = useState(null);
  const [checklist, setChecklist] = useState({});
  const [notes, setNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['verification-queue'],
    queryFn: () => verificationService.getVerificationQueue(),
  });

  const pending = data?.data?.pending || [];
  const completed = data?.data?.completed || [];
  const selectedItem =
    pending.find((p) => p.id === selectedId) || pending[0] || null;

  const allChecked = CHECKLIST_ITEMS.every((c) => Boolean(checklist[c.key]));

  const decisionMutation = useMutation({
    mutationFn: ({ id, decision }) =>
      verificationService.submitDecision(id, {
        decision,
        notes,
        rejectionReason,
        checklist,
        verifierName: user?.name || 'Vikram Joshi',
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['verification-queue'] });
      queryClient.invalidateQueries({ queryKey: ['surplus'] });
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success(res.message);
      setChecklist({});
      setNotes('');
      setRejectionReason('');
      setSelectedId(null);
    },
    onError: (err) => toast.error(err?.message || 'Verification decision failed'),
  });

  const handleDecision = (decision) => {
    if (!selectedItem) return;
    if (decision === 'APPROVE' && !allChecked) {
      toast.warning('Complete all 6 human verification checklist items before approving eligibility.');
      return;
    }
    if (decision === 'REJECT' && !rejectionReason.trim()) {
      toast.warning('Specify a rejection reason when marking food Verified Ineligible.');
      return;
    }
    decisionMutation.mutate({ id: selectedItem.id, decision });
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;

  return (
    <div>
      <PageHeader
        title="Food Eligibility Verification"
        description="Human-in-the-loop food safety review workflow. Food safety eligibility is strictly determined by authorized human verifiers—never by automated AI image scoring."
        badge={<Badge tone="primary">Human Verification Workflow</Badge>}
      />

      <div className="mb-5">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'pending', label: 'Pending Review Queue', count: pending.length },
            { id: 'history', label: 'Completed Verification History', count: completed.length },
          ]}
        />
      </div>

      {activeTab === 'pending' && (
        pending.length === 0 ? (
          <Card>
            <EmptyState
              icon={ShieldCheck}
              title="Verification queue is clear"
              description="All reported surplus food batches have been inspected and decided."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-2.5">
              {pending.map((item) => {
                const isSelected = selectedItem?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setChecklist({});
                      setNotes('');
                      setRejectionReason('');
                    }}
                    className={`w-full text-left rounded-xl border p-4 transition-colors ${
                      isSelected
                        ? 'border-primary bg-secondary/35'
                        : 'border-border bg-surface hover:bg-background'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-primary">{item.foodItem}</p>
                      <Badge>{item.status}</Badge>
                    </div>
                    <p className="text-xs text-ink-secondary mt-1">{item.donorName}</p>
                    <div className="mt-2 flex items-center justify-between text-xs text-ink-secondary">
                      <span className="font-medium text-ink-primary">{formatQty(item.quantity, item.unit)}</span>
                      <span>Deadline: {formatDateTime(item.availabilityDeadline)}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8">
              {selectedItem && (
                <Card
                  title={`Inspection Dossier: ${selectedItem.foodItem}`}
                  subtitle={`Batch ${selectedItem.id} • Reported by ${selectedItem.donorName}`}
                >
                  <div className="space-y-5 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl bg-background p-4 border border-border">
                      <div><p className="text-ink-secondary">Quantity</p><p className="text-sm font-bold">{formatQty(selectedItem.quantity, selectedItem.unit)}</p></div>
                      <div><p className="text-ink-secondary">Prepared At</p><p className="font-semibold">{formatDateTime(selectedItem.preparedAt)}</p></div>
                      <div><p className="text-ink-secondary">Deadline</p><p className="font-semibold">{formatDateTime(selectedItem.availabilityDeadline)}</p></div>
                      <div><p className="text-ink-secondary">Storage</p><p className="font-semibold">{selectedItem.storageConditions}</p></div>
                      <div><p className="text-ink-secondary">Dietary</p><p className="font-semibold">{selectedItem.dietaryClassification}</p></div>
                      <div><p className="text-ink-secondary">Declared Allergens</p><p className="font-semibold text-status-warning">{selectedItem.declaredAllergens}</p></div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-lg border border-border p-3">
                        <p className="font-semibold text-ink-primary">Packaging</p>
                        <p className="text-ink-secondary mt-1">{selectedItem.packagingInfo}</p>
                      </div>
                      <div className="rounded-lg border border-border p-3">
                        <p className="font-semibold text-ink-primary">Handling Details</p>
                        <p className="text-ink-secondary mt-1">{selectedItem.handlingInfo}</p>
                      </div>
                    </div>

                    <div>
                      <p className="font-semibold text-ink-primary mb-1.5">Supporting Attachments ({selectedItem.attachments?.length || 0})</p>
                      {selectedItem.attachments?.length ? (
                        <div className="flex flex-wrap gap-2">
                          {selectedItem.attachments.map((a) => (
                            <span key={a.id} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5">
                              <FileText className="h-3.5 w-3.5 text-primary" />
                              {a.name} ({a.sizeKb} KB)
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-ink-secondary">No supporting photographs or documents attached.</p>
                      )}
                    </div>

                    <div className="rounded-xl border border-primary/20 bg-secondary/20 p-4 space-y-2.5">
                      <p className="font-semibold text-primary flex items-center gap-1.5">
                        <ClipboardCheck className="h-4 w-4" /> Mandatory Human Verification Checklist
                      </p>
                      {CHECKLIST_ITEMS.map((item) => (
                        <label key={item.key} className="flex items-center gap-2.5 cursor-pointer text-ink-primary">
                          <input
                            type="checkbox"
                            checked={Boolean(checklist[item.key])}
                            onChange={(e) =>
                              setChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))
                            }
                            className="rounded border-border text-primary"
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-medium text-ink-primary mb-1">Verification Notes</label>
                        <textarea
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Temperature probe readings, container seal observations..."
                          className="input-base"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-ink-primary mb-1">Rejection Reason (required if rejecting)</label>
                        <textarea
                          rows={2}
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="e.g., Uncontrolled ambient exposure > 2 hours"
                          className="input-base"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                      <Button
                        loading={decisionMutation.isPending}
                        onClick={() => handleDecision('APPROVE')}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve (Verified Eligible)
                      </Button>
                      <Button
                        variant="danger"
                        loading={decisionMutation.isPending}
                        onClick={() => handleDecision('REJECT')}
                      >
                        <XCircle className="h-4 w-4" /> Reject (Verified Ineligible)
                      </Button>
                      <Button
                        variant="secondary"
                        loading={decisionMutation.isPending}
                        onClick={() => handleDecision('REQUEST_INFO')}
                      >
                        <MessageSquareWarning className="h-4 w-4" /> Request Additional Info
                      </Button>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          </div>
        )
      )}

      {activeTab === 'history' && (
        <Card title="Verification Decision Log" subtitle="Auditable human decisions with timestamps and verifier attribution">
          <div className="divide-y divide-border">
            {completed.map((item) => (
              <div key={item.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-ink-primary">{item.foodItem}</span>
                    <Badge>{item.status}</Badge>
                  </div>
                  <p className="text-ink-secondary mt-1">{item.verificationNotes}</p>
                </div>
                <div className="text-right shrink-0 text-ink-secondary">
                  <p className="font-medium text-ink-primary">{item.verifiedBy}</p>
                  <p>{formatDateTime(item.verifiedAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
