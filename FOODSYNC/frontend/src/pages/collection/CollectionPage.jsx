import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Eye, Truck } from 'lucide-react';
import { collectionService } from '../../services/collectionService';
import { COLLECTION_STATUSES } from '../../utils/constants';
import { formatDateTime, formatQty, getDeadlineStatus } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable } from '../../components/tables/DataTable';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

export function CollectionPage() {
  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('Collected');
  const [note, setNote] = useState('');
  const [failureReason, setFailureReason] = useState('');

  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: () => collectionService.getCollections(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => collectionService.updateCollectionStatus(id, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      queryClient.invalidateQueries({ queryKey: ['distributions'] });
      queryClient.invalidateQueries({ queryKey: ['surplus'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success(res.message);
      setSelected(res.data);
      setNote('');
      setFailureReason('');
    },
    onError: (err) => toast.error(err?.message || 'Unable to update collection'),
  });

  const openManage = (row) => {
    setSelected(row);
    setNextStatus(row.status === 'Ready for Pickup' ? 'Collected' : 'Ready for Pickup');
    setNote('');
    setFailureReason(row.failureReason || '');
  };

  const columns = [
    { key: 'allocationId', label: 'Allocation ID', sortable: true, render: (r) => <span className="font-mono text-xs">{r.allocationId}</span> },
    {
      key: 'foodItem',
      label: 'Food Item & Parties',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-ink-primary">{r.foodItem}</p>
          <p className="text-xs text-ink-secondary">{r.donorName} &rarr; {r.recipientName}</p>
        </div>
      ),
    },
    { key: 'quantityKg', label: 'Qty', sortable: true, render: (r) => formatQty(r.quantityKg, r.unit) },
    {
      key: 'collectionDeadline',
      label: 'Deadline',
      sortable: true,
      render: (r) => {
        const dl = getDeadlineStatus(r.collectionDeadline);
        return (
          <div className="space-y-0.5">
            <Badge tone={r.status === 'Collected' ? 'success' : dl.tone}>
              <Clock className="h-3 w-3" /> {r.status === 'Collected' ? 'Completed' : dl.label}
            </Badge>
            <p className="text-[11px] text-ink-secondary">{formatDateTime(r.collectionDeadline)}</p>
          </div>
        );
      },
    },
    { key: 'status', label: 'Collection Status', sortable: true, render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <Button size="sm" variant="secondary" onClick={() => openManage(row)}>
          <Eye className="h-3.5 w-3.5" /> Timeline & Update
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Collection Tracking"
        description="Track physical handover between donors and recipients with timestamped pickup timelines and failure reporting."
      />

      <DataTable
        columns={columns}
        data={data?.data || []}
        loading={isLoading}
        searchPlaceholder="Search allocation ID, donor, recipient, food..."
        searchKeys={['allocationId', 'donorName', 'recipientName', 'foodItem', 'status']}
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Collection ${selected?.id || ''}`}
        subtitle={`${selected?.foodItem || ''} (${formatQty(selected?.quantityKg, selected?.unit)})`}
        size="lg"
      >
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-background p-3.5 border border-border">
              <div><p className="text-ink-secondary">Pickup Location</p><p className="font-semibold">{selected.pickupLocation}</p></div>
              <div><p className="text-ink-secondary">Pickup Contact</p><p className="font-semibold">{selected.pickupContact}</p></div>
              <div><p className="text-ink-secondary">Current Status</p><Badge className="mt-0.5">{selected.status}</Badge></div>
              <div><p className="text-ink-secondary">Deadline</p><p className="font-semibold">{formatDateTime(selected.collectionDeadline)}</p></div>
            </div>

            {/* Collection Timeline */}
            <div>
              <h4 className="font-semibold text-ink-primary mb-2.5 flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-primary" /> Collection Timeline
              </h4>
              <ol className="relative border-l-2 border-primary/30 ml-2 space-y-3 pl-4">
                {(selected.timeline || []).map((step, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full bg-primary" />
                    <div className="flex items-center gap-2">
                      <Badge>{step.status}</Badge>
                      <span className="text-[11px] text-ink-secondary">{formatDateTime(step.timestamp)}</span>
                    </div>
                    <p className="text-ink-primary mt-1">{step.note}</p>
                  </li>
                ))}
              </ol>
            </div>

            {selected.status !== 'Collected' && selected.status !== 'Cancelled' && (
              <div className="rounded-xl border border-border p-4 space-y-3 bg-background/50">
                <p className="font-semibold text-ink-primary">Update Collection Stage (Mock Mode)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 font-medium">Next Status</label>
                    <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="input-base">
                      {COLLECTION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-medium">Handover Note</label>
                    <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g., Volunteer arrived & signed manifest" className="input-base" />
                  </div>
                </div>
                {nextStatus === 'Failed' && (
                  <div>
                    <label className="block mb-1 font-medium text-status-danger">Failure Reason</label>
                    <input value={failureReason} onChange={(e) => setFailureReason(e.target.value)} placeholder="e.g., Transport delayed past safety window" className="input-base" />
                  </div>
                )}
                <Button
                  size="sm"
                  loading={updateMutation.isPending}
                  onClick={() =>
                    updateMutation.mutate({
                      id: selected.id,
                      payload: { status: nextStatus, note, failureReason },
                    })
                  }
                >
                  Record Status Update
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
