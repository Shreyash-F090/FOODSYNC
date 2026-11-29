import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  GitCompareArrows,
  HeartHandshake,
  Package,
  ShieldCheck,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import { analyticsService } from '../../services/analyticsService';
import { CHART_COLORS } from '../../utils/constants';
import { formatDate, formatNumber, formatQty, getDeadlineStatus } from '../../utils/formatters';
import { PageHeader } from '../../components/common/PageHeader';
import { DemoBanner } from '../../components/common/DemoBanner';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton';
import { ErrorState } from '../../components/feedback/ErrorState';

export function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => analyticsService.getDashboardOverview(),
  });

  if (isLoading) return <LoadingSkeleton cards={8} rows={6} />;
  if (isError) return <ErrorState message={error?.message} onRetry={refetch} />;

  const overview = data.data;
  const s = overview.summary;

  const prepVsActualData = overview.evaluations.map((e) => ({
    name: e.eventName.split(' ').slice(0, 2).join(' '),
    Prepared: e.actualPreparedKg,
    Consumed: e.actualConsumedKg,
    Predicted: e.predictedKg,
  }));

  const eligibilityPieData = [
    { name: 'Verified Eligible', value: s.verifiedEligibleKg, color: CHART_COLORS.success },
    { name: 'Verified Ineligible', value: s.verifiedIneligibleKg, color: CHART_COLORS.danger },
    { name: 'Pending Verification', value: s.pendingVerificationKg, color: CHART_COLORS.warning },
  ].filter((d) => d.value > 0);

  const demandVsAvailableData = [
    {
      metric: 'Current Cycle',
      'Pending Demand (kg)': s.pendingDemandKg,
      'Available Eligible Surplus (kg)': s.availableEligibleNowKg,
      'Allocated So Far (kg)': s.foodAllocatedKg,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Operations & Research Dashboard"
        description="Unified telemetry across food preparation planning, surplus governance, human verification, redistribution, and fulfilment."
        actions={
          <>
            <Link to="/surplus" className="btn-secondary text-xs">
              Report Surplus
            </Link>
            <Link to="/allocation" className="btn-primary text-xs">
              Review Allocations
            </Link>
          </>
        }
      />

      <DemoBanner message="All KPIs, charts, and operational queues derive deterministically from the active mock store state. Mutations in any module update this dashboard immediately." />

      {/* 8 Summary KPI Cards (consistent units clearly displayed) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Events"
          value={s.totalEvents}
          unit="events"
          subtext="Planned, active & completed"
          icon={CalendarDays}
          tone="primary"
        />
        <StatCard
          label="Estimated Preparation"
          value={formatNumber(s.estimatedPreparationKg)}
          unit="kg"
          subtext="Derived from event menus & headcount"
          icon={UtensilsCrossed}
          tone="info"
        />
        <StatCard
          label="Reported Surplus"
          value={formatNumber(s.reportedSurplusKg)}
          unit="kg"
          subtext="Includes pending & ineligible batches"
          icon={Package}
          tone="warning"
        />
        <StatCard
          label="Verified Eligible Surplus"
          value={formatNumber(s.verifiedEligibleKg)}
          unit="kg"
          subtext={`${formatQty(s.availableEligibleNowKg)} currently unallocated`}
          icon={ShieldCheck}
          tone="success"
        />
        <StatCard
          label="Food Allocated"
          value={formatNumber(s.foodAllocatedKg)}
          unit="kg"
          subtext={`${s.eligibleUtilisationPct}% of verified eligible`}
          icon={GitCompareArrows}
          tone="primary"
        />
        <StatCard
          label="Food Collected"
          value={formatNumber(s.foodCollectedKg)}
          unit="kg"
          subtext="Physically picked up by recipients"
          icon={Truck}
          tone="info"
        />
        <StatCard
          label="Food Distributed"
          value={formatNumber(s.foodDistributedKg)}
          unit="kg"
          subtext="Confirmed distributed to beneficiaries"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Pending Recipient Demand"
          value={formatNumber(s.pendingDemandKg)}
          unit="kg"
          subtext={`${s.demandFulfilmentPct}% of total demand fulfilled`}
          icon={HeartHandshake}
          tone="danger"
        />
      </div>

      {/* 6 Dashboard Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <Card
          title="1. Food Preparation vs. Actual Consumption"
          subtitle="Evaluated historical events (kg)"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={prepVsActualData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E3" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#68736C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#68736C' }} unit=" kg" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Predicted" fill={CHART_COLORS.info} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Prepared" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Consumed" fill={CHART_COLORS.accent} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="2. Food Surplus Trends"
          subtitle="Monthly reported vs. verified eligible surplus (kg, illustrative)"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overview.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E3" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#68736C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#68736C' }} unit=" kg" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="reportedSurplusKg" name="Reported Surplus (kg)" stroke={CHART_COLORS.warning} strokeWidth={2} />
                <Line type="monotone" dataKey="verifiedEligibleKg" name="Verified Eligible (kg)" stroke={CHART_COLORS.success} strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="3. Eligible vs. Ineligible Food"
          subtitle="Human verification outcome breakdown (kg)"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={eligibilityPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={3}
                  label={({ name, value }) => `${name}: ${value} kg`}
                >
                  {eligibilityPieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${v} kg`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="4. Allocation, Collection & Distribution Trends"
          subtitle="Monthly stage-separated quantities (kg)"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overview.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E3" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#68736C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#68736C' }} unit=" kg" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="allocatedKg" name="Allocated (kg)" stroke={CHART_COLORS.primary} strokeWidth={2} />
                <Line type="monotone" dataKey="collectedKg" name="Collected (kg)" stroke={CHART_COLORS.info} strokeWidth={2} />
                <Line type="monotone" dataKey="distributedKg" name="Distributed (kg)" stroke={CHART_COLORS.success} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="5. Demand Fulfilment Overview"
          subtitle="Fulfilled vs. unmet demand per recipient organisation (kg)"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.demandByRecipient} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E3" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#68736C' }} unit=" kg" />
                <YAxis dataKey="recipient" type="category" width={110} tick={{ fontSize: 11, fill: '#202923' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="fulfilledKg" stackId="a" name="Fulfilled (kg)" fill={CHART_COLORS.success} />
                <Bar dataKey="unmetKg" stackId="a" name="Unmet (kg)" fill={CHART_COLORS.warning} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="6. Recipient Demand vs. Available Eligible Food"
          subtitle="Live supply-demand balance (kg)"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={demandVsAvailableData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E3" />
                <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#68736C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#68736C' }} unit=" kg" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Pending Demand (kg)" fill={CHART_COLORS.danger} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Available Eligible Surplus (kg)" fill={CHART_COLORS.success} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Allocated So Far (kg)" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Operational Lists Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card
          title="Pending Verification"
          subtitle={`${overview.pendingVerificationList.length} batch(es) require human review`}
          action={
            <Link to="/verification" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1">
              Open Queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {overview.pendingVerificationList.length === 0 ? (
            <p className="text-xs text-ink-secondary">All reported batches have been reviewed.</p>
          ) : (
            <ul className="divide-y divide-border">
              {overview.pendingVerificationList.map((item) => (
                <li key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink-primary truncate">{item.foodItem}</p>
                    <p className="text-[11px] text-ink-secondary">{item.donorName}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold text-ink-primary">{formatQty(item.quantity, item.unit)}</p>
                    <Badge>{item.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Upcoming Collection Deadlines"
          subtitle="Active pickups awaiting confirmation"
          action={
            <Link to="/collection" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1">
              Track <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {overview.upcomingCollections.length === 0 ? (
            <p className="text-xs text-ink-secondary">No pending collections.</p>
          ) : (
            <ul className="divide-y divide-border">
              {overview.upcomingCollections.map((col) => {
                const dl = getDeadlineStatus(col.collectionDeadline);
                return (
                  <li key={col.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink-primary truncate">{col.foodItem}</p>
                      <p className="text-[11px] text-ink-secondary truncate">{col.recipientName}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <Badge tone={dl.tone}>
                        <Clock className="h-3 w-3" /> {dl.label}
                      </Badge>
                      <p className="text-[11px] text-ink-secondary">{formatQty(col.quantityKg, col.unit)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title="Recent Events & Alerts"
          subtitle="Latest operational activity"
          action={
            <Link to="/notifications" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1">
              Alerts <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {overview.recentNotifications.slice(0, 4).map((n) => (
              <li key={n.id} className="py-2.5 flex items-start gap-2.5">
                <Bell className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${n.read ? 'text-ink-secondary' : 'text-accent'}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-ink-primary truncate">{n.title}</p>
                  <p className="text-[11px] text-ink-secondary line-clamp-1">{n.message}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs">
            <span className="text-ink-secondary">Next scheduled event:</span>
            <Link to="/events" className="font-medium text-primary hover:underline truncate max-w-[180px]">
              {overview.recentEvents[0]?.name} ({formatDate(overview.recentEvents[0]?.date)})
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
