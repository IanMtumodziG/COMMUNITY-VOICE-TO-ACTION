import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../../lib/api";
import type { ModerationReport, ModerationStats, PaginatedResponse, Category, Community } from "../../types";
import "../../moderation.css";

const REVIEW_LABELS: Record<string, string> = {
  pending: "Pending",
  in_review: "In Review",
  clarification: "Clarification",
  reviewed: "Reviewed",
  linked: "Linked",
  separate: "Separate",
};

export default function ModerationDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [reports, setReports] = useState<ModerationReport[]>([]);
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
    api.get<ModerationStats>("/moderation/stats").then(setStats).catch(() => {});
    api.get<Category[]>("/categories").then(setCategories).catch(() => {});
    api.get<Community[]>("/communities").then(setCommunities).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (filterStatus) params.set("review_status", filterStatus);
    if (filterCommunity) params.set("community_id", filterCommunity);
    if (filterCategory) params.set("category_id", filterCategory);
    if (search) params.set("search", search);

    api
      .get<PaginatedResponse<ModerationReport>>(`/moderation/queue?${params}`)
      .then((res) => {
        setReports(res.data);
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

  function handleFilterChange() {
    setPage(1);
  }

  return (
    <div className="mod-page">
      <div className="mod-header">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <h1>Review Queue</h1>
            <p className="mod-subtitle">{total} report{total !== 1 ? "s" : ""} in the system</p>
          </div>
          <Link to="/review/assisted" className="btn-primary" style={{ fontSize: "13px", padding: "0.5rem 1rem", whiteSpace: "nowrap" }}>
            + Assisted Report
          </Link>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="mod-stats">
          <button className={`mod-stat ${filterStatus === "" ? "active" : ""}`} onClick={() => { setFilterStatus(""); handleFilterChange(); }}>
            <span className="mod-stat-value">{stats.total}</span>
            <span className="mod-stat-label">All</span>
          </button>
          <button className={`mod-stat ${filterStatus === "pending" ? "active" : ""}`} onClick={() => { setFilterStatus("pending"); handleFilterChange(); }}>
            <span className="mod-stat-value">{stats.pending}</span>
            <span className="mod-stat-label">Pending</span>
          </button>
          <button className={`mod-stat ${filterStatus === "in_review" ? "active" : ""}`} onClick={() => { setFilterStatus("in_review"); handleFilterChange(); }}>
            <span className="mod-stat-value">{stats.in_review}</span>
            <span className="mod-stat-label">In Review</span>
          </button>
          <button className={`mod-stat ${filterStatus === "clarification" ? "active" : ""}`} onClick={() => { setFilterStatus("clarification"); handleFilterChange(); }}>
            <span className="mod-stat-value">{stats.clarification}</span>
            <span className="mod-stat-label">Clarification</span>
          </button>
          <button className={`mod-stat ${filterStatus === "linked" ? "active" : ""}`} onClick={() => { setFilterStatus("linked"); handleFilterChange(); }}>
            <span className="mod-stat-value">{stats.linked}</span>
            <span className="mod-stat-label">Linked</span>
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="mod-filters">
        <form onSubmit={handleSearch} className="mod-search-form">
          <input
            type="text"
            placeholder="Search by reference, landmark or description..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="mod-search-input"
          />
          <button type="submit" className="mod-search-btn">Search</button>
        </form>
        <select value={filterCommunity} onChange={(e) => { setFilterCommunity(e.target.value); handleFilterChange(); }} className="mod-filter-select">
          <option value="">All communities</option>
          {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); handleFilterChange(); }} className="mod-filter-select">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* Queue table */}
      {loading ? (
        <div className="mod-loading">Loading reports...</div>
      ) : reports.length === 0 ? (
        <div className="mod-empty">No reports match the current filters.</div>
      ) : (
        <div className="mod-table-wrap">
          <table className="mod-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Category</th>
                <th>Community</th>
                <th>Landmark</th>
                <th>Submitted</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id} className="mod-table-row" onClick={() => navigate(`/review/${r.id}`)}>
                  <td className="mod-ref">{r.reference_number}</td>
                  <td>{r.category.name}</td>
                  <td>{r.community.name}</td>
                  <td className="mod-landmark">{r.landmark.length > 40 ? r.landmark.slice(0, 40) + "..." : r.landmark}</td>
                  <td className="mod-date">{new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
                  <td>
                    <span className={`mod-badge mod-badge-${r.review_status}`}>
                      {REVIEW_LABELS[r.review_status] || r.review_status}
                    </span>
                  </td>
                  <td className="mod-action-cell">
                    <span className="mod-review-link">Review</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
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
