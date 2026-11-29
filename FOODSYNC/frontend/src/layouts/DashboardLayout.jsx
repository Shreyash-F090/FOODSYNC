import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FlaskConical,
  GitCompareArrows,
  HeartHandshake,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Package,
  RotateCcw,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  UtensilsCrossed,
  Wheat,
  X,
} from 'lucide-react';
import appConfig from '../config/appConfig';
import { ROLE_LABELS, ROLES } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { notificationService } from '../services/notificationService';
import { resetMockState } from '../services/mock/mockStore';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard }],
  },
  {
    title: 'Preparation Engine',
    items: [
      { label: 'Events', to: '/events', icon: CalendarDays },
      { label: 'Preparation Planner', to: '/preparation', icon: UtensilsCrossed },
      { label: 'Ingredients', to: '/ingredients', icon: Wheat },
    ],
  },
  {
    title: 'Surplus & Demand',
    items: [
      { label: 'Surplus Management', to: '/surplus', icon: Package },
      { label: 'Recipient Demand', to: '/demand', icon: HeartHandshake },
    ],
  },
  {
    title: 'Redistribution',
    items: [
      { label: 'Verification', to: '/verification', icon: ShieldCheck },
      { label: 'Redistribution', to: '/allocation', icon: GitCompareArrows },
      { label: 'Collection Tracking', to: '/collection', icon: Truck },
      { label: 'Distribution', to: '/distribution', icon: CheckCircle2 },
    ],
  },
  {
    title: 'Research',
    items: [
      { label: 'Simulation Lab', to: '/simulation', icon: FlaskConical },
      { label: 'Research Analytics', to: '/analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Notifications', to: '/notifications', icon: Bell, showBadge: true },
      { label: 'Users & Orgs', to: '/users', icon: Users, roles: [ROLES.ADMIN] },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

const ROUTE_LABELS = {
  '': 'Dashboard',
  events: 'Events',
  preparation: 'Preparation Planner',
  ingredients: 'Ingredients',
  surplus: 'Surplus Management',
  demand: 'Recipient Demand',
  verification: 'Food Verification',
  allocation: 'Intelligent Redistribution',
  collection: 'Collection Tracking',
  distribution: 'Distribution Confirmation',
  simulation: 'Research Simulation Lab',
  analytics: 'Research Analytics',
  notifications: 'Notifications',
  users: 'Users & Organisations',
  settings: 'Settings',
};

export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifRes } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationService.getNotifications(),
  });
  const unreadCount = (notifRes?.data || []).filter((n) => !n.read).length;

  const pathSegment = location.pathname.split('/').filter(Boolean)[0] || '';
  const currentBreadcrumb = ROUTE_LABELS[pathSegment] || 'Overview';

  const handleResetDemo = () => {
    resetMockState();
    queryClient.invalidateQueries();
    toast.info('Demo datasets restored to initial consistent snapshot.', 'Demo Data Reset');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderNav = (isMobile = false) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.roles || item.roles.includes(user?.role)
        );
        if (!visibleItems.length) return null;
        return (
          <div key={group.title}>
            {(!collapsed || isMobile) && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-secondary">
                {group.title}
              </p>
            )}
            <ul className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      onClick={() => isMobile && setMobileOpen(false)}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-primary text-white'
                            : 'text-ink-secondary hover:bg-secondary/50 hover:text-ink-primary'
                        } ${collapsed && !isMobile ? 'justify-center' : ''}`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {(!collapsed || isMobile) && (
                        <span className="flex-1 truncate">{item.label}</span>
                      )}
                      {item.showBadge && unreadCount > 0 && (!collapsed || isMobile) && (
                        <span className="rounded-full bg-accent text-ink-primary px-1.5 py-0.5 text-[10px] font-bold">
                          {unreadCount}
                        </span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-border bg-surface transition-all duration-200 shrink-0 sticky top-0 h-screen ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-border">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
              <Leaf className="h-4 w-4 text-secondary" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink-primary leading-none truncate">IFRMS</p>
                <p className="text-[11px] text-ink-secondary truncate mt-0.5">Food Resource Research</p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-md p-1 text-ink-secondary hover:bg-secondary/50 hover:text-ink-primary"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        {renderNav(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-ink-primary/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-surface h-full flex flex-col shadow-elevated z-10">
            <div className="h-16 flex items-center justify-between px-4 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-primary text-white flex items-center justify-center">
                  <Leaf className="h-4 w-4 text-secondary" />
                </div>
                <span className="font-bold text-sm text-ink-primary">IFRMS</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-ink-secondary hover:text-ink-primary"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-border px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-ink-secondary hover:bg-secondary/50"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
              <Link to="/" className="text-ink-secondary hover:text-primary hidden sm:inline">
                IFRMS
              </Link>
              <span className="text-ink-secondary/60 hidden sm:inline">/</span>
              <span className="font-semibold text-ink-primary truncate">{currentBreadcrumb}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {user?.organisationName && (
              <div className="hidden md:flex items-center gap-1.5 rounded-lg bg-background border border-border px-2.5 py-1 text-xs text-ink-secondary">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                <span className="max-w-[180px] truncate">{user.organisationName}</span>
              </div>
            )}

            {appConfig.isMockMode && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-lg bg-accent/15 border border-accent/40 px-2.5 py-1 text-xs font-medium text-ink-primary">
                <span>Demo Mode</span>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  title="Reset mock dataset to initial state"
                  className="text-primary hover:text-primary-hover ml-0.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <Link
              to="/notifications"
              className="relative rounded-lg p-2 text-ink-secondary hover:bg-secondary/50 hover:text-ink-primary"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-status-danger" />
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 hover:bg-background transition-colors"
              >
                <div className="h-7 w-7 rounded-full bg-primary text-white text-xs font-semibold flex items-center justify-center">
                  {(user?.name || 'U').charAt(0)}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-ink-primary max-w-[120px] truncate">
                    {user?.name}
                  </p>
                  <p className="text-[10px] text-ink-secondary">{ROLE_LABELS[user?.role] || user?.role}</p>
                </div>
              </button>

              {profileMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-surface shadow-elevated p-1.5 z-40"
                  onMouseLeave={() => setProfileMenuOpen(false)}
                >
                  <div className="px-3 py-2 border-b border-border">
                    <p className="text-xs font-semibold text-ink-primary">{user?.name}</p>
                    <p className="text-[11px] text-ink-secondary truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/settings"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-ink-primary hover:bg-secondary/40 mt-1"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Settings & Profile
                  </Link>
                  {appConfig.isMockMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleResetDemo();
                      }}
                      className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-ink-primary hover:bg-secondary/40"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Reset Demo Data
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-status-danger hover:bg-status-danger/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
