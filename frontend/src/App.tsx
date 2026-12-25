import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Layout } from './components/layout/Layout';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './contexts/useAuth';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/auth';
import { CalendarPage } from './pages/calendar/CalendarPage';
import { ImportCalendarPage } from './pages/calendar/ImportCalendarPage';
import { GroupsPage } from './pages/groups/GroupsPage';
import { InvitePage } from './pages/groups/InvitePage';
import { KanbanPage } from './pages/kanban/KanbanPage';
import { LandingPage } from './pages/landing/LandingPage';
import { MeetingsPage } from './pages/meetings/MeetingsPage';
import { NotFoundPage } from './pages/not-found/NotFoundPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { SchedulerPage } from './pages/scheduler/SchedulerPage';
import { StatsPage } from './pages/stats/StatsPage';

function HomeRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return <div className="min-h-screen bg-brand-bg" aria-busy="true" />;
  }
  return isAuthenticated ? <Navigate to="/calendar" replace /> : <LandingPage />;
}

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/invite/:token" element={<InvitePage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/calendar/import" element={<ImportCalendarPage />} />
            <Route path="/groups" element={<GroupsPage />} />
            <Route path="/scheduler" element={<SchedulerPage />} />
            <Route path="/meetings" element={<MeetingsPage />} />
            <Route path="/groups/:id/meetings" element={<MeetingsPage />} />
            <Route path="/kanban" element={<KanbanPage />} />
            <Route path="/groups/:groupId/kanban" element={<KanbanPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>
        <Route element={<Layout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

export default App;
