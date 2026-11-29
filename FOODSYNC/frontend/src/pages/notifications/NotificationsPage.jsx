import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { notificationService } from '../../services/notificationService';
import { formatRelativeTime } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/feedback/EmptyState';

export function NotificationsPage() {
  const [filter, setFilter] = useState('ALL');
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationService.getNotifications(),
  });

  const readOne = useMutation({
    mutationFn: (id) => notificationService.markAsRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const readAll = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success(res.message);
    },
  });

  const notifications = useMemo(() => {
    const all = data?.data || [];
    if (filter === 'UNREAD') return all.filter((n) => !n.read);
    return all;
  }, [data, filter]);

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Operational alerts for surplus reports, human verification decisions, allocation offers, and collection deadlines."
        actions={
          <Button variant="secondary" size="sm" onClick={() => readAll.mutate()} loading={readAll.isPending}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <Button size="sm" variant={filter === 'ALL' ? 'primary' : 'secondary'} onClick={() => setFilter('ALL')}>
          All ({(data?.data || []).length})
        </Button>
        <Button size="sm" variant={filter === 'UNREAD' ? 'primary' : 'secondary'} onClick={() => setFilter('UNREAD')}>
          Unread ({(data?.data || []).filter((n) => !n.read).length})
        </Button>
      </div>

      <Card bodyClassName="p-0">
        {notifications.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" description="You are all caught up." />
        ) : (
          <ul className="divide-y divide-border">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  !n.read ? 'bg-secondary/20' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}
                    <Badge tone="primary">{n.type}</Badge>
                    <span className="text-xs text-ink-secondary">{formatRelativeTime(n.createdAt)}</span>
                  </div>
                  <p className="text-sm font-semibold text-ink-primary">{n.title}</p>
                  <p className="text-xs text-ink-secondary">{n.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {n.link && (
                    <Link to={n.link} className="btn-secondary text-xs py-1.5 px-3">
                      Open <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  {!n.read && (
                    <Button size="sm" variant="ghost" onClick={() => readOne.mutate(n.id)}>
                      Mark Read
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
