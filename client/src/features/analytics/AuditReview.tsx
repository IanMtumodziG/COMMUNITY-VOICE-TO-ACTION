import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import type { AuditLogEntry, PaginatedResponse } from "../../types";
import "../../analytics.css";

const AUDITABLE_TYPES = [
  "Report",
  "Incident",
  "ResolutionFeedback",
  "FeedbackReferral",
  "User",
];

export default function AuditReview() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [action, setAction] = useState("");
  const [auditableType, setAuditableType] = useState("");

  const fetchLogs = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { page: String(page) };
    if (search) params.search = search;
    if (from) params.from = from;
    if (to) params.to = to;
    if (action) params.action = action;
    if (auditableType) params.auditable_type = auditableType;

    const qs = new URLSearchParams(params).toString();

    api
      .get<PaginatedResponse<AuditLogEntry>>(`/analytics/audit?${qs}`)
      .then((res) => {
        setLogs(res.data);
        setLastPage(res.last_page);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, search, from, to, action, auditableType]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  }

  function clearFilters() {
    setSearch("");
    setFrom("");
    setTo("");
    setAction("");
    setAuditableType("");
    setPage(1);
  }

  return (
    <div className="audit-page">
      <div style={{ marginBottom: "0.5rem" }}>
        <Link to="/analytics" style={{ fontSize: "13px", color: "var(--primary)" }}>&larr; Back to Dashboard</Link>
      </div>

      <h2>Audit Log</h2>
      <p className="audit-page-sub">Review all system actions &middot; {total} entries</p>

      {/* Filters */}
      <form className="audit-filters" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          className="audit-search-input"
          placeholder="Search actions, types, reasons..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={auditableType} onChange={(e) => { setAuditableType(e.target.value); setPage(1); }}>
          <option value="">All types</option>
          {AUDITABLE_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Filter by action..."
          value={action}
          onChange={(e) => setAction(e.target.value)}
          style={{ maxWidth: "160px" }}
        />
        <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} title="From date" />
        <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} title="To date" />
        <button type="submit" className="analytics-clear-btn" style={{ background: "var(--primary)", color: "#fff", borderColor: "var(--primary)" }}>
          Search
        </button>
        {(search || from || to || action || auditableType) && (
          <button type="button" className="analytics-clear-btn" onClick={clearFilters}>Clear</button>
        )}
      </form>

      {/* Table */}
      {loading ? (
        <div className="analytics-loading">Loading audit log...</div>
      ) : (
        <>
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Type</th>
                  <th>ID</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: "nowrap", fontSize: "12px" }}>
                      {new Date(log.created_at).toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td>
                      {log.user?.name || "System"}
                      {log.user?.role && (
                        <span style={{ fontSize: "11px", color: "var(--gray-400)", marginLeft: "0.3rem" }}>
                          ({log.user.role})
                        </span>
                      )}
                    </td>
                    <td className="audit-action-cell">{log.action.replace(/_/g, " ")}</td>
                    <td><span className="audit-type-badge">{log.auditable_type}</span></td>
                    <td style={{ fontVariantNumeric: "tabular-nums" }}>{log.auditable_id}</td>
                    <td style={{ maxWidth: "240px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {log.reason || "—"}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "var(--gray-400)", padding: "2rem" }}>
                      No audit entries found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {lastPage > 1 && (
            <>
              <div className="audit-pagination">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                {Array.from({ length: Math.min(lastPage, 7) }, (_, i) => {
                  let p: number;
                  if (lastPage <= 7) {
                    p = i + 1;
                  } else if (page <= 4) {
                    p = i + 1;
                  } else if (page >= lastPage - 3) {
                    p = lastPage - 6 + i;
                  } else {
                    p = page - 3 + i;
                  }
                  return (
                    <button
                      key={p}
                      className={p === page ? "active" : ""}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </button>
                  );
                })}
                <button disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next</button>
              </div>
              <div className="audit-pagination-info">
                Page {page} of {lastPage} &middot; {total} entries
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
