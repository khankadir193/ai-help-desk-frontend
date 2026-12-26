import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';
import PublicRoute from './components/PublicRoute/PublicRoute';
import AppLayout from './components/AppLayout/AppLayout';
import DashboardPage from './features/dashboard/pages/DashboardPage';
import TicketsPage from './features/tickets/pages/TicketsPage';
import TicketDetailPage from './features/tickets/pages/TicketDetailPage';
import TicketFormPage from './features/tickets/pages/TicketFormPage';
import AiAssistantPage from './features/aiAssistant/AiAssistantPage';
import KbOverviewPage from './features/knowledge-base/pages/KbOverviewPage';
import KbArticlesPage from './features/knowledge-base/pages/KbArticlesPage';
import KbCategoriesPage from './features/knowledge-base/pages/KbCategoriesPage';
import KbArticleDetailPage from './features/knowledge-base/pages/KbArticleDetailPage';
import KbArticleEditorPage from './features/knowledge-base/pages/KbArticleEditorPage';
import ReportsPage from './features/reports/pages/ReportsPage';
import SettingsLayout from './features/settings/pages/SettingsLayout';
import GeneralSettingsPage from './features/settings/pages/GeneralSettingsPage';
import ProfileSettingsPage from './features/settings/pages/ProfileSettingsPage';
import TeamSettingsPage from './features/settings/pages/TeamSettingsPage';
import NotificationsSettingsPage from './features/settings/pages/NotificationsSettingsPage';
import AiSettingsPage from './features/settings/pages/AiSettingsPage';
import TeamLayout from './features/team/pages/TeamLayout';
import TeamMembersPage from './features/team/pages/TeamMembersPage';
import TeamPerformancePage from './features/team/pages/TeamPerformancePage';
import RolesPermissionsPage from './features/team/pages/RolesPermissionsPage';
import InviteMemberPage from './features/team/pages/InviteMemberPage';
import AuthLayout from './layouts/AuthLayout/AuthLayout';
import LoginPage from './features/auth/pages/LoginPage';
import RegisterPage from './features/auth/pages/RegisterPage';
import ForgotPasswordPage from './features/auth/pages/ForgotPasswordPage';
import ResetPasswordPage from './features/auth/pages/ResetPasswordPage';
import AcceptInvitationPage from './features/auth/pages/AcceptInvitationPage';
import AppLoader from './components/feedback/AppLoader/AppLoader';
import RoleGuard from './components/RoleGuard/RoleGuard';
import AccessDenied from './components/AccessDenied/AccessDenied';
import { useAuth } from './features/auth/hooks/useAuth';
import { getHomeRoute } from './lib/accessControl';
import { getDefaultPage, canOpenPath } from './config/sections';
import './App.css';

function SettingsIndexRedirect() {
  const { user, role } = useAuth();
  const defaultPage = getDefaultPage('settings', user || role) || '/settings/profile';
  return <Navigate to={defaultPage} replace />;
}

function SettingsCatchAllRedirect() {
  const { user, role } = useAuth();
  const defaultPage = getDefaultPage('settings', user || role) || '/settings/profile';
  return <Navigate to={defaultPage} replace />;
}

function TeamIndexRedirect() {
  const { user, role } = useAuth();
  const actor = user || role;
  const canMembers = canOpenPath('/team', actor);
  if (canMembers) {
    return <TeamMembersPage />;
  }
  const defaultPage = getDefaultPage('team', actor);
  if (defaultPage && defaultPage !== '/team') {
    return <Navigate to={defaultPage} replace />;
  }
  return <AccessDenied featureName="team members" role={role} />;
}

function TeamCatchAllRedirect() {
  const { user, role } = useAuth();
  const defaultPage = getDefaultPage('team', user || role) || '/team';
  return <Navigate to={defaultPage} replace />;
}

function CategoriesRedirect() {
  const { user, role } = useAuth();
  const target = canOpenPath('/knowledge-base/categories', user || role)
    ? '/knowledge-base/categories'
    : (getDefaultPage('knowledge-base', user || role) || '/knowledge-base');
  return <Navigate to={target} replace />;
}

