import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { api } from "../../lib/api";
import type { Report, PaginatedResponse } from "../../types";
import "../../dashboard.css";

const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  verified: "Verified",
  assigned: "Assigned",
  in_progress: "In Progress",
  escalated: "Escalated",
  resolved: "Resolved",
  closed: "Closed",
};

function IconClipboard() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /></svg>;
}
function IconClock() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>;
}
function IconCheckCircle() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>;
}
function IconAlertCircle() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>;
}
function IconArrowRight() {
  return <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>;
}
function IconPlus() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>;
}
function IconShield() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>;
}
function IconSearch() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>;
}
function IconBell() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>;
}
function IconBarChart() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="20" x2="12" y2="10" /><line x1="18" y1="20" x2="18" y2="4" /><line x1="6" y1="20" x2="6" y2="16" /></svg>;
}

interface Engine {
  id: string;
  label: string;
  desc: string;
  icon: React.ReactNode;
  status: "active" | "planned";
  to?: string;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<PaginatedResponse<Report>>("/reports?page=1")
      .then((res) => {
        setReports(res.data.slice(0, 5));
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (!user) return null;

  const activeCount = reports.filter((r) =>
    ["submitted", "verified", "assigned", "in_progress"].includes(r.status)
  ).length;
  const resolvedCount = reports.filter((r) =>
    ["resolved", "closed"].includes(r.status)
  ).length;
  const escalatedCount = reports.filter((r) => r.status === "escalated").length;

  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening";

  const engines: Engine[] = [];

  if (user.role === "resident" || user.role === "admin") {
    engines.push({ id: "reporting", label: "Reporting", desc: "Submit and track water-service reports", icon: <IconClipboard />, status: "active", to: "/report" });
  }
  if (user.role === "moderator" || user.role === "admin") {
    engines.push({ id: "review", label: "Review", desc: "Verify, organise and triage incoming reports", icon: <IconSearch />, status: "active", to: "/review" });
  }
  if (user.role === "institutional_staff" || user.role === "admin") {
    engines.push({ id: "response", label: "Response", desc: "Manage acknowledgements and incident updates", icon: <IconShield />, status: "active", to: "/response" });
  }
  if (user.role === "moderator" || user.role === "institutional_staff" || user.role === "admin") {
    engines.push({ id: "analytics", label: "Analytics", desc: "Review operational trends and audit records", icon: <IconBarChart />, status: "active", to: "/analytics" });
  }
  engines.push({ id: "notifications", label: "Notifications", desc: "View report updates and account alerts", icon: <IconBell />, status: "active", to: "/notifications" });

  return (
    <div className="dash">
      {/* Welcome */}
      <div className="dash-welcome">
        <div>
          <h1 className="dash-title">{greeting}, {user.name.split(" ")[0]}</h1>
          <p className="dash-subtitle">
            {user.role === "resident"
              ? "Report water-service issues and track their progress."
              : "Manage and respond to community reports."}
          </p>
        </div>
        {user.role === "resident" && (
          <Link to="/report" className="dash-cta">
            <IconPlus /> Submit a Report
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="dash-stats">
        <div className="dash-stat-card">
          <div className="dash-stat-icon" style={{ background: "var(--accent-soft)", color: "var(--primary-dark)" }}>
            <IconClipboard />
          </div>
          <div>
            <div className="dash-stat-value">{total}</div>
            <div className="dash-stat-label">Total Reports</div>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon" style={{ background: "var(--status-warning-bg)", color: "var(--status-warning)" }}>
            <IconClock />
          </div>
          <div>
            <div className="dash-stat-value">{activeCount}</div>
            <div className="dash-stat-label">Active</div>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon" style={{ background: "var(--status-success-bg)", color: "var(--status-success)" }}>
            <IconCheckCircle />
          </div>
          <div>
            <div className="dash-stat-value">{resolvedCount}</div>
            <div className="dash-stat-label">Resolved</div>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon" style={{ background: "var(--status-danger-bg)", color: "var(--status-danger)" }}>
            <IconAlertCircle />
          </div>
          <div>
            <div className="dash-stat-value">{escalatedCount}</div>
            <div className="dash-stat-label">Escalated</div>
          </div>
        </div>
      </div>

      {/* Platform Engines */}
      <div className="dash-section">
        <div className="dash-section-header">
          <h2>Platform</h2>
        </div>
        <div className="dash-engines">
          {engines.map((engine) => {
            const isActive = engine.status === "active";
            const content = (
              <>
                <div className={`dash-engine-icon ${isActive ? "" : "planned"}`}>
                  {engine.icon}
                </div>
                <div className="dash-engine-body">
                  <div className="dash-engine-header">
                    <h3>{engine.label}</h3>
                    <span className={`dash-engine-badge ${engine.status}`}>
                      {isActive ? "Active" : "Planned"}
                    </span>
                  </div>
                  <p>{engine.desc}</p>
                </div>
                {isActive && engine.to && (
                  <div className="dash-engine-arrow"><IconArrowRight /></div>
                )}
              </>
            );

            return isActive && engine.to ? (
              <Link key={engine.id} to={engine.to} className="dash-engine-card">
                {content}
              </Link>
            ) : (
              <div key={engine.id} className={`dash-engine-card ${isActive ? "" : "planned"}`}>
                {content}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Reports */}
      <div className="dash-section">
        <div className="dash-section-header">
          <h2>Recent Reports</h2>
          {total > 5 && (
            <Link to="/my-reports" className="dash-view-all">
              View all <IconArrowRight />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="dash-loading">Loading...</div>
        ) : reports.length === 0 ? (
          <div className="dash-empty-card">
            <div className="dash-empty-icon"><IconClipboard /></div>
            <p>No reports yet</p>
            <span>Submit your first report to get started.</span>
            <Link to="/report" className="btn-primary" style={{ marginTop: "1rem" }}>
              Submit a Report
            </Link>
          </div>
        ) : (
          <div className="dash-report-list">
            {reports.map((report) => (
              <div key={report.id} className="dash-report-row">
                <div className="dash-report-main">
                  <div className="dash-report-ref">{report.reference_number}</div>
                  <div className="dash-report-title">
                    {report.description.length > 80 ? report.description.slice(0, 80) + "..." : report.description}
                  </div>
                  <div className="dash-report-meta">
                    <span>{report.category.name}</span>
                    <span className="dash-dot">&middot;</span>
                    <span>{report.community.name}</span>
                    <span className="dash-dot">&middot;</span>
                    <span>{new Date(report.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>
                </div>
                <span className={`status-badge status-${report.status}`}>
                  {STATUS_LABELS[report.status] || report.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
