import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, Edit2, Eye, Plus, Trash2 } from 'lucide-react';
import { eventService } from '../../services/eventService';
import { EVENT_STATUSES, EVENT_TYPES, SERVING_STYLES } from '../../utils/constants';
import { eventSchema } from '../../utils/validators';
import { formatDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable } from '../../components/tables/DataTable';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FormField } from '../../components/forms/FormField';
import { ErrorState } from '../../components/feedback/ErrorState';

export function EventsPage() {
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [viewingEvent, setViewingEvent] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(null);

  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['events'],
    queryFn: () => eventService.getEvents(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(eventSchema) });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingEvent
        ? eventService.updateEvent(editingEvent.id, payload)
        : eventService.createEvent(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      toast.success(res.message);
      setModalOpen(false);
    },
    onError: (err) => toast.error(err?.message || 'Unable to save event'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => eventService.deleteEvent(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      toast.success(res.message);
      setDeletingEvent(null);
    },
    onError: (err) => toast.error(err?.message || 'Unable to delete event'),
  });

  const openCreate = () => {
    setEditingEvent(null);
    reset({
      name: '',
      type: 'College event',
      date: new Date().toISOString().slice(0, 10),
      location: '',
      expectedAttendance: 200,
      servingStyle: 'Buffet',
      status: 'Planned',
      description: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (evt) => {
    setEditingEvent(evt);
    reset({
      name: evt.name,
      type: evt.type,
      date: evt.date,
      location: evt.location,
      expectedAttendance: evt.expectedAttendance,
      servingStyle: evt.servingStyle,
      status: evt.status,
      description: evt.description,
      notes: evt.notes || '',
    });
    setModalOpen(true);
  };

  const events = useMemo(() => {
    return (data?.data || []).filter((e) => {
      if (typeFilter !== 'ALL' && e.type !== typeFilter) return false;
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      return true;
    });
  }, [data, typeFilter, statusFilter]);

  if (isError) return <ErrorState message={error?.message} onRetry={refetch} />;

  const columns = [
    {
      key: 'name',
      label: 'Event',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-ink-primary">{row.name}</p>
          <p className="text-xs text-ink-secondary">{row.location}</p>
        </div>
      ),
    },
    { key: 'type', label: 'Type', sortable: true, render: (r) => <Badge tone="primary">{r.type}</Badge> },
    { key: 'date', label: 'Date', sortable: true, render: (r) => formatDate(r.date) },
    { key: 'expectedAttendance', label: 'Expected Attendees', sortable: true },
    { key: 'servingStyle', label: 'Serving Style', sortable: true },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewingEvent(row)}
            className="btn-ghost p-1.5"
            aria-label={`View ${row.name}`}
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="btn-ghost p-1.5"
            aria-label={`Edit ${row.name}`}
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingEvent(row)}
            className="btn-ghost p-1.5 text-status-danger"
            aria-label={`Delete ${row.name}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Event Management"
        description="Manage catering events, expected attendance, serving formats, and menus feeding into preparation forecasts."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Create Event
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={events}
        loading={isLoading}
        searchPlaceholder="Search events by name, location, type..."
        searchKeys={['name', 'location', 'type', 'servingStyle', 'status']}
        toolbarExtra={
          <>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input-base py-1.5 w-auto text-xs"
            >
              <option value="ALL">All Event Types</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-base py-1.5 w-auto text-xs"
            >
              <option value="ALL">All Statuses</option>
              {EVENT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </>
        }
      />

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Edit Event' : 'Create Event'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button
              type="submit"
              form="event-form"
              loading={isSubmitting || saveMutation.isPending}
            >
              {editingEvent ? 'Save Changes' : 'Create Event'}
            </Button>
          </>
        }
      >
        <form id="event-form" onSubmit={handleSubmit((v) => saveMutation.mutate(v))} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Event Name" required error={errors.name?.message}>
              <input className="input-base" {...register('name')} />
            </FormField>
            <FormField label="Event Type" required error={errors.type?.message}>
              <select className="input-base" {...register('type')}>
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </FormField>
            <FormField label="Event Date" required error={errors.date?.message}>
              <input type="date" className="input-base" {...register('date')} />
            </FormField>
            <FormField label="Location" required error={errors.location?.message}>
              <input className="input-base" {...register('location')} />
            </FormField>
            <FormField label="Expected Attendance" required error={errors.expectedAttendance?.message}>
              <input type="number" className="input-base" {...register('expectedAttendance')} />
            </FormField>
            <FormField label="Serving Style" required error={errors.servingStyle?.message}>
              <select className="input-base" {...register('servingStyle')}>
                {SERVING_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Event Status" required error={errors.status?.message}>
              <select className="input-base" {...register('status')}>
                {EVENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Description" required error={errors.description?.message}>
            <textarea rows={2} className="input-base" {...register('description')} />
          </FormField>
          <FormField label="Operational Notes" error={errors.notes?.message}>
            <textarea rows={2} className="input-base" {...register('notes')} />
          </FormField>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(viewingEvent)}
        onClose={() => setViewingEvent(null)}
        title={viewingEvent?.name || 'Event Details'}
        subtitle={viewingEvent?.location}
      >
        {viewingEvent && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-background p-3.5 border border-border">
              <div>
                <p className="text-[11px] text-ink-secondary">Date</p>
                <p className="font-semibold">{formatDate(viewingEvent.date)}</p>
              </div>
              <div>
                <p className="text-[11px] text-ink-secondary">Attendance</p>
                <p className="font-semibold">{viewingEvent.expectedAttendance}</p>
              </div>
              <div>
                <p className="text-[11px] text-ink-secondary">Serving Style</p>
                <p className="font-semibold">{viewingEvent.servingStyle}</p>
              </div>
              <div>
                <p className="text-[11px] text-ink-secondary">Status</p>
                <Badge>{viewingEvent.status}</Badge>
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase text-ink-secondary mb-1">Description</h4>
              <p className="text-ink-primary">{viewingEvent.description}</p>
            </div>
            {viewingEvent.notes && (
              <div>
                <h4 className="text-xs font-semibold uppercase text-ink-secondary mb-1">Notes</h4>
                <p className="text-ink-secondary">{viewingEvent.notes}</p>
              </div>
            )}
            <div>
              <h4 className="text-xs font-semibold uppercase text-ink-secondary mb-2 flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" /> Planned Menu Items
              </h4>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {(viewingEvent.menu || []).map((m) => (
                  <li key={m.id} className="px-3 py-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-primary">{m.name}</span>
                    <span className="text-ink-secondary">{m.portionGrams} g / person</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        onConfirm={() => deleteMutation.mutate(deletingEvent.id)}
        loading={deleteMutation.isPending}
        title="Delete Event"
        message={`Are you sure you want to delete "${deletingEvent?.name}"? This action updates the mock dataset immediately.`}
        confirmLabel="Delete Event"
      />
    </div>
  );
}
