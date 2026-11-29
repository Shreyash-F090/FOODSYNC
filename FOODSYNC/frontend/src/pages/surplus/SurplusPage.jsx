import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Clock, Eye, Package, Plus, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { surplusService } from '../../services/surplusService';
import { eventService } from '../../services/eventService';
import { analyticsService } from '../../services/analyticsService';
import {
  DIETARY_CLASSIFICATIONS,
  FOOD_CATEGORIES,
  STORAGE_CONDITIONS,
  SURPLUS_STATUSES,
} from '../../utils/constants';
import { surplusSchema } from '../../utils/validators';
import { formatDateTime, formatNumber, formatQty, getDeadlineStatus } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { DataTable } from '../../components/tables/DataTable';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { FormField } from '../../components/forms/FormField';
import { FileUpload } from '../../components/forms/FileUpload';
import { ErrorState } from '../../components/feedback/ErrorState';

export function SurplusPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [attachments, setAttachments] = useState([]);

  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['surplus'],
    queryFn: () => surplusService.getSurplusReports(),
  });
  const { data: eventsRes } = useQuery({
    queryKey: ['events'],
    queryFn: () => eventService.getEvents(),
  });
  const { data: overviewRes } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => analyticsService.getDashboardOverview(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(surplusSchema) });

  const createMutation = useMutation({
    mutationFn: (payload) => surplusService.createSurplusReport({ ...payload, attachments }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['surplus'] });
      queryClient.invalidateQueries({ queryKey: ['verification-queue'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success(res.message);
      setModalOpen(false);
      setAttachments([]);
    },
    onError: (err) => toast.error(err?.message || 'Unable to submit surplus report'),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => surplusService.updateSurplusReport(id, { status: 'Cancelled', remainingQty: 0 }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surplus'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      toast.info('Surplus report cancelled.');
      setViewing(null);
    },
  });

  const openReportModal = () => {
    const now = new Date();
    const deadline = new Date(now.getTime() + 5 * 60 * 60 * 1000);
    reset({
      eventId: eventsRes?.data?.[0]?.id || '',
      foodItem: '',
      quantity: 15,
      unit: 'kg',
      preparedAt: now.toISOString().slice(0, 16),
      availabilityDeadline: deadline.toISOString().slice(0, 16),
      storageConditions: STORAGE_CONDITIONS[0],
      foodCategory: FOOD_CATEGORIES[0],
      dietaryClassification: DIETARY_CLASSIFICATIONS[0],
      declaredAllergens: 'None Declared',
      packagingInfo: '',
      handlingInfo: '',
      description: '',
    });
    setAttachments([]);
    setModalOpen(true);
  };

  const rows = useMemo(() => {
    return (data?.data || []).filter((s) => statusFilter === 'ALL' || s.status === statusFilter);
  }, [data, statusFilter]);

  if (isError) return <ErrorState message={error?.message} onRetry={refetch} />;

  const summary = overviewRes?.data?.summary;

  const columns = [
    {
      key: 'foodItem',
      label: 'Surplus Item',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-ink-primary">{r.foodItem}</p>
          <p className="text-xs text-ink-secondary">{r.eventName}</p>
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Reported / Remaining',
      sortable: true,
      render: (r) => (
        <div className="text-xs">
          <p className="font-semibold text-ink-primary">{formatQty(r.quantity, r.unit)}</p>
          <p className="text-ink-secondary">Rem: {formatQty(r.remainingQty, r.unit)}</p>
        </div>
      ),
    },
    {
      key: 'availabilityDeadline',
      label: 'Deadline',
      sortable: true,
      render: (r) => {
        const dl = getDeadlineStatus(r.availabilityDeadline);
        return (
          <div className="space-y-1">
            <Badge tone={dl.tone}>
              <Clock className="h-3 w-3" /> {dl.label}
            </Badge>
            <p className="text-[11px] text-ink-secondary">{formatDateTime(r.availabilityDeadline)}</p>
          </div>
        );
      },
    },
    { key: 'verificationStatus', label: 'Verification', sortable: true, render: (r) => <Badge>{r.verificationStatus}</Badge> },
    { key: 'status', label: 'Lifecycle Status', sortable: true, render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <button type="button" onClick={() => setViewing(row)} className="btn-ghost text-xs">
          <Eye className="h-4 w-4" /> Inspect
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Surplus Management"
        description="Report post-event surplus batches with storage, allergen, and packaging documentation. Reported food is never treated as eligible until human verification completes."
        actions={
          <Button onClick={openReportModal}>
            <Plus className="h-4 w-4" /> Report Surplus
          </Button>
        }
      />

      {/* Explicit Separation of Predicted vs Reported vs Verified Eligible */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Est. Avoidable Surplus (Predicted)"
          value={formatNumber(summary?.avoidableSurplusKg || 0)}
          unit="kg"
          subtext="From evaluated prep-vs-consumption logs"
          icon={Package}
          tone="info"
        />
        <StatCard
          label="Total Reported Surplus"
          value={formatNumber(summary?.reportedSurplusKg || 0)}
          unit="kg"
          subtext="All donor-submitted batches (not all eligible)"
          icon={ShieldAlert}
          tone="warning"
        />
        <StatCard
          label="Verified Eligible Surplus"
          value={formatNumber(summary?.verifiedEligibleKg || 0)}
          unit="kg"
          subtext={`${formatQty(summary?.availableEligibleNowKg || 0)} currently available for allocation`}
          icon={ShieldCheck}
          tone="success"
        />
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={isLoading}
        searchPlaceholder="Search surplus item, event, allergens..."
        searchKeys={['foodItem', 'eventName', 'foodCategory', 'dietaryClassification', 'declaredAllergens', 'status']}
        toolbarExtra={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-base py-1.5 w-auto text-xs"
          >
            <option value="ALL">All Statuses</option>
            {SURPLUS_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        }
      />

      {/* Surplus Reporting Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Report Surplus Food Batch"
        subtitle="New reports enter Pending Verification for human safety review before redistribution."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="surplus-form" loading={isSubmitting || createMutation.isPending}>
              Submit for Verification
            </Button>
          </>
        }
      >
        <form id="surplus-form" onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Source Event" required error={errors.eventId?.message}>
              <select className="input-base" {...register('eventId')}>
                {(eventsRes?.data || []).map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Food Item Name" required error={errors.foodItem?.message}>
              <input className="input-base" placeholder="e.g., Steamed Rice & Dal Trays" {...register('foodItem')} />
            </FormField>
            <FormField label="Quantity" required error={errors.quantity?.message}>
              <input type="number" step="0.5" className="input-base" {...register('quantity')} />
            </FormField>
            <FormField label="Unit" required error={errors.unit?.message}>
              <select className="input-base" {...register('unit')}>
                <option value="kg">kg</option>
                <option value="portions">portions</option>
              </select>
            </FormField>
            <FormField label="Preparation Date/Time" required error={errors.preparedAt?.message}>
              <input type="datetime-local" className="input-base" {...register('preparedAt')} />
            </FormField>
            <FormField label="Availability Deadline" required error={errors.availabilityDeadline?.message}>
              <input type="datetime-local" className="input-base" {...register('availabilityDeadline')} />
            </FormField>
            <FormField label="Food Category" required error={errors.foodCategory?.message}>
              <select className="input-base" {...register('foodCategory')}>
                {FOOD_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="Dietary Classification" required error={errors.dietaryClassification?.message}>
              <select className="input-base" {...register('dietaryClassification')}>
                {DIETARY_CLASSIFICATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </FormField>
            <FormField label="Storage Conditions" required error={errors.storageConditions?.message}>
              <select className="input-base" {...register('storageConditions')}>
                {STORAGE_CONDITIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Declared Allergens" required error={errors.declaredAllergens?.message}>
              <input className="input-base" placeholder="e.g., Dairy, Nuts or None Declared" {...register('declaredAllergens')} />
            </FormField>
          </div>
          <FormField label="Packaging Information" required error={errors.packagingInfo?.message}>
            <input className="input-base" placeholder="Sealed stainless pans / tamper-evident food-grade tubs" {...register('packagingInfo')} />
          </FormField>
          <FormField label="Handling Information" required error={errors.handlingInfo?.message}>
            <input className="input-base" placeholder="Never placed on open buffet line; temperature logged" {...register('handlingInfo')} />
          </FormField>
          <FormField label="Description" required error={errors.description?.message}>
            <textarea rows={2} className="input-base" {...register('description')} />
          </FormField>
          <FileUpload files={attachments} onChange={setAttachments} />
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.foodItem || 'Surplus Batch Details'}
        subtitle={viewing?.eventName}
        size="lg"
        footer={
          viewing &&
          !['Distributed', 'Cancelled', 'Expired'].includes(viewing.status) && (
            <Button
              variant="danger"
              size="sm"
              loading={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate(viewing.id)}
            >
              <XCircle className="h-4 w-4" /> Cancel Batch
            </Button>
          )
        }
      >
        {viewing && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-2">
              <Badge>{viewing.status}</Badge>
              <Badge>{viewing.verificationStatus}</Badge>
              <Badge tone="primary">{viewing.dietaryClassification}</Badge>
              <Badge tone="warning">Allergens: {viewing.declaredAllergens}</Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl bg-background p-3.5 border border-border">
              <div><p className="text-ink-secondary">Reported Qty</p><p className="font-semibold text-sm">{formatQty(viewing.quantity, viewing.unit)}</p></div>
              <div><p className="text-ink-secondary">Remaining Qty</p><p className="font-semibold text-sm">{formatQty(viewing.remainingQty, viewing.unit)}</p></div>
              <div><p className="text-ink-secondary">Storage</p><p className="font-semibold">{viewing.storageConditions}</p></div>
              <div><p className="text-ink-secondary">Prepared At</p><p className="font-medium">{formatDateTime(viewing.preparedAt)}</p></div>
              <div><p className="text-ink-secondary">Deadline</p><p className="font-medium">{formatDateTime(viewing.availabilityDeadline)}</p></div>
              <div><p className="text-ink-secondary">Donor</p><p className="font-medium">{viewing.donorName}</p></div>
            </div>
            <div className="space-y-2">
              <p><strong className="text-ink-primary">Packaging:</strong> {viewing.packagingInfo}</p>
              <p><strong className="text-ink-primary">Handling:</strong> {viewing.handlingInfo}</p>
              <p><strong className="text-ink-primary">Description:</strong> {viewing.description}</p>
              {viewing.verificationNotes && (
                <div className="rounded-lg bg-secondary/40 border border-primary/20 p-3">
                  <p className="font-semibold text-primary">Verifier Decision Note ({viewing.verifiedBy})</p>
                  <p className="text-ink-primary mt-0.5">{viewing.verificationNotes}</p>
                </div>
              )}
            </div>
            {viewing.history?.length > 0 && (
              <div>
                <h4 className="font-semibold text-ink-primary mb-1.5">Audit Trail</h4>
                <ul className="space-y-1.5 border-l-2 border-primary/25 pl-3">
                  {viewing.history.map((h, i) => (
                    <li key={i}>
                      <p className="font-medium text-ink-primary">{h.action}</p>
                      <p className="text-[11px] text-ink-secondary">{h.actor} • {formatDateTime(h.timestamp)}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
