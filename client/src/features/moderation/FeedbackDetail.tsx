import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import type { FeedbackDetailResponse, ResolutionFeedbackRecord, FeedbackReferralRecord } from "../../types";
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

export default function FeedbackDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<FeedbackDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Review form
  const [decision, setDecision] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewing, setReviewing] = useState(false);

  // Referral form
  const [showReferral, setShowReferral] = useState(false);
  const [referralReason, setReferralReason] = useState("");
  const [referring, setReferring] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<FeedbackDetailResponse>(`/moderation/feedback/${id}`)
      .then(setData)
      .catch(() => setError("Feedback not found."))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleReview() {
    if (!decision || !id) return;
    setReviewing(true);
    try {
      const res = await api.post<{ feedback: ResolutionFeedbackRecord }>(`/moderation/feedback/${id}/review`, {
        decision,
        notes: reviewNotes || null,
      });
      setData((prev) => prev ? { ...prev, feedback: res.feedback } : prev);
      setDecision("");
      setReviewNotes("");
    } catch { /* keep state */ }
    setReviewing(false);
  }

  async function handleReferral() {
    if (referralReason.length < 10 || !id) return;
    setReferring(true);
    try {
      await api.post<{ referral: FeedbackReferralRecord }>(`/moderation/feedback/${id}/referral`, {
        reason: referralReason,
      });
      // Refresh data
      const fresh = await api.get<FeedbackDetailResponse>(`/moderation/feedback/${id}`);
      setData(fresh);
      setShowReferral(false);
      setReferralReason("");
    } catch { /* keep state */ }
    setReferring(false);
  }

  if (loading) return <div className="fbmod-loading">Loading feedback...</div>;
  if (error || !data) return <div className="fbmod-empty">{error || "Feedback not found."}</div>;

  const fb = data.feedback;

  return (
    <div className="fbdetail-page">
      {/* Breadcrumb */}
      <div className="fbdetail-breadcrumb">
        <Link to="/review/feedback">Feedback Review</Link>
        <span className="fbdetail-breadcrumb-sep">/</span>
        <span>{fb.reference}</span>
      </div>

      {/* Feedback summary card */}
      <div className="fbdetail-card">
        <h3>Resident Feedback</h3>
        <div className="fbdetail-fields">
          <div className="fbdetail-field">
            <span className="fbdetail-field-label">Reference</span>
            <span className="fbdetail-field-value">{fb.reference}</span>
          </div>
          <div className="fbdetail-field">
            <span className="fbdetail-field-label">Outcome</span>
            <span className="fbdetail-field-value">
              <span className={`feedback-outcome-badge ${fb.outcome}`}>{OUTCOME_LABELS[fb.outcome] || fb.outcome}</span>
            </span>
          </div>
          <div className="fbdetail-field">
            <span className="fbdetail-field-label">Review Status</span>
            <span className="fbdetail-field-value">
              <span className={`fbmod-review-badge ${fb.review_status}`}>{REVIEW_LABELS[fb.review_status] || fb.review_status}</span>
            </span>
          </div>
          <div className="fbdetail-field">
            <span className="fbdetail-field-label">Submitted</span>
            <span className="fbdetail-field-value">
              {new Date(fb.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            </span>
          </div>
          <div className="fbdetail-field">
            <span className="fbdetail-field-label">Resident</span>
            <span className="fbdetail-field-value">{fb.user?.name || "—"}</span>
          </div>
          {fb.explanation && (
            <div className="fbdetail-field full">
              <span className="fbdetail-field-label">Explanation</span>
              <span className="fbdetail-field-value">{fb.explanation}</span>
            </div>
          )}
        </div>
      </div>

      {/* Original report card */}
      {fb.report && (
        <div className="fbdetail-card">
          <h3>Original Report</h3>
          <div className="fbdetail-fields">
            <div className="fbdetail-field">
              <span className="fbdetail-field-label">Report</span>
              <span className="fbdetail-field-value">{fb.report.reference_number}</span>
            </div>
            <div className="fbdetail-field">
              <span className="fbdetail-field-label">Community</span>
              <span className="fbdetail-field-value">{fb.report.community?.name || "—"}, {fb.report.community?.city || ""}</span>
            </div>
            <div className="fbdetail-field">
              <span className="fbdetail-field-label">Category</span>
              <span className="fbdetail-field-value">{fb.report.category?.name || "—"}</span>
            </div>
            <div className="fbdetail-field">
              <span className="fbdetail-field-label">Status</span>
              <span className="fbdetail-field-value">{fb.report.status}</span>
            </div>
            {fb.report.description && (
              <div className="fbdetail-field full">
                <span className="fbdetail-field-label">Description</span>
                <span className="fbdetail-field-value">{fb.report.description}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Institutional resolution card */}
      {fb.resolution && (
        <div className="fbdetail-card">
          <h3>Institutional Resolution</h3>
          <div className="fbdetail-fields">
            <div className="fbdetail-field">
              <span className="fbdetail-field-label">Incident</span>
              <span className="fbdetail-field-value">{fb.incident?.reference} — {fb.incident?.title}</span>
            </div>
            <div className="fbdetail-field">
              <span className="fbdetail-field-label">Incident Status</span>
              <span className="fbdetail-field-value">{fb.incident?.response_status?.replace(/_/g, " ") || fb.incident?.status}</span>
            </div>
            <div className="fbdetail-field full">
              <span className="fbdetail-field-label">Resolution Summary</span>
              <span className="fbdetail-field-value">{fb.resolution.resolution_summary}</span>
            </div>
            <div className="fbdetail-field full">
              <span className="fbdetail-field-label">Actions Taken</span>
              <span className="fbdetail-field-value">{fb.resolution.actions_taken}</span>
            </div>
            <div className="fbdetail-field">
              <span className="fbdetail-field-label">Resolution Date</span>
              <span className="fbdetail-field-value">
                {new Date(fb.resolution.resolution_date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Review actions */}
      <div className="fbdetail-card">
        <h3>Review Actions</h3>

        <div className="fbdetail-review-form">
          <label>Decision</label>
          <select value={decision} onChange={(e) => setDecision(e.target.value)}>
            <option value="">Select a decision...</option>
            <option value="acknowledged">Confirm feedback received</option>
            <option value="clarification_requested">Request clarification</option>
            <option value="flagged">Flag for further investigation</option>
            <option value="closed">Close review</option>
          </select>

          <label>Notes</label>
          <textarea
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
            placeholder="Review notes (optional)..."
            rows={3}
          />

          <div className="fbdetail-review-actions">
            <button className="feedback-submit-btn" disabled={!decision || reviewing} onClick={handleReview}>
              {reviewing ? "Saving..." : "Record Decision"}
            </button>
            <button className="feedback-revise-btn" onClick={() => setShowReferral(!showReferral)}>
              {showReferral ? "Cancel Referral" : "Create Referral"}
            </button>
          </div>
        </div>

        {/* Referral form */}
        {showReferral && (
          <div className="fbdetail-referral-form">
            <label className="feedback-explain-label" style={{ marginTop: "0.65rem" }}>Referral reason (min 10 characters)</label>
            <textarea
              value={referralReason}
              onChange={(e) => setReferralReason(e.target.value)}
              placeholder="Explain why this issue should be referred back to the institution..."
              rows={3}
            />
            <button className="feedback-submit-btn" disabled={referralReason.length < 10 || referring} onClick={handleReferral}>
              {referring ? "Creating..." : "Submit Referral"}
            </button>
          </div>
        )}
      </div>

      {/* Review history */}
      {fb.reviews && fb.reviews.length > 0 && (
        <div className="fbdetail-card">
          <h3>Review History</h3>
          <div className="fbdetail-review-list">
            {fb.reviews.map((r) => (
              <div key={r.id} className="fbdetail-review-item">
                <div className="fbdetail-review-decision">{r.decision.replace(/_/g, " ")}</div>
                {r.notes && <div className="fbdetail-review-notes">{r.notes}</div>}
                <div className="fbdetail-review-meta">
                  {r.moderator?.name} &middot; {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Referrals */}
      {fb.referrals && fb.referrals.length > 0 && (
        <div className="fbdetail-card">
          <h3>Follow-up Referrals</h3>
          {fb.referrals.map((ref) => (
            <div key={ref.id} className="fbdetail-review-item" style={{ marginBottom: "0.4rem" }}>
              <div className="fbdetail-review-decision">Referral — {ref.referral_status}</div>
              <div className="fbdetail-review-notes">{ref.reason}</div>
              <div className="fbdetail-review-meta">
                {ref.referrer?.name} &middot; {new Date(ref.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Feedback history (all submissions for this report) */}
      {data.feedback_history.length > 1 && (
        <div className="fbdetail-card">
          <h3>Resident Feedback History</h3>
          <div className="feedback-history-list">
            {data.feedback_history.map((f) => (
              <div key={f.id} className={`feedback-history-item ${f.is_current ? "current" : ""}`}>
                <span className="feedback-history-outcome">{f.outcome.replace(/_/g, " ")}</span>
                {f.is_current && <span style={{ fontSize: "11px", color: "var(--primary)", marginLeft: "0.3rem" }}>(current)</span>}
                {f.explanation && <span> — {f.explanation.substring(0, 100)}{f.explanation.length > 100 ? "..." : ""}</span>}
                <div className="feedback-history-date">
                  {f.reference} &middot; {new Date(f.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
