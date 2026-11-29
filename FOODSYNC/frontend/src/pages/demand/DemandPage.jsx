import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Edit2, Eye, Plus, X, XCircle } from 'lucide-react';
import { demandService } from '../../services/demandService';
import { allocationService } from '../../services/allocationService';
import {
  DEMAND_STATUSES,
  DIETARY_CLASSIFICATIONS,
  FOOD_CATEGORIES,
  URGENCY_LEVELS,
} from '../../utils/constants';
import { demandSchema } from '../../utils/validators';
import { formatDateTime, formatQty } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/tables/DataTable';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { FormField } from '../../components/forms/FormField';
import { EmptyState } from '../../components/feedback/EmptyState';

export function DemandPage() {
  const [activeTab, setActiveTab] = useState('demands');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: demandRes, isLoading } = useQuery({
    queryKey: ['demands'],
    queryFn: () => demandService.getDemands(),
  });
  const { data: allocRes } = useQuery({
    queryKey: ['allocations'],
    queryFn: () => allocationService.getAllocations(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(demandSchema) });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing
        ? demandService.updateDemand(editing.id, payload)
        : demandService.createDemand({
            ...payload,
            recipientOrgId: user?.organisationId || 'org-3',
            recipientName: user?.organisationName || 'Annapurna Community Kitchen Trust',
          }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['demands'] });
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      toast.success(res.message);
      setModalOpen(false);
    },
    onError: (err) => toast.error(err?.message || 'Unable to save demand'),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => demandService.cancelDemand(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demands'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      toast.info('Demand cancelled.');
    },
  });

  const offerMutation = useMutation({
    mutationFn: ({ id, decision }) => allocationService.respondToOffer(id, decision),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['allocations'] });
      queryClient.invalidateQueries({ queryKey: ['demands'] });
      queryClient.invalidateQueries({ queryKey: ['surplus'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      toast.success(res.message);
    },
    onError: (err) => toast.error(err?.message || 'Unable to update offer'),
  });

  const openCreate = () => {
    setEditing(null);
    const deadline = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 16);
    reset({
      foodCategory: FOOD_CATEGORIES[0],
      preferredItems: '',
      requiredQuantity: 25,
      unit: 'kg',
      urgency: 'High',
      deadline,
      dietaryRestrictions: 'Vegetarian',
      allergenRestrictions: 'None',
      recipientCapacityKg: 150,
      collectionAvailability: 'Today 15:00 - 19:00',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    reset({
      ...d,
      deadline: d.deadline ? d.deadline.slice(0, 16) : '',
    });
    setModalOpen(true);
  };

  const demands = useMemo(
    () => (demandRes?.data || []).filter((d) => statusFilter === 'ALL' || d.status === statusFilter),
    [demandRes, statusFilter]
  );

  const allocations = allocRes?.data || [];

  const columns = [
    {
      key: 'recipientName',
      label: 'Recipient & Category',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-ink-primary">{r.recipientName}</p>
          <p className="text-xs text-ink-secondary">{r.foodCategory} • {r.preferredItems}</p>
        </div>
      ),
    },
    {
      key: 'requiredQuantity',
      label: 'Required / Fulfilled',
      sortable: true,
      render: (r) => (
        <div className="text-xs">
          <p className="font-semibold">{formatQty(r.requiredQuantity, r.unit)}</p>
          <p className="text-ink-secondary">Fulfilled: {formatQty(r.fulfilledQuantity || 0, r.unit)}</p>
        </div>
      ),
    },
    { key: 'urgency', label: 'Urgency', sortable: true, render: (r) => <Badge>{r.urgency}</Badge> },
    { key: 'dietaryRestrictions', label: 'Dietary / Allergens', render: (r) => <span className="text-xs">{r.dietaryRestrictions} / {r.allergenRestrictions}</span> },
    { key: 'deadline', label: 'Deadline', sortable: true, render: (r) => <span className="text-xs">{formatDateTime(r.deadline)}</span> },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setViewing(row)} className="btn-ghost p-1.5" aria-label="View"><Eye className="h-4 w-4" /></button>
          {['Active', 'Submitted', 'Draft'].includes(row.status) && (
            <>
              <button type="button" onClick={() => openEdit(row)} className="btn-ghost p-1.5" aria-label="Edit"><Edit2 className="h-4 w-4" /></button>
              <button type="button" onClick={() => cancelMutation.mutate(row.id)} className="btn-ghost p-1.5 text-status-danger" aria-label="Cancel"><XCircle className="h-4 w-4" /></button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Recipient Demand Management"
        description="Submit structured food requirements, declare dietary and allergen constraints, and review incoming allocation offers."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Submit Food Demand
          </Button>
        }
      />

      <div className="mb-5">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'demands', label: 'Demand Requests', count: (demandRes?.data || []).length },
            { id: 'offers', label: 'Allocation Offers & Fulfilment History', count: allocations.length },
          ]}
        />
      </div>

      {activeTab === 'demands' && (
        <DataTable
          columns={columns}
          data={demands}
          loading={isLoading}
          searchPlaceholder="Search recipient, category, dietary needs..."
          searchKeys={['recipientName', 'foodCategory', 'preferredItems', 'urgency', 'status']}
          toolbarExtra={
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-base py-1.5 w-auto text-xs">
              <option value="ALL">All Statuses</option>
              {DEMAND_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          }
        />
      )}

      {activeTab === 'offers' && (
        <Card title="Allocation Offers & Fulfilment History" subtitle="Accept or decline matched allocations from verified surplus">
          {allocations.length === 0 ? (
            <EmptyState title="No allocation offers yet" description="Confirmed allocations will appear here for recipient acceptance." />
          ) : (
            <div className="divide-y divide-border">
              {allocations.map((alc) => (
                <div key={alc.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-ink-primary">{alc.foodItem}</span>
                      <Badge>{alc.status}</Badge>
                      <Badge>{alc.recipientOfferStatus}</Badge>
                    </div>
                    <p className="text-xs text-ink-secondary mt-1">
                      <strong>{alc.recipientName}</strong> • {formatQty(alc.quantityKg, alc.unit)} from {alc.donorName} • Deadline: {formatDateTime(alc.collectionDeadline)}
                    </p>
                  </div>
                  {alc.status === 'Confirmed' && alc.recipientOfferStatus === 'Pending Offer' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        loading={offerMutation.isPending}
                        onClick={() => offerMutation.mutate({ id: alc.id, decision: 'Accepted' })}
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Offer
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={offerMutation.isPending}
                        onClick={() => offerMutation.mutate({ id: alc.id, decision: 'Declined' })}
                      >
                        <X className="h-3.5 w-3.5" /> Decline
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Demand Form Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Food Demand' : 'Submit Recipient Food Demand'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="demand-form" loading={isSubmitting || saveMutation.isPending}>
              {editing ? 'Update Demand' : 'Submit Demand'}
            </Button>
          </>
        }
      >
        <form id="demand-form" onSubmit={handleSubmit((v) => saveMutation.mutate(v))} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Food Category" required error={errors.foodCategory?.message}>
              <select className="input-base" {...register('foodCategory')}>
                {FOOD_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="Preferred Food Items" required error={errors.preferredItems?.message}>
              <input className="input-base" placeholder="Rice, Dal, Vegetable Curry" {...register('preferredItems')} />
            </FormField>
            <FormField label="Required Quantity" required error={errors.requiredQuantity?.message}>
              <input type="number" step="0.5" className="input-base" {...register('requiredQuantity')} />
            </FormField>
            <FormField label="Unit" required error={errors.unit?.message}>
              <select className="input-base" {...register('unit')}>
                <option value="kg">kg</option>
                <option value="portions">portions</option>
              </select>
            </FormField>
            <FormField label="Urgency Level" required error={errors.urgency?.message}>
              <select className="input-base" {...register('urgency')}>
                {URGENCY_LEVELS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </FormField>
            <FormField label="Fulfilment Deadline" required error={errors.deadline?.message}>
              <input type="datetime-local" className="input-base" {...register('deadline')} />
            </FormField>
            <FormField label="Dietary Restrictions" required error={errors.dietaryRestrictions?.message}>
              <select className="input-base" {...register('dietaryRestrictions')}>
                {DIETARY_CLASSIFICATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </FormField>
            <FormField label="Declared Allergen Restrictions" required error={errors.allergenRestrictions?.message}>
              <input className="input-base" placeholder="e.g., Peanuts, Dairy or None" {...register('allergenRestrictions')} />
            </FormField>
            <FormField label="Recipient Storage Capacity (kg)" required error={errors.recipientCapacityKg?.message}>
              <input type="number" className="input-base" {...register('recipientCapacityKg')} />
            </FormField>
            <FormField label="Collection Availability" required error={errors.collectionAvailability?.message}>
              <input className="input-base" placeholder="e.g., Today 15:00 - 19:00 via insulated van" {...register('collectionAvailability')} />
            </FormField>
          </div>
          <FormField label="Additional Notes" error={errors.notes?.message}>
            <textarea rows={2} className="input-base" {...register('notes')} />
          </FormField>
        </form>
      </Modal>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.recipientName || 'Demand Details'}>
        {viewing && (
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div><dt className="text-ink-secondary">Category</dt><dd className="font-semibold">{viewing.foodCategory}</dd></div>
            <div><dt className="text-ink-secondary">Preferred Items</dt><dd className="font-semibold">{viewing.preferredItems}</dd></div>
            <div><dt className="text-ink-secondary">Required / Fulfilled</dt><dd className="font-semibold">{formatQty(viewing.requiredQuantity, viewing.unit)} / {formatQty(viewing.fulfilledQuantity || 0, viewing.unit)}</dd></div>
            <div><dt className="text-ink-secondary">Urgency & Status</dt><dd className="flex gap-1.5 mt-0.5"><Badge>{viewing.urgency}</Badge><Badge>{viewing.status}</Badge></dd></div>
            <div><dt className="text-ink-secondary">Dietary</dt><dd className="font-medium">{viewing.dietaryRestrictions}</dd></div>
            <div><dt className="text-ink-secondary">Allergen Restrictions</dt><dd className="font-medium">{viewing.allergenRestrictions}</dd></div>
            <div><dt className="text-ink-secondary">Intake Capacity</dt><dd className="font-medium">{viewing.recipientCapacityKg} kg</dd></div>
            <div><dt className="text-ink-secondary">Collection Window</dt><dd className="font-medium">{viewing.collectionAvailability}</dd></div>
            <div className="col-span-2"><dt className="text-ink-secondary">Notes</dt><dd className="font-medium">{viewing.notes || '—'}</dd></div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
