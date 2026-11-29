import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Eye, Plus, Trash2 } from 'lucide-react';
import { ingredientService } from '../../services/ingredientService';
import { INGREDIENT_CATEGORIES } from '../../utils/constants';
import { ingredientSchema } from '../../utils/validators';
import { formatCurrency, formatQty } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable } from '../../components/tables/DataTable';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FormField } from '../../components/forms/FormField';
import { ErrorState } from '../../components/feedback/ErrorState';

export function IngredientsPage() {
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['ingredients'],
    queryFn: () => ingredientService.getIngredients(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(ingredientSchema) });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editing
        ? ingredientService.updateIngredient(editing.id, payload)
        : ingredientService.createIngredient(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      toast.success(res.message);
      setModalOpen(false);
    },
    onError: (err) => toast.error(err?.message || 'Unable to save ingredient'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => ingredientService.deleteIngredient(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      toast.success(res.message);
      setDeleting(null);
    },
  });

  const openCreate = () => {
    setEditing(null);
    reset({
      name: '',
      category: 'Grains & Pulses',
      unit: 'kg',
      pricePerUnit: 80,
      inventoryQty: 25,
      storageInfo: '',
      supplier: '',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    reset(item);
    setModalOpen(true);
  };

  const rows = useMemo(() => {
    return (data?.data || []).filter((i) => categoryFilter === 'ALL' || i.category === categoryFilter);
  }, [data, categoryFilter]);

  if (isError) return <ErrorState message={error?.message} onRetry={refetch} />;

  const columns = [
    {
      key: 'name',
      label: 'Ingredient',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-ink-primary">{r.name}</p>
          <p className="text-xs text-ink-secondary">{r.supplier || 'Internal stock'}</p>
        </div>
      ),
    },
    { key: 'category', label: 'Category', sortable: true, render: (r) => <Badge tone="primary">{r.category}</Badge> },
    {
      key: 'inventoryQty',
      label: 'Available Inventory',
      sortable: true,
      render: (r) => (
        <span className={r.inventoryQty < 30 ? 'font-semibold text-status-warning' : 'font-medium'}>
          {formatQty(r.inventoryQty, r.unit)}
        </span>
      ),
    },
    { key: 'pricePerUnit', label: 'Unit Price', sortable: true, render: (r) => `${formatCurrency(r.pricePerUnit)} / ${r.unit}` },
    { key: 'storageInfo', label: 'Storage Conditions' },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setViewing(row)} className="btn-ghost p-1.5" aria-label="View">
            <Eye className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => openEdit(row)} className="btn-ghost p-1.5" aria-label="Edit">
            <Edit2 className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setDeleting(row)} className="btn-ghost p-1.5 text-status-danger" aria-label="Delete">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Ingredient Management"
        description="Track kitchen stock, unit procurement costs, storage guidelines, and suppliers for preparation planning."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add Ingredient
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        loading={isLoading}
        searchPlaceholder="Search ingredients or suppliers..."
        searchKeys={['name', 'category', 'supplier', 'storageInfo']}
        toolbarExtra={
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-base py-1.5 w-auto text-xs"
          >
            <option value="ALL">All Categories</option>
            {INGREDIENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Ingredient' : 'Add Ingredient'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="ingredient-form" loading={isSubmitting || saveMutation.isPending}>
              Save Ingredient
            </Button>
          </>
        }
      >
        <form id="ingredient-form" onSubmit={handleSubmit((v) => saveMutation.mutate(v))} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Ingredient Name" required error={errors.name?.message}>
              <input className="input-base" {...register('name')} />
            </FormField>
            <FormField label="Category" required error={errors.category?.message}>
              <select className="input-base" {...register('category')}>
                {INGREDIENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="Unit" required error={errors.unit?.message}>
              <select className="input-base" {...register('unit')}>
                <option value="kg">kg</option>
                <option value="L">L</option>
                <option value="units">units</option>
              </select>
            </FormField>
            <FormField label="Price per Unit (INR)" required error={errors.pricePerUnit?.message}>
              <input type="number" step="0.5" className="input-base" {...register('pricePerUnit')} />
            </FormField>
            <FormField label="Inventory Quantity" required error={errors.inventoryQty?.message}>
              <input type="number" step="0.5" className="input-base" {...register('inventoryQty')} />
            </FormField>
            <FormField label="Supplier" error={errors.supplier?.message}>
              <input className="input-base" {...register('supplier')} />
            </FormField>
          </div>
          <FormField label="Storage Information" required error={errors.storageInfo?.message}>
            <input className="input-base" placeholder="e.g., Dry storeroom rack A2 (<= 25 C)" {...register('storageInfo')} />
          </FormField>
        </form>
      </Modal>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.name || 'Ingredient Details'}>
        {viewing && (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-ink-secondary">Category</dt><dd className="font-medium">{viewing.category}</dd></div>
            <div><dt className="text-xs text-ink-secondary">Stock</dt><dd className="font-medium">{formatQty(viewing.inventoryQty, viewing.unit)}</dd></div>
            <div><dt className="text-xs text-ink-secondary">Price / Unit</dt><dd className="font-medium">{formatCurrency(viewing.pricePerUnit)}</dd></div>
            <div><dt className="text-xs text-ink-secondary">Supplier</dt><dd className="font-medium">{viewing.supplier || '—'}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-ink-secondary">Storage Info</dt><dd className="font-medium">{viewing.storageInfo}</dd></div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleteMutation.mutate(deleting.id)}
        loading={deleteMutation.isPending}
        title="Delete Ingredient"
        message={`Remove "${deleting?.name}" from inventory?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
