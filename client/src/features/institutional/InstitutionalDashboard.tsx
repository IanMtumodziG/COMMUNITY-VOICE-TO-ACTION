import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import type { Incident, InstitutionalStats, PaginatedResponse, Category, Community } from "../../types";
import "../../institutional.css";

const RESPONSE_LABELS: Record<string, string> = {
  awaiting_acknowledgement: "Awaiting Acknowledgement",
  acknowledged: "Acknowledged",
  assigned: "Assigned",
  under_investigation: "Under Investigation",
  planning_corrective_work: "Planning Work",
  work_scheduled: "Work Scheduled",
  in_progress: "In Progress",
  awaiting_resolution: "Awaiting Resolution",
  resolved: "Resolved",
};

export default function InstitutionalDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<InstitutionalStats | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [categories, setCategories] = useState<Category[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterCommunity, setFilterCommunity] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  useEffect(() => {
    api.get<InstitutionalStats>("/institutional/stats").then(setStats).catch(() => {});
    api.get<Category[]>("/categories").then(setCategories).catch(() => {});
    api.get<Community[]>("/communities").then(setCommunities).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (filterStatus) params.set("response_status", filterStatus);
    if (filterCommunity) params.set("community_id", filterCommunity);
    if (filterCategory) params.set("category_id", filterCategory);
    if (search) params.set("search", search);

    api
      .get<PaginatedResponse<Incident>>(`/institutional/queue?${params}`)
      .then((res) => {
        setIncidents(res.data);
        setLastPage(res.last_page);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, filterStatus, filterCommunity, filterCategory, search]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  return (
    <div className="inst-page">
      <div className="inst-header">
        <h1>Institutional Response</h1>
        <p className="inst-subtitle">{total} incident{total !== 1 ? "s" : ""} in scope</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="inst-stats">
          <button className={`inst-stat ${filterStatus === "" ? "active" : ""}`} onClick={() => { setFilterStatus(""); setPage(1); }}>
            <span className="inst-stat-value">{stats.total}</span>
            <span className="inst-stat-label">All</span>
          </button>
          <button className={`inst-stat ${filterStatus === "awaiting_acknowledgement" ? "active" : ""}`} onClick={() => { setFilterStatus("awaiting_acknowledgement"); setPage(1); }}>
            <span className="inst-stat-value">{stats.awaiting_acknowledgement}</span>
            <span className="inst-stat-label">Awaiting</span>
          </button>
          <button className={`inst-stat ${filterStatus === "acknowledged" ? "active" : ""}`} onClick={() => { setFilterStatus("acknowledged"); setPage(1); }}>
            <span className="inst-stat-value">{stats.acknowledged}</span>
            <span className="inst-stat-label">Acknowledged</span>
          </button>
          <button className={`inst-stat ${filterStatus === "assigned" ? "active" : ""}`} onClick={() => { setFilterStatus("assigned"); setPage(1); }}>
            <span className="inst-stat-value">{stats.assigned}</span>
            <span className="inst-stat-label">Assigned</span>
          </button>
          <button className={`inst-stat ${filterStatus === "under_investigation" ? "active" : ""}`} onClick={() => { setFilterStatus("under_investigation"); setPage(1); }}>
            <span className="inst-stat-value">{stats.under_investigation}</span>
            <span className="inst-stat-label">Investigating</span>
          </button>
          <button className={`inst-stat ${filterStatus === "in_progress" ? "active" : ""}`} onClick={() => { setFilterStatus("in_progress"); setPage(1); }}>
            <span className="inst-stat-value">{stats.in_progress}</span>
            <span className="inst-stat-label">In Progress</span>
          </button>
          <button className={`inst-stat ${filterStatus === "resolved" ? "active" : ""}`} onClick={() => { setFilterStatus("resolved"); setPage(1); }}>
            <span className="inst-stat-value">{stats.resolved}</span>
            <span className="inst-stat-label">Resolved</span>
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="inst-filters">
        <form onSubmit={handleSearch} className="inst-search-form">
          <input
            type="text"
            placeholder="Search by reference, title or location..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="inst-search-input"
          />
          <button type="submit" className="inst-search-btn">Search</button>
        </form>
        <select value={filterCommunity} onChange={(e) => { setFilterCommunity(e.target.value); setPage(1); }} className="inst-filter-select">
          <option value="">All communities</option>
          {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }} className="inst-filter-select">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* Queue table */}
      {loading ? (
        <div className="inst-loading">Loading incidents...</div>
      ) : incidents.length === 0 ? (
        <div className="inst-empty">No incidents match the current filters.</div>
      ) : (
        <div className="inst-table-wrap">
          <table className="inst-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Category</th>
                <th>Community</th>
                <th>Reports</th>
                <th>Assigned To</th>
                <th>Priority</th>
                <th>Response Status</th>
                <th>Updated</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((inc) => (
                <tr key={inc.id} className="inst-table-row" onClick={() => navigate(`/response/${inc.id}`)}>
                  <td className="inst-ref">{inc.reference}</td>
                  <td className="inst-title-cell">{inc.title.length > 35 ? inc.title.slice(0, 35) + "..." : inc.title}</td>
                  <td>{inc.category?.name}</td>
                  <td>{inc.community?.name}</td>
                  <td className="inst-center">{inc.reports_count ?? 0}</td>
                  <td>{inc.assignee?.name || <span className="inst-muted">Unassigned</span>}</td>
                  <td>
                    <span className={`priority-badge priority-${inc.priority || "normal"}`}>
                      {(inc.priority || "normal").charAt(0).toUpperCase() + (inc.priority || "normal").slice(1)}
                    </span>
                  </td>
                  <td>
                    <span className={`inst-badge inst-badge-${inc.response_status}`}>
                      {RESPONSE_LABELS[inc.response_status] || inc.response_status}
                    </span>
                  </td>
                  <td className="inst-date">{new Date(inc.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
                  <td className="inst-action-cell">
                    <span className="inst-open-link">Open</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {lastPage > 1 && (
        <div className="inst-pagination">
          <button className="btn-outline" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
          <span className="inst-page-info">Page {page} of {lastPage}</span>
          <button className="btn-outline" onClick={() => setPage((p) => Math.min(lastPage, p + 1))} disabled={page === lastPage}>Next</button>
        </div>
      )}
    </div>
  );
}
