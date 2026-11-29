import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ClipboardEdit } from 'lucide-react';
import { distributionService } from '../../services/distributionService';
import { DISTRIBUTION_STATUSES } from '../../utils/constants';
import { formatDateTime, formatQty } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable } from '../../components/tables/DataTable';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

export function DistributionPage() {
  const [selected, setSelected] = useState(null);
  const [receivedKg, setReceivedKg] = useState(0);
  const [distributedKg, setDistributedKg] = useState(0);
  const [status, setStatus] = useState('Distributed');
  const [notes, setNotes] = useState('');

  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['distributions'],
    queryFn: () => distributionService.getDistributions(),
  });

  const confirmMutation = useMutation({
    mutationFn: ({ id, payload }) => distributionService.confirmDistribution(id, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['distributions'] });
      queryClient.invalidateQueries({ queryKey: ['allocations'] });
      queryClient.invalidateQueries({ queryKey: ['surplus'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success(res.message);
      setSelected(null);
    },
    onError: (err) => toast.error(err?.message || 'Unable to confirm distribution'),
  });

  const openConfirm = (row) => {
    setSelected(row);
    setReceivedKg(row.receivedKg || row.collectedKg);
    setDistributedKg(row.distributedKg || row.collectedKg);
    setStatus(row.collectedKg > 0 ? 'Distributed' : 'Pending Receipt');
    setNotes(row.notes || '');
  };

  const columns = [
    { key: 'allocationId', label: 'Allocation', render: (r) => <span className="font-mono text-xs">{r.allocationId}</span> },
    {
      key: 'foodItem',
      label: 'Food Item & Recipient',
      render: (r) => (
        <div>
          <p className="font-semibold text-ink-primary">{r.foodItem}</p>
          <p className="text-xs text-ink-secondary">{r.recipientName}</p>
        </div>
      ),
    },
    { key: 'allocatedKg', label: 'Allocated', sortable: true, render: (r) => formatQty(r.allocatedKg) },
    { key: 'collectedKg', label: 'Collected', sortable: true, render: (r) => formatQty(r.collectedKg) },
    { key: 'receivedKg', label: 'Received', sortable: true, render: (r) => formatQty(r.receivedKg) },
    { key: 'distributedKg', label: 'Distributed', sortable: true, render: (r) => <span className="font-semibold text-status-success">{formatQty(r.distributedKg)}</span> },
    {
      key: 'remaining',
      label: 'Remaining',
      render: (r) => formatQty(Math.max(0, Number(r.allocatedKg) - Number(r.distributedKg))),
    },
    { key: 'status', label: 'Fulfilment Status', sortable: true, render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <Button size="sm" variant="secondary" onClick={() => openConfirm(row)} disabled={row.collectedKg <= 0}>
          <ClipboardEdit className="h-3.5 w-3.5" /> {row.collectedKg <= 0 ? 'Awaiting Collection' : 'Record'}
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Distribution Confirmation"
        description="Verify physical receipt and end-beneficiary distribution separately from allocation and collection. Allocated food is never assumed distributed until confirmed."
      />

      <DataTable
        columns={columns}
        data={data?.data || []}
        loading={isLoading}
        searchPlaceholder="Search recipient, food item, allocation ID..."
        searchKeys={['allocationId', 'recipientName', 'foodItem', 'status']}
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Confirm Distribution Fulfilment"
        subtitle={selected ? `${selected.foodItem} • ${selected.recipientName}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button
              loading={confirmMutation.isPending}
              onClick={() =>
                confirmMutation.mutate({
                  id: selected.id,
                  payload: {
                    receivedKg: Number(receivedKg),
                    distributedKg: Number(distributedKg),
                    distributionDate: new Date().toISOString(),
                    status,
                    notes,
                  },
                })
              }
            >
              <CheckCircle2 className="h-4 w-4" /> Confirm Distribution
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-background p-3 border border-border">
              <div><p className="text-ink-secondary">Allocated Quantity</p><p className="font-semibold text-sm">{formatQty(selected.allocatedKg)}</p></div>
              <div><p className="text-ink-secondary">Physically Collected</p><p className="font-semibold text-sm">{formatQty(selected.collectedKg)}</p></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Received Quantity (kg)</label>
                <input type="number" step="0.5" max={selected.collectedKg} value={receivedKg} onChange={(e) => setReceivedKg(e.target.value)} className="input-base" />
              </div>
              <div>
                <label className="block font-medium mb-1">Distributed Quantity (kg)</label>
                <input type="number" step="0.5" max={receivedKg} value={distributedKg} onChange={(e) => setDistributedKg(e.target.value)} className="input-base" />
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Distribution Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-base">
                {DISTRIBUTION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Beneficiary Distribution Notes</label>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="input-base" />
            </div>
            {selected.distributionDate && (
              <p className="text-ink-secondary">Last logged: {formatDateTime(selected.distributionDate)}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
