import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { api } from "../../lib/api";
import type {
  Community,
  AnalyticsSummaryResponse,
  AnalyticsPerformanceResponse,
} from "../../types";
import "../../analytics.css";

const STATUS_LABELS: Record<string, string> = {
  awaiting_acknowledgement: "Awaiting acknowledgement",
  acknowledged: "Acknowledged",
  assigned: "Assigned",
  under_investigation: "Under investigation",
  planning_corrective_work: "Planning corrective work",
  work_scheduled: "Work scheduled",
  in_progress: "In progress",
  awaiting_resolution: "Awaiting resolution",
  resolved: "Resolved",
};

export default function AnalyticsDashboard() {
  const { user } = useAuth();

  const [communityId, setCommunityId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [communities, setCommunities] = useState<Community[]>([]);

  const [summary, setSummary] = useState<AnalyticsSummaryResponse | null>(null);
  const [performance, setPerformance] = useState<AnalyticsPerformanceResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Community[]>("/communities").then(setCommunities).catch(() => {});
  }, []);

  const fetchData = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (communityId) params.community_id = communityId;
    if (from) params.from = from;
    if (to) params.to = to;
    const qs = new URLSearchParams(params).toString();
    const suffix = qs ? `?${qs}` : "";

    Promise.all([
      api.get<AnalyticsSummaryResponse>(`/analytics/summary${suffix}`),
      api.get<AnalyticsPerformanceResponse>(`/analytics/performance${suffix}`),
    ])
      .then(([s, p]) => {
        setSummary(s);
        setPerformance(p);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [communityId, from, to]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function clearFilters() {
    setCommunityId("");
    setFrom("");
    setTo("");
  }

  if (loading && !summary) {
    return <div className="analytics-loading">Loading analytics...</div>;
  }

  if (!summary || !performance) {
    return <div className="analytics-empty">Unable to load analytics data.</div>;
  }

  const m = summary.metrics;
  const maxStatus = Math.max(...Object.values(summary.incident_statuses), 1);

  return (
    <div className="analytics-page">
      <h2>Monitoring Dashboard</h2>
      <p className="analytics-page-sub">
        Platform performance overview
        {summary.generated_at && (
          <> &middot; Generated {new Date(summary.generated_at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</>
        )}
      </p>

      {/* Filters */}
      {(user?.role === "admin" || user?.role === "moderator") && (
        <div className="analytics-filters">
          <select value={communityId} onChange={(e) => setCommunityId(e.target.value)}>
            <option value="">All communities</option>
            {communities.map((c) => (
              <option key={c.id} value={c.id}>{c.name}, {c.city}</option>
            ))}
          </select>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} title="From date" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} title="To date" />
          {(communityId || from || to) && (
            <button className="analytics-clear-btn" onClick={clearFilters}>Clear filters</button>
          )}
        </div>
      )}

      {/* Metric cards */}
      <div className="analytics-metrics">
        <div className="analytics-metric-card highlight">
          <div className="analytics-metric-value">{m.total_reports}</div>
          <div className="analytics-metric-label">Total Reports</div>
        </div>
        <div className="analytics-metric-card highlight">
          <div className="analytics-metric-value">{m.total_incidents}</div>
          <div className="analytics-metric-label">Total Incidents</div>
        </div>
        <div className="analytics-metric-card warn">
          <div className="analytics-metric-value">{m.unacknowledged}</div>
          <div className="analytics-metric-label">Unacknowledged</div>
        </div>
        <div className="analytics-metric-card">
          <div className="analytics-metric-value">{m.under_investigation}</div>
          <div className="analytics-metric-label">Under Investigation</div>
        </div>
        <div className="analytics-metric-card">
          <div className="analytics-metric-value">{m.work_in_progress}</div>
          <div className="analytics-metric-label">Work in Progress</div>
        </div>
        <div className="analytics-metric-card success">
          <div className="analytics-metric-value">{m.resolved_incidents}</div>
          <div className="analytics-metric-label">Resolved</div>
        </div>
        <div className="analytics-metric-card">
          <div className="analytics-metric-value">{m.feedback_received}</div>
          <div className="analytics-metric-label">Feedback Received</div>
        </div>
        <div className={`analytics-metric-card ${m.requiring_review > 0 ? "danger" : ""}`}>
          <div className="analytics-metric-value">{m.requiring_review}</div>
          <div className="analytics-metric-label">Requiring Review</div>
        </div>
      </div>

      {/* Reports vs Incidents */}
      <div className="analytics-section">
        <h3>Reports vs Incidents</h3>
        <div className="analytics-comparison">
          <div className="analytics-compare-col">
            <h4>Reports</h4>
            <div className="analytics-compare-row">
              <span>Total submitted</span>
              <span className="analytics-compare-value">{summary.reports_vs_incidents.total_reports}</span>
            </div>
            <div className="analytics-compare-row">
              <span>Linked to incidents</span>
              <span className="analytics-compare-value">{summary.reports_vs_incidents.reports_linked}</span>
            </div>
            <div className="analytics-compare-row">
              <span>Pending moderation</span>
              <span className="analytics-compare-value">{summary.reports_vs_incidents.reports_pending_moderation}</span>
            </div>
          </div>
          <div className="analytics-compare-col">
            <h4>Incidents</h4>
            <div className="analytics-compare-row">
              <span>Total created</span>
              <span className="analytics-compare-value">{summary.reports_vs_incidents.total_incidents}</span>
            </div>
            <div className="analytics-compare-row">
              <span>With multiple reports</span>
              <span className="analytics-compare-value">{summary.reports_vs_incidents.incidents_with_multiple_reports}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Incident status overview */}
      <div className="analytics-section">
        <h3>Incident Status Overview</h3>
        <div className="analytics-status-bars">
          {Object.entries(summary.incident_statuses).map(([status, count]) => (
            <div key={status} className="analytics-status-row">
              <span className="analytics-status-label">{STATUS_LABELS[status] || status.replace(/_/g, " ")}</span>
              <div className="analytics-status-bar-wrap">
                <div
                  className={`analytics-status-bar ${status}`}
                  style={{ width: `${(count / maxStatus) * 100}%` }}
                />
              </div>
              <span className="analytics-status-count">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Two-column: Community comparison + Category distribution */}
      <div className="analytics-two-col">
        <div className="analytics-section">
          <h3>Community Comparison</h3>
          <div className="analytics-table-wrap">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Community</th>
                  <th className="num">Reports</th>
                  <th className="num">Incidents</th>
                  <th className="num">Unresolved</th>
                  <th className="num">Resolved</th>
                  <th className="num">Recurring</th>
                </tr>
              </thead>
              <tbody>
                {summary.community_stats.map((c) => (
                  <tr key={c.community_id}>
                    <td>{c.community_name}</td>
                    <td className="num">{c.reports}</td>
                    <td className="num">{c.incidents}</td>
                    <td className="num">{c.unresolved}</td>
                    <td className="num">{c.resolved}</td>
                    <td className={`num ${c.recurring > 0 ? "recurring-cell" : ""}`}>{c.recurring}</td>
                  </tr>
                ))}
                {summary.community_stats.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--gray-400)" }}>No data</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="analytics-section">
          <h3>Category Distribution</h3>
          <div className="analytics-table-wrap">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="num">Reports</th>
                  <th className="num">Incidents</th>
                </tr>
              </thead>
              <tbody>
                {summary.category_stats.map((cat) => (
                  <tr key={cat.category_id}>
                    <td>{cat.category_name}</td>
                    <td className="num">{cat.reports}</td>
                    <td className="num">{cat.incidents}</td>
                  </tr>
                ))}
                {summary.category_stats.length === 0 && (
                  <tr><td colSpan={3} style={{ textAlign: "center", color: "var(--gray-400)" }}>No data</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Institutional response performance */}
      <div className="analytics-section">
        <h3>Institutional Response Performance</h3>
        <div className="analytics-perf-grid">
          <div className="analytics-perf-card">
            <div className="analytics-perf-value">
              {performance.acknowledgement.avg_hours != null ? performance.acknowledgement.avg_hours : "—"}
              {performance.acknowledgement.avg_hours != null && <span className="analytics-perf-unit"> hrs</span>}
            </div>
            <div className="analytics-perf-label">Avg Acknowledgement Time</div>
          </div>
          <div className="analytics-perf-card">
            <div className="analytics-perf-value">
              {performance.acknowledgement.median_hours != null ? performance.acknowledgement.median_hours : "—"}
              {performance.acknowledgement.median_hours != null && <span className="analytics-perf-unit"> hrs</span>}
            </div>
            <div className="analytics-perf-label">Median Acknowledgement</div>
          </div>
          <div className="analytics-perf-card">
            <div className="analytics-perf-value">
              {performance.acknowledgement.total_awaiting}
            </div>
            <div className="analytics-perf-label">Still Awaiting</div>
          </div>
          <div className="analytics-perf-card">
            <div className="analytics-perf-value">
              {performance.assignment.avg_hours != null ? performance.assignment.avg_hours : "—"}
              {performance.assignment.avg_hours != null && <span className="analytics-perf-unit"> hrs</span>}
            </div>
            <div className="analytics-perf-label">Avg Assignment Time</div>
          </div>
          <div className="analytics-perf-card">
            <div className="analytics-perf-value">
              {performance.resolution.total_resolved}
            </div>
            <div className="analytics-perf-label">Total Resolved</div>
          </div>
          <div className="analytics-perf-card">
            <div className="analytics-perf-value">
              {performance.resolution.avg_hours != null ? performance.resolution.avg_hours : "—"}
              {performance.resolution.avg_hours != null && <span className="analytics-perf-unit"> hrs</span>}
            </div>
            <div className="analytics-perf-label">Avg Resolution Time</div>
          </div>
        </div>
      </div>

      {/* Resident feedback distribution */}
      <div className="analytics-section">
        <h3>Resident Feedback</h3>
        <div className="analytics-fb-grid">
          <div className="analytics-fb-item resolved">
            <div className="analytics-fb-count">{performance.feedback.resolved}</div>
            <div className="analytics-fb-label">Resolved</div>
          </div>
          <div className="analytics-fb-item unresolved">
            <div className="analytics-fb-count">{performance.feedback.unresolved}</div>
            <div className="analytics-fb-label">Unresolved</div>
          </div>
          <div className="analytics-fb-item partly_improved">
            <div className="analytics-fb-count">{performance.feedback.partly_improved}</div>
            <div className="analytics-fb-label">Partly improved</div>
          </div>
          <div className="analytics-fb-item recurring">
            <div className="analytics-fb-count">{performance.feedback.recurring}</div>
            <div className="analytics-fb-label">Recurring</div>
          </div>
        </div>
        <div className="analytics-confirm-rate">
          Confirmation rate: <strong>{performance.feedback.confirmation_rate != null ? `${performance.feedback.confirmation_rate}%` : "—"}</strong>
          <span style={{ marginLeft: "0.5rem", fontSize: "12px", color: "var(--gray-400)" }}>
            ({performance.feedback.resolved} of {performance.feedback.total} confirmed resolved)
          </span>
        </div>
      </div>

      {/* Trends */}
      <div className="analytics-section">
        <h3>6-Month Trend</h3>
        <div className="analytics-table-wrap">
          <table className="analytics-trend-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Reports</th>
                <th>Incidents Created</th>
                <th>Acknowledged</th>
                <th>Resolved</th>
              </tr>
            </thead>
            <tbody>
              {performance.trends.map((t) => (
                <tr key={t.period}>
                  <td>{t.period}</td>
                  <td>{t.reports}</td>
                  <td>{t.incidents_created}</td>
                  <td>{t.incidents_acknowledged}</td>
                  <td>{t.incidents_resolved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent activity */}
      <div className="analytics-section">
        <h3>Recent Activity</h3>
        <div className="analytics-activity-list">
          {performance.recent_activity.map((a) => (
            <div key={a.id} className="analytics-activity-item">
              <span className="analytics-activity-type">{a.auditable_type}</span>
              <span className="analytics-activity-action">{a.action.replace(/_/g, " ")}</span>
              <span className="analytics-activity-meta">
                {a.user_name} &middot; {new Date(a.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          ))}
          {performance.recent_activity.length === 0 && (
            <div style={{ textAlign: "center", color: "var(--gray-400)", padding: "1rem", fontSize: "13px" }}>No recent activity</div>
          )}
        </div>
      </div>

      {/* Admin link to audit */}
      {user?.role === "admin" && (
        <div style={{ textAlign: "center", marginTop: "0.5rem" }}>
          <Link to="/analytics/audit" style={{ fontSize: "13px", color: "var(--primary)" }}>
            View full audit log &rarr;
          </Link>
        </div>
      )}
    </div>
  );
}
