import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import type { FeedbackStats, ResolutionFeedbackRecord, PaginatedResponse, Community } from "../../types";
import "../../feedback.css";

const OUTCOME_LABELS: Record<string, string> = {
  resolved: "Resolved",
  unresolved: "Unresolved",
  partly_improved: "Partly improved",
  recurring: "Recurring",
};

const REVIEW_LABELS: Record<string, string> = {
  pending: "Pending",
  awaiting_review: "Awaiting review",
  under_review: "Under review",
  clarification_requested: "Clarification requested",
  referred: "Referred",
  reviewed: "Reviewed",
  closed: "Closed",
};

export default function FeedbackDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<FeedbackStats | null>(null);
  const [queue, setQueue] = useState<ResolutionFeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [outcome, setOutcome] = useState("");
  const [reviewStatus, setReviewStatus] = useState("");
  const [communityId, setCommunityId] = useState("");
  const [search, setSearch] = useState("");
  const [communities, setCommunities] = useState<Community[]>([]);

  useEffect(() => {
    api.get<FeedbackStats>("/moderation/feedback/stats").then(setStats).catch(() => {});
    api.get<Community[]>("/communities").then(setCommunities).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (outcome) params.set("outcome", outcome);
    if (reviewStatus) params.set("review_status", reviewStatus);
    if (communityId) params.set("community_id", communityId);
    if (search) params.set("search", search);

    api
      .get<PaginatedResponse<ResolutionFeedbackRecord>>(`/moderation/feedback/queue?${params}`)
      .then((res) => {
        setQueue(res.data);
        setLastPage(res.last_page);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, outcome, reviewStatus, communityId, search]);

  function handleStatClick(filterOutcome: string) {
    setOutcome(filterOutcome === outcome ? "" : filterOutcome);
    setPage(1);
  }

  return (
    <div className="fbmod-page">
      <h1>Feedback Review</h1>

      {/* Stats */}
      {stats && (
        <div className="fbmod-stats">
          <div className={`fbmod-stat ${outcome === "" && reviewStatus === "" ? "active" : ""}`} onClick={() => { setOutcome(""); setReviewStatus(""); setPage(1); }}>
            <span className="fbmod-stat-count">{stats.total}</span>
            <span className="fbmod-stat-label">All</span>
          </div>
          <div className={`fbmod-stat ${reviewStatus === "awaiting_review" ? "active" : ""}`} onClick={() => { setReviewStatus(reviewStatus === "awaiting_review" ? "" : "awaiting_review"); setPage(1); }}>
            <span className="fbmod-stat-count">{stats.awaiting_review}</span>
            <span className="fbmod-stat-label">Awaiting</span>
          </div>
          <div className={`fbmod-stat ${outcome === "unresolved" ? "active" : ""}`} onClick={() => handleStatClick("unresolved")}>
            <span className="fbmod-stat-count">{stats.unresolved}</span>
            <span className="fbmod-stat-label">Unresolved</span>
          </div>
          <div className={`fbmod-stat ${outcome === "partly_improved" ? "active" : ""}`} onClick={() => handleStatClick("partly_improved")}>
            <span className="fbmod-stat-count">{stats.partly_improved}</span>
            <span className="fbmod-stat-label">Partly</span>
          </div>
          <div className={`fbmod-stat ${outcome === "recurring" ? "active" : ""}`} onClick={() => handleStatClick("recurring")}>
            <span className="fbmod-stat-count">{stats.recurring}</span>
            <span className="fbmod-stat-label">Recurring</span>
          </div>
          <div className={`fbmod-stat ${outcome === "resolved" ? "active" : ""}`} onClick={() => handleStatClick("resolved")}>
            <span className="fbmod-stat-count">{stats.resolved}</span>
            <span className="fbmod-stat-label">Resolved</span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="fbmod-filters">
        <input
          type="text"
          placeholder="Search reference..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select value={communityId} onChange={(e) => { setCommunityId(e.target.value); setPage(1); }}>
          <option value="">All communities</option>
          {communities.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select value={reviewStatus} onChange={(e) => { setReviewStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {Object.entries(REVIEW_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {/* Queue */}
      {loading ? (
        <div className="fbmod-loading">Loading feedback...</div>
      ) : queue.length === 0 ? (
        <div className="fbmod-empty">No feedback matching your filters.</div>
      ) : (
        <>
          <div className="fbmod-table-wrap">
            <table className="fbmod-table">
              <thead>
                <tr>
                  <th>Feedback</th>
                  <th>Report</th>
                  <th>Incident</th>
                  <th>Community</th>
                  <th>Outcome</th>
                  <th>Submitted</th>
                  <th>Review</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((fb) => (
                  <tr key={fb.id}>
                    <td><span className="fbmod-ref">{fb.reference}</span></td>
                    <td><span className="fbmod-ref">{fb.report?.reference_number}</span></td>
                    <td><span className="fbmod-ref">{fb.incident?.reference}</span></td>
                    <td>{fb.report?.community?.name || "—"}</td>
                    <td><span className={`feedback-outcome-badge ${fb.outcome}`}>{OUTCOME_LABELS[fb.outcome] || fb.outcome}</span></td>
                    <td>{new Date(fb.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
                    <td><span className={`fbmod-review-badge ${fb.review_status}`}>{REVIEW_LABELS[fb.review_status] || fb.review_status}</span></td>
                    <td>
                      <button className="fbmod-open-btn" onClick={() => navigate(`/review/feedback/${fb.id}`)}>Open</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {lastPage > 1 && (
            <div className="fbmod-pagination">
              <button className="btn-outline" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
              <span className="fbmod-page-info">Page {page} of {lastPage}</span>
              <button className="btn-outline" onClick={() => setPage((p) => Math.min(lastPage, p + 1))} disabled={page === lastPage}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
