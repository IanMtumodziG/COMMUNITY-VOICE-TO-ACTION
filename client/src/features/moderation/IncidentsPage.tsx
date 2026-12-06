import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import type { Incident, PaginatedResponse } from "../../types";
import "../../moderation.css";
import "../../institutional.css";

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (filterStatus) params.set("status", filterStatus);

    api
      .get<PaginatedResponse<Incident>>(`/moderation/incidents?${params}`)
      .then((res) => {
        setIncidents(res.data);
        setLastPage(res.last_page);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, filterStatus]);

  return (
    <div className="mod-page">
      <div className="mod-header">
        <h1>Incidents</h1>
        <p className="mod-subtitle">Grouped reports linked to the same water issue</p>
      </div>

      <div className="mod-filters">
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="mod-filter-select"
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {loading ? (
        <div className="mod-loading">Loading incidents...</div>
      ) : incidents.length === 0 ? (
        <div className="mod-empty">No incidents yet. Incidents are created when you link related reports together.</div>
      ) : (
        <div className="mod-table-wrap">
          <table className="mod-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Category</th>
                <th>Community</th>
                <th>Reports</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((inc) => (
                <tr key={inc.id} className="mod-table-row" onClick={() => navigate(`/review/incidents/${inc.id}`)}>
                  <td className="mod-ref">{inc.reference}</td>
                  <td>{inc.title}</td>
                  <td>{inc.category?.name}</td>
                  <td>{inc.community?.name}</td>
                  <td className="mod-center">{inc.reports_count ?? 0}</td>
                  <td>
                    <span className={`priority-badge priority-${inc.priority || "normal"}`}>
                      {(inc.priority || "normal").charAt(0).toUpperCase() + (inc.priority || "normal").slice(1)}
                    </span>
                  </td>
                  <td>
                    <span className={`mod-badge mod-badge-${inc.status}`}>
                      {inc.status.charAt(0).toUpperCase() + inc.status.slice(1)}
                    </span>
                  </td>
                  <td className="mod-date">
                    {new Date(inc.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {lastPage > 1 && (
        <div className="mod-pagination">
          <button className="btn-outline" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
          <span className="mod-page-info">Page {page} of {lastPage}</span>
          <button className="btn-outline" onClick={() => setPage((p) => Math.min(lastPage, p + 1))} disabled={page === lastPage}>Next</button>
        </div>
      )}
    </div>
  );
}
