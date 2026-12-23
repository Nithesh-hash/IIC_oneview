import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { ROLES } from './constants/roles';

import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { MembersPage } from './pages/MembersPage';
import { MemberProfilePage } from './pages/MemberProfilePage';
import { HierarchyPage } from './pages/HierarchyPage';
import { DomainsPage } from './pages/DomainsPage';
import { EventsPage } from './pages/EventsPage';
import { AttendancePage } from './pages/AttendancePage';
import { OdTrackingPage } from './pages/OdTrackingPage';
import { MeetingsPage } from './pages/MeetingsPage';
import { EngagementPage } from './pages/EngagementPage';
import { ReportsPage } from './pages/ReportsPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { SyncMonitorPage } from './pages/SyncMonitorPage';
import { SettingsPage } from './pages/SettingsPage';

function LoginGate() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <LoginPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginGate />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/hierarchy" element={<HierarchyPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/od-tracking" element={<OdTrackingPage />} />
              <Route path="/meetings" element={<MeetingsPage />} />
              <Route path="/settings" element={<SettingsPage />} />

              <Route
                element={
                  <ProtectedRoute
                    allowedRoles={[
                      ROLES.SYSTEM_ADMIN,
                      ROLES.SECRETARY,
                      ROLES.DOMAIN_HEAD,
                      ROLES.COORDINATOR,
                    ]}
                  />
                }
              >
                <Route path="/members" element={<MembersPage />} />
                <Route path="/members/:memberId" element={<MemberProfilePage />} />
                <Route path="/domains" element={<DomainsPage />} />
                <Route path="/engagement" element={<EngagementPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/integrations" element={<IntegrationsPage />} />
              </Route>

              <Route
                element={
                  <ProtectedRoute allowedRoles={[ROLES.SYSTEM_ADMIN, ROLES.SECRETARY]} />
                }
              >
                <Route path="/sync-monitor" element={<SyncMonitorPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
