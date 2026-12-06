import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { I18nProvider } from "./i18n/useI18n";
import LandingPage from "./features/landing/LandingPage";
import LoginPage from "./features/auth/LoginPage";
import RegisterPage from "./features/auth/RegisterPage";
import DashboardPage from "./features/dashboard/DashboardPage";
import ReportForm from "./features/reports/ReportForm";
import MyReports from "./features/reports/MyReports";
import ReportDetailPage from "./features/reports/ReportDetail";
import ModerationDashboard from "./features/moderation/ModerationDashboard";
import ReviewReport from "./features/moderation/ReviewReport";
import IncidentsPage from "./features/moderation/IncidentsPage";
import IncidentDetail from "./features/moderation/IncidentDetail";
import InstitutionalDashboard from "./features/institutional/InstitutionalDashboard";
import IncidentWorkspace from "./features/institutional/IncidentWorkspace";
import NotificationCentre from "./features/notifications/NotificationCentre";
import FeedbackDashboard from "./features/moderation/FeedbackDashboard";
import FeedbackDetail from "./features/moderation/FeedbackDetail";
import AnalyticsDashboard from "./features/analytics/AnalyticsDashboard";
import AuditReview from "./features/analytics/AuditReview";
import UserManagement from "./features/admin/UserManagement";
import TrackReport from "./features/pages/TrackReport";
import HelpSupport from "./features/pages/HelpSupport";
import MyAccount from "./features/pages/MyAccount";
import CommunityMap from "./features/map/CommunityMap";
import GuestReportForm from "./features/reports/GuestReportForm";
import AssistedReport from "./features/moderation/AssistedReport";
import AppShell from "./components/AppShell";
import type { ReactNode } from "react";

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "var(--font)", color: "#475569", fontSize: "14px" }}>
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <AppShell>{children}</AppShell>;
}

function GuestRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "var(--font)", color: "#475569", fontSize: "14px" }}>
        Loading...
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <I18nProvider>
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestRoute>
              <RegisterPage />
            </GuestRoute>
          }
        />
        <Route path="/track" element={<TrackReport />} />
        <Route path="/report-guest" element={<GuestReportForm />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report"
          element={
            <ProtectedRoute>
              <ReportForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-reports"
          element={
            <ProtectedRoute>
              <MyReports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/:id"
          element={
            <ProtectedRoute>
              <ReportDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/review"
          element={
            <ProtectedRoute>
              <ModerationDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/review/:id"
          element={
            <ProtectedRoute>
              <ReviewReport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/review/feedback"
          element={
            <ProtectedRoute>
              <FeedbackDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/review/feedback/:id"
          element={
            <ProtectedRoute>
              <FeedbackDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/review/assisted"
          element={
            <ProtectedRoute>
              <AssistedReport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/review/incidents"
          element={
            <ProtectedRoute>
              <IncidentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/review/incidents/:id"
          element={
            <ProtectedRoute>
              <IncidentDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationCentre />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <AnalyticsDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics/audit"
          element={
            <ProtectedRoute>
              <AuditReview />
            </ProtectedRoute>
          }
        />
        <Route
          path="/response"
          element={
            <ProtectedRoute>
              <InstitutionalDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/response/:id"
          element={
            <ProtectedRoute>
              <IncidentWorkspace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute>
              <UserManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/map"
          element={
            <ProtectedRoute>
              <CommunityMap />
            </ProtectedRoute>
          }
        />
        <Route
          path="/help"
          element={
            <ProtectedRoute>
              <HelpSupport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <MyAccount />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
    </I18nProvider>
  );
}