export default function App() {
  const { isAuthenticated, isLoading, user } = useAuth();

  // Polished global app loader while restoring auth session on initial load or refresh
  if (isLoading) {
    return <AppLoader message="Restoring session..." />;
  }

  return (
    <Routes>
      {/* Public Authentication Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/accept-invitation" element={<AcceptInvitationPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>
      <Route element={<PublicRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/signin" element={<LoginPage />} />
          <Route path="/signup" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* Protected Dashboard and Workspace Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route
            path="/"
            element={
              <RoleGuard feature="dashboard">
                <DashboardPage />
              </RoleGuard>
            }
          />
          <Route path="/categories" element={<CategoriesRedirect />} />
          <Route
            path="/tickets"
            element={
              <RoleGuard feature="tickets">
                <TicketsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/tickets/new"
            element={
              <RoleGuard feature="ticket_creation">
                <TicketFormPage mode="create" />
              </RoleGuard>
            }
          />
          <Route
            path="/tickets/:id/edit"
            element={
              <RoleGuard feature="ticket_edit">
                <TicketFormPage mode="edit" />
              </RoleGuard>
            }
          />
          <Route
            path="/tickets/:id"
            element={
              <RoleGuard feature="tickets">
                <TicketDetailPage />
              </RoleGuard>
            }
          />
          <Route
            path="/ai-assistant"
            element={
              <RoleGuard feature="ai_tools">
                <AiAssistantPage />
              </RoleGuard>
            }
          />
          <Route
            path="/ai-assistant/:ticketId"
            element={
              <RoleGuard feature="ai_tools">
                <AiAssistantPage />
              </RoleGuard>
            }
          />
          <Route
            path="/knowledge-base"
            element={
              <RoleGuard feature="knowledge_base">
                <KbOverviewPage />
              </RoleGuard>
            }
          />
          <Route
            path="/knowledge-base/articles"
            element={
              <RoleGuard feature="knowledge_base">
                <KbArticlesPage />
              </RoleGuard>
            }
          />
          <Route
            path="/knowledge-base/categories"
            element={
              <RoleGuard feature="kb-publish">
                <KbCategoriesPage />
              </RoleGuard>
            }
          />
          <Route
            path="/knowledge-base/articles/new"
            element={
              <RoleGuard feature="kb-editor">
                <KbArticleEditorPage mode="create" />
              </RoleGuard>
            }
          />
          <Route
            path="/knowledge-base/articles/:id/edit"
            element={
              <RoleGuard feature="kb-editor">
                <KbArticleEditorPage mode="edit" />
              </RoleGuard>
            }
          />
          <Route
            path="/knowledge-base/articles/:id"
            element={
              <RoleGuard feature="knowledge_base">
                <KbArticleDetailPage />
              </RoleGuard>
            }
          />
          <Route
            path="/reports"
            element={
              <RoleGuard feature="reports_analytics">
                <ReportsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/team"
            element={
              <RoleGuard feature="team">
                <TeamLayout />
              </RoleGuard>
            }
          >
            <Route index element={<TeamIndexRedirect />} />
            <Route
              path="performance"
              element={
                <RoleGuard feature="reports_analytics">
                  <TeamPerformancePage />
                </RoleGuard>
              }
            />
            <Route
              path="roles"
              element={
                <RoleGuard feature="roles_permissions">
                  <RolesPermissionsPage />
                </RoleGuard>
              }
            />
            <Route
              path="members/invite"
              element={
                <RoleGuard feature="member_management">
                  <InviteMemberPage />
                </RoleGuard>
              }
            />
            <Route path="*" element={<TeamCatchAllRedirect />} />
          </Route>
          <Route path="/settings" element={<SettingsLayout />}>
            <Route index element={<SettingsIndexRedirect />} />
            <Route
              path="general"
              element={
                <RoleGuard feature="workspace_settings">
                  <GeneralSettingsPage />
                </RoleGuard>
              }
            />
            <Route path="profile" element={<ProfileSettingsPage />} />
            <Route
              path="team"
              element={
                <RoleGuard feature="settings-team">
                  <TeamSettingsPage />
                </RoleGuard>
              }
            />
            <Route path="notifications" element={<NotificationsSettingsPage />} />
            <Route
              path="ai"
              element={
                <RoleGuard feature="settings-ai">
                  <AiSettingsPage />
                </RoleGuard>
              }
            />
            <Route path="*" element={<SettingsCatchAllRedirect />} />
          </Route>
        </Route>
      </Route>

      {/* Catch-all: redirects to home route if authenticated, otherwise to /signin */}
      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? getHomeRoute(user) : '/signin'} replace />}
      />
    </Routes>
  );
}
