import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, UserCheck, UserX } from 'lucide-react';
import { userService } from '../../services/userService';
import { ORG_TYPES, ROLE_LABELS } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/tables/DataTable';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

export function UsersPage() {
  const [activeTab, setActiveTab] = useState('users');
  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [newOrg, setNewOrg] = useState({ name: '', type: ORG_TYPES[0], city: 'Mumbai', contactEmail: '', capacityKg: 120 });

  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: usersRes, isLoading: usersLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => userService.getUsers(),
  });
  const { data: orgsRes, isLoading: orgsLoading } = useQuery({
    queryKey: ['organisations'],
    queryFn: () => userService.getOrganisations(),
  });

  const toggleStatus = useMutation({
    mutationFn: ({ id, status }) => userService.updateUser(id, { status }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(res.message);
    },
  });

  const addOrgMutation = useMutation({
    mutationFn: (payload) => userService.createOrganisation(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['organisations'] });
      toast.success(res.message);
      setOrgModalOpen(false);
      setNewOrg({ name: '', type: ORG_TYPES[0], city: 'Mumbai', contactEmail: '', capacityKg: 120 });
    },
  });

  const userColumns = [
    {
      key: 'name',
      label: 'User',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-ink-primary">{r.name}</p>
          <p className="text-xs text-ink-secondary">{r.email}</p>
        </div>
      ),
    },
    { key: 'role', label: 'Role', sortable: true, render: (r) => <Badge tone="primary">{ROLE_LABELS[r.role] || r.role}</Badge> },
    { key: 'organisationName', label: 'Organisation', sortable: true },
    { key: 'status', label: 'Account Status', sortable: true, render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Admin Action',
      render: (row) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            toggleStatus.mutate({
              id: row.id,
              status: row.status === 'Active' ? 'Suspended' : 'Active',
            })
          }
        >
          {row.status === 'Active' ? (
            <><UserX className="h-3.5 w-3.5" /> Suspend</>
          ) : (
            <><UserCheck className="h-3.5 w-3.5" /> Activate</>
          )}
        </Button>
      ),
    },
  ];

  const orgColumns = [
    {
      key: 'name',
      label: 'Organisation',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-ink-primary">{r.name}</p>
          <p className="text-xs text-ink-secondary">{r.contactEmail}</p>
        </div>
      ),
    },
    { key: 'type', label: 'Type', sortable: true, render: (r) => <Badge tone="primary">{r.type}</Badge> },
    { key: 'city', label: 'City', sortable: true },
    { key: 'capacityKg', label: 'Capacity', sortable: true, render: (r) => `${r.capacityKg || 0} kg` },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    { key: 'createdAt', label: 'Registered', render: (r) => formatDate(r.createdAt) },
  ];

  return (
    <div>
      <PageHeader
        title="User & Organisation Administration"
        description="Manage participating food providers, NGOs, community kitchens, verifiers, and account access."
        actions={
          <Button onClick={() => setOrgModalOpen(true)}>
            <Plus className="h-4 w-4" /> Register Organisation
          </Button>
        }
      />

      <div className="mb-5">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'users', label: 'Users', count: (usersRes?.data || []).length },
            { id: 'orgs', label: 'Organisations', count: (orgsRes?.data || []).length },
          ]}
        />
      </div>

      {activeTab === 'users' ? (
        <DataTable
          columns={userColumns}
          data={usersRes?.data || []}
          loading={usersLoading}
          searchPlaceholder="Search users by name, email, role..."
          searchKeys={['name', 'email', 'role', 'organisationName', 'status']}
        />
      ) : (
        <DataTable
          columns={orgColumns}
          data={orgsRes?.data || []}
          loading={orgsLoading}
          searchPlaceholder="Search organisations by name, type, city..."
          searchKeys={['name', 'type', 'city', 'contactEmail']}
        />
      )}

      <Modal
        open={orgModalOpen}
        onClose={() => setOrgModalOpen(false)}
        title="Register Participating Organisation"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOrgModalOpen(false)}>Cancel</Button>
            <Button
              loading={addOrgMutation.isPending}
              disabled={!newOrg.name.trim() || !newOrg.contactEmail.trim()}
              onClick={() => addOrgMutation.mutate({ ...newOrg, capacityKg: Number(newOrg.capacityKg) })}
            >
              <Building2 className="h-4 w-4" /> Save Organisation
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Organisation Name</label>
            <input value={newOrg.name} onChange={(e) => setNewOrg({ ...newOrg, name: e.target.value })} className="input-base" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Organisation Type</label>
              <select value={newOrg.type} onChange={(e) => setNewOrg({ ...newOrg, type: e.target.value })} className="input-base">
                {ORG_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Intake / Storage Capacity (kg)</label>
              <input type="number" value={newOrg.capacityKg} onChange={(e) => setNewOrg({ ...newOrg, capacityKg: e.target.value })} className="input-base" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">City</label>
              <input value={newOrg.city} onChange={(e) => setNewOrg({ ...newOrg, city: e.target.value })} className="input-base" />
            </div>
            <div>
              <label className="block font-medium mb-1">Contact Email</label>
              <input type="email" value={newOrg.contactEmail} onChange={(e) => setNewOrg({ ...newOrg, contactEmail: e.target.value })} className="input-base" />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
