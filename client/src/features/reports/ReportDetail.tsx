import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import type { ReportDetail as ReportDetailType, ReportAttachment, LocationResponse, ClarificationRequest, ReportUpdatesResponse, FeedbackEligibility, ResolutionFeedbackRecord } from "../../types";
import LocationCapture from "./LocationCapture";
import PhotoUpload from "./PhotoUpload";
import "../../report.css";
import "../../notifications.css";
import "../../feedback.css";

const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  verified: "Verified",
  assigned: "Assigned",
  in_progress: "In Progress",
  escalated: "Escalated",
  resolved: "Resolved",
  closed: "Closed",
};

export default function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ReportDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingLocation, setSavingLocation] = useState(false);
  const [clarResponse, setClarResponse] = useState("");
  const [clarSubmitting, setClarSubmitting] = useState<number | null>(null);
  const [updatesData, setUpdatesData] = useState<ReportUpdatesResponse | null>(null);
  const [fbEligibility, setFbEligibility] = useState<FeedbackEligibility | null>(null);
  const [fbOutcome, setFbOutcome] = useState("");
  const [fbExplanation, setFbExplanation] = useState("");
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbSuccess, setFbSuccess] = useState<ResolutionFeedbackRecord | null>(null);
  const [fbRevising, setFbRevising] = useState(false);
  const [fbReviseReason, setFbReviseReason] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<ReportDetailType>(`/reports/${id}`)
      .then(setReport)
      .catch(() => setError("Report not found or you do not have access."))
      .finally(() => setLoading(false));

    api
      .get<ReportUpdatesResponse>(`/reports/${id}/updates`)
      .then(setUpdatesData)
      .catch(() => {});

    api
      .get<FeedbackEligibility>(`/reports/${id}/feedback-eligibility`)
      .then(setFbEligibility)
      .catch(() => {});
  }, [id]);

  async function handleSaveLocation(lat: number, lng: number, accuracy: number | null, source: "gps" | "map_pin") {
    if (!report) return;
    setSavingLocation(true);
    try {
      const res = await api.post<LocationResponse>(`/reports/${report.id}/location`, {
        latitude: lat,
        longitude: lng,
        accuracy_metres: accuracy,
        source,
      });
      setReport({ ...report, location: res.location });
    } catch {
      // Keep existing state
    } finally {
      setSavingLocation(false);
    }
  }

  async function handleRemoveLocation() {
    if (!report) return;
    setSavingLocation(true);
    try {
      await api.delete(`/reports/${report.id}/location`);
      setReport({ ...report, location: null });
    } catch {
      // Keep existing state
    } finally {
      setSavingLocation(false);
    }
  }

  function handleAttachmentsChange(attachments: ReportAttachment[]) {
    if (!report) return;
    setReport({ ...report, attachments });
  }

  async function handleFeedbackSubmit() {
    if (!fbOutcome || !fbEligibility?.resolution || !id) return;
    setFbSubmitting(true);
    try {
      const res = await api.post<{ feedback: ResolutionFeedbackRecord }>(`/reports/${id}/feedback`, {
        resolution_id: fbEligibility.resolution.id,
        outcome: fbOutcome,
        explanation: fbExplanation || null,
      });
      setFbSuccess(res.feedback);
      setFbEligibility((prev) => prev ? { ...prev, current_feedback: res.feedback, has_current_feedback: true, feedback_history: [res.feedback, ...prev.feedback_history] } : prev);
    } catch { /* keep state */ }
    setFbSubmitting(false);
  }

  async function handleFeedbackRevise() {
    if (!fbOutcome || !fbEligibility?.current_feedback) return;
    setFbSubmitting(true);
    try {
      const res = await api.post<{ feedback: ResolutionFeedbackRecord }>(`/feedback/${fbEligibility.current_feedback.id}/revise`, {
        outcome: fbOutcome,
        explanation: fbExplanation || null,
        revision_reason: fbReviseReason || null,
      });
      setFbSuccess(res.feedback);
      setFbRevising(false);
      setFbEligibility((prev) => prev ? { ...prev, current_feedback: res.feedback, has_current_feedback: true, feedback_history: [res.feedback, ...prev.feedback_history] } : prev);
    } catch { /* keep state */ }
    setFbSubmitting(false);
  }

  async function handleClarResponse(clar: ClarificationRequest) {
    if (!clarResponse || clarResponse.length < 5) return;
    setClarSubmitting(clar.id);
    try {
      const res = await api.post<{ clarification: ClarificationRequest }>(
        `/clarifications/${clar.id}/respond`,
        { response: clarResponse }
      );
      if (report) {
        const updated = (report.clarifications || []).map((c) =>
          c.id === clar.id ? res.clarification : c
        );
        setReport({ ...report, clarifications: updated });
      }
      setClarResponse("");
    } catch { /* keep state */ }
    setClarSubmitting(null);
  }

  if (loading) {
    return <div className="reports-loading">Loading report...</div>;
  }

  if (error || !report) {
    return (
      <div className="reports-empty">
        <p>{error || "Report not found."}</p>
        <Link to="/my-reports" className="btn-primary" style={{ marginTop: "1rem" }}>
          Back to My Reports
        </Link>
      </div>
    );
  }

  return (
    <div className="report-detail-page">
      {/* Breadcrumb */}
      <div className="detail-breadcrumb">
        <Link to="/my-reports">My Reports</Link>
        <span className="detail-breadcrumb-sep">/</span>
        <span>{report.reference_number}</span>
      </div>

      {/* Report info card */}
      <div className="detail-card">
        <div className="detail-card-header">
          <div>
            <div className="detail-ref">{report.reference_number}</div>
            <span className={`status-badge status-${report.status}`}>
              {STATUS_LABELS[report.status] || report.status}
            </span>
          </div>
          <div className="detail-date">
            {new Date(report.created_at).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </div>
        </div>

        <div className="detail-fields">
          <div className="detail-field">
            <span className="detail-field-label">Category</span>
            <span>{report.category.name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-field-label">Community</span>
            <span>{report.community.name}, {report.community.city}</span>
          </div>
          <div className="detail-field">
            <span className="detail-field-label">Landmark</span>
            <span>{report.landmark}</span>
          </div>
          <div className="detail-field full">
            <span className="detail-field-label">Description</span>
            <span>{report.description}</span>
          </div>
        </div>
      </div>

      {/* Location section (M03) */}
      <div className="detail-card">
        <LocationCapture
          location={report.location}
          onSave={handleSaveLocation}
          onRemove={handleRemoveLocation}
          saving={savingLocation}
        />
      </div>

      {/* Photo evidence section (M03) */}
      <div className="detail-card">
        <PhotoUpload
          reportId={report.id}
          attachments={report.attachments}
          onAttachmentsChange={handleAttachmentsChange}
        />
      </div>

      {/* Clarification requests (M04) */}
      {report.clarifications && report.clarifications.length > 0 && (
        <div className="detail-card">
          <h3 className="detail-section-title">Clarification Requests</h3>
          <div className="clar-list">
            {report.clarifications.map((clar) => (
              <div key={clar.id} className="clar-item">
                <div className="clar-question">
                  <span className="clar-label">Moderator asked:</span>
                  <p>{clar.message}</p>
                </div>
                {clar.response ? (
                  <div className="clar-response">
                    <span className="clar-label">Your response:</span>
                    <p>{clar.response}</p>
                  </div>
                ) : (
                  <div className="clar-respond-form">
                    <span className="clar-label">Please respond:</span>
                    <textarea
                      value={clarSubmitting === clar.id ? clarResponse : clarResponse}
                      onChange={(e) => setClarResponse(e.target.value)}
                      placeholder="Type your response here (min 5 characters)..."
                      rows={3}
                      className="clar-textarea"
                    />
                    <button
                      onClick={() => handleClarResponse(clar)}
                      disabled={clarSubmitting === clar.id || clarResponse.length < 5}
                      className="clar-submit-btn"
                    >
                      {clarSubmitting === clar.id ? "Sending..." : "Send Response"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Incident updates (M06) */}
      {updatesData && (updatesData.incident_summary || updatesData.updates.length > 0) && (
        <div className="detail-card report-updates-section">
          <h3>Incident Updates</h3>

          {updatesData.incident_summary && (
            <div className="report-incident-summary">
              <div className="report-incident-ref">{updatesData.incident_summary.reference}</div>
              <div className="report-incident-title">{updatesData.incident_summary.title}</div>
              <div className="report-incident-status">
                Status: {updatesData.incident_summary.status}
                {updatesData.incident_summary.response_status && (
                  <> &middot; Response: {updatesData.incident_summary.response_status.replace(/_/g, " ")}</>
                )}
              </div>
            </div>
          )}

          {updatesData.updates.length > 0 ? (
            <div className="report-update-list">
              {updatesData.updates.map((u) => (
                <div key={`${u.type}-${u.id}`} className="report-update-item">
                  <div className="report-update-type">{u.type === "resolution" ? "Resolved" : "Progress"}</div>
                  <div className="report-update-summary">{u.summary}</div>
                  {u.actions_taken && <div className="report-update-summary">Actions: {u.actions_taken}</div>}
                  <div className="report-update-date">
                    {new Date(u.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: "13px", color: "var(--muted)" }}>
              Your report has been linked to an incident. Updates will appear here as the institution responds.
            </p>
          )}
        </div>
      )}

      {/* Resolution feedback (M07) */}
      {fbEligibility && (
        <div className="detail-card feedback-section">
          <h3>Resolution Feedback</h3>

          {!fbEligibility.eligible ? (
            <p className="feedback-not-eligible">{fbEligibility.reason}</p>
          ) : (
            <>
              {/* Resolution summary */}
              {fbEligibility.resolution && (
                <div className="feedback-resolution-card">
                  <div className="feedback-res-ref">{fbEligibility.resolution.incident_reference}</div>
                  <div className="feedback-res-title">{fbEligibility.resolution.incident_title}</div>
                  <div className="feedback-res-summary">{fbEligibility.resolution.resolution_summary}</div>
                  <div className="feedback-res-actions">Actions taken: {fbEligibility.resolution.actions_taken}</div>
                  <div className="feedback-res-date">
                    Resolved: {new Date(fbEligibility.resolution.resolution_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </div>
              )}

              {/* Show current feedback or form */}
              {fbSuccess ? (
                <div className="feedback-confirmation">
                  <div className="feedback-confirm-title">Feedback recorded</div>
                  <div className="feedback-confirm-text">
                    Thank you. Your response ({fbSuccess.outcome.replace(/_/g, " ")}) has been saved.
                    Reference: {fbSuccess.reference}
                  </div>
                </div>
              ) : fbEligibility.has_current_feedback && fbEligibility.current_feedback && !fbRevising ? (
                <div className="feedback-current">
                  <div className="feedback-current-header">
                    <span className="feedback-current-ref">{fbEligibility.current_feedback.reference}</span>
                    <span className="feedback-current-date">
                      {new Date(fbEligibility.current_feedback.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </div>
                  <span className={`feedback-outcome-badge ${fbEligibility.current_feedback.outcome}`}>
                    {fbEligibility.current_feedback.outcome.replace(/_/g, " ")}
                  </span>
                  {fbEligibility.current_feedback.explanation && (
                    <p className="feedback-current-explanation">{fbEligibility.current_feedback.explanation}</p>
                  )}
                  <button className="feedback-revise-btn" onClick={() => { setFbRevising(true); setFbOutcome(fbEligibility.current_feedback!.outcome); setFbExplanation(fbEligibility.current_feedback!.explanation || ""); }}>
                    Update My Feedback
                  </button>
                </div>
              ) : (
                <>
                  <p className="feedback-question">
                    {fbRevising ? "Update your feedback:" : "Has this problem been resolved?"}
                  </p>

                  <div className="feedback-options">
                    {[
                      { value: "resolved", label: "Resolved", desc: "The reported problem has been addressed." },
                      { value: "unresolved", label: "Unresolved", desc: "The reported problem has not been resolved." },
                      { value: "partly_improved", label: "Partly improved", desc: "The situation has improved, but the problem has not been fully resolved." },
                      { value: "recurring", label: "Recurring", desc: "The problem has returned after the reported resolution." },
                    ].map((opt) => (
                      <div key={opt.value} className={`feedback-option ${fbOutcome === opt.value ? "selected" : ""}`} onClick={() => setFbOutcome(opt.value)}>
                        <div className="feedback-option-radio">
                          {fbOutcome === opt.value && <div className="feedback-option-dot" />}
                        </div>
                        <div className="feedback-option-text">
                          <span className="feedback-option-label">{opt.label}</span>
                          <span className="feedback-option-desc">{opt.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <label className="feedback-explain-label">Tell us more about your experience (optional)</label>
                  <textarea
                    className="feedback-textarea"
                    value={fbExplanation}
                    onChange={(e) => setFbExplanation(e.target.value)}
                    placeholder="What has changed? What remains problematic?"
                    maxLength={3000}
                    rows={3}
                  />
                  <div className="feedback-char-count">{fbExplanation.length}/3000</div>

                  {fbRevising && (
                    <>
                      <label className="feedback-explain-label">Reason for updating (optional)</label>
                      <textarea
                        className="feedback-textarea"
                        value={fbReviseReason}
                        onChange={(e) => setFbReviseReason(e.target.value)}
                        placeholder="Why are you changing your response?"
                        maxLength={1000}
                        rows={2}
                      />
                    </>
                  )}

                  <div className="feedback-submit-area">
                    <button
                      className="feedback-submit-btn"
                      disabled={!fbOutcome || fbSubmitting}
                      onClick={fbRevising ? handleFeedbackRevise : handleFeedbackSubmit}
                    >
                      {fbSubmitting ? "Submitting..." : fbRevising ? "Update Feedback" : "Submit Feedback"}
                    </button>
                    {fbRevising && (
                      <button className="feedback-revise-btn" onClick={() => { setFbRevising(false); setFbOutcome(""); setFbExplanation(""); setFbReviseReason(""); }}>
                        Cancel
                      </button>
                    )}
                  </div>
                </>
              )}

              {/* Feedback history */}
              {fbEligibility.feedback_history.length > 1 && (
                <>
                  <div className="feedback-history-title">Previous feedback</div>
                  <div className="feedback-history-list">
                    {fbEligibility.feedback_history.filter((f) => !f.is_current).map((f) => (
                      <div key={f.id} className="feedback-history-item">
                        <span className="feedback-history-outcome">{f.outcome.replace(/_/g, " ")}</span>
                        {f.explanation && <span> — {f.explanation.substring(0, 80)}{f.explanation.length > 80 ? "..." : ""}</span>}
                        <div className="feedback-history-date">
                          {new Date(f.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* Summary footer */}
      <div className="detail-summary">
        <div className="detail-summary-item">
          <span className="detail-summary-label">Location</span>
          <span className={report.location ? "detail-summary-yes" : "detail-summary-no"}>
            {report.location ? `${report.location.source === "gps" ? "GPS" : "Map pin"} captured` : "Not added"}
          </span>
        </div>
        <div className="detail-summary-item">
          <span className="detail-summary-label">Photos</span>
          <span className={report.attachments.length > 0 ? "detail-summary-yes" : "detail-summary-no"}>
            {report.attachments.length > 0
              ? `${report.attachments.length} attached`
              : "None"}
          </span>
        </div>
      </div>
    </div>
  );
}
