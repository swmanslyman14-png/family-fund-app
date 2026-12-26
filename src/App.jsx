import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { getDefaultRouteForRole } from './data/permissions';
import { AppShell } from './components/ui/AppShell';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { MembersPage } from './pages/MembersPage';
import { FamilyTreePage } from './pages/FamilyTreePage';
import { FinancePage } from './pages/FinancePage';
import { SubFundsPage } from './pages/SubFundsPage';
import { ReportsPage } from './pages/ReportsPage';
import { AIAnalyticsPage } from './pages/AIAnalyticsPage';
import { MyPortalPage } from './pages/MyPortalPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { GovernancePage } from './pages/GovernancePage';

function ProtectedShell({ titleKey, children }) {
  const { currentUser } = useAppState();
  if (!currentUser) return <Navigate to="/login" replace />;
  return <AppShell pageTitleKey={titleKey}>{children}</AppShell>;
}

function AppRoutes() {
  const { currentUser } = useAppState();
  const homePath = currentUser ? getDefaultRouteForRole(currentUser.role) : '/login';

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedShell titleKey="nav.dashboard">
            <DashboardPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/projects"
        element={
          <ProtectedShell titleKey="nav.projects">
            <ProjectsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/projects/:id"
        element={
          <ProtectedShell titleKey="nav.projects">
            <ProjectDetailPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/payments"
        element={
          <ProtectedShell titleKey="nav.payments">
            <PaymentsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/members"
        element={
          <ProtectedShell titleKey="nav.members">
            <MembersPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/family-tree"
        element={
          <ProtectedShell titleKey="nav.familyTree">
            <FamilyTreePage />
          </ProtectedShell>
        }
      />
      <Route
        path="/finance"
        element={
          <ProtectedShell titleKey="nav.finance">
            <FinancePage />
          </ProtectedShell>
        }
      />
      <Route
        path="/sub-funds"
        element={
          <ProtectedShell titleKey="nav.subFunds">
            <SubFundsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedShell titleKey="nav.reports">
            <ReportsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/ai-analytics"
        element={
          <ProtectedShell titleKey="nav.aiAnalytics">
            <AIAnalyticsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/my-portal"
        element={
          <ProtectedShell titleKey="nav.myPortal">
            <MyPortalPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedShell titleKey="nav.notifications">
            <NotificationsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/governance"
        element={
          <ProtectedShell titleKey="nav.governance">
            <GovernancePage />
          </ProtectedShell>
        }
      />
      <Route path="*" element={<Navigate to={homePath} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppStateProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <AppRoutes />
        </BrowserRouter>
      </AppStateProvider>
    </I18nProvider>
  );
}
