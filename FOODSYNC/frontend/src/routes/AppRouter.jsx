import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { ROLES } from '../utils/constants';

import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';

import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { EventsPage } from '../pages/events/EventsPage';
import { PreparationPage } from '../pages/preparation/PreparationPage';
import { IngredientsPage } from '../pages/ingredients/IngredientsPage';
import { SurplusPage } from '../pages/surplus/SurplusPage';
import { DemandPage } from '../pages/demand/DemandPage';
import { VerificationPage } from '../pages/verification/VerificationPage';
import { AllocationPage } from '../pages/allocation/AllocationPage';
import { CollectionPage } from '../pages/collection/CollectionPage';
import { DistributionPage } from '../pages/distribution/DistributionPage';
import { SimulationPage } from '../pages/simulation/SimulationPage';
import { AnalyticsPage } from '../pages/analytics/AnalyticsPage';
import { NotificationsPage } from '../pages/notifications/NotificationsPage';
import { UsersPage } from '../pages/users/UsersPage';
import { SettingsPage } from '../pages/settings/SettingsPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/preparation" element={<PreparationPage />} />
            <Route path="/ingredients" element={<IngredientsPage />} />
            <Route path="/surplus" element={<SurplusPage />} />
            <Route path="/demand" element={<DemandPage />} />
            <Route path="/verification" element={<VerificationPage />} />
            <Route path="/allocation" element={<AllocationPage />} />
            <Route path="/collection" element={<CollectionPage />} />
            <Route path="/distribution" element={<DistributionPage />} />
            <Route path="/simulation" element={<SimulationPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />

            <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
              <Route path="/users" element={<UsersPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
