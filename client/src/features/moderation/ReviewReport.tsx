import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import AuthImage from "../../components/AuthImage";
import type { ModerationReport, RelatedMatch, Incident, PaginatedResponse } from "../../types";
import "../../moderation.css";
import "../../map.css";

const LocationMap = lazy(() => import("../../components/LocationMap"));

const REVIEW_LABELS: Record<string, string> = {
  pending: "Pending",
  in_review: "In Review",
  clarification: "Clarification",
  reviewed: "Reviewed",
  linked: "Linked",
  separate: "Separate",
};

const ATTACHMENT_BASE = "/api/v1/reports";

export default function ReviewReport() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [report, setReport] = useState<ModerationReport | null>(null);
  const [related, setRelated] = useState<RelatedMatch[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Decision form
  const [decision, setDecision] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [decisionError, setDecisionError] = useState("");

  // Clarification form
  const [clarMessage, setClarMessage] = useState("");
  const [clarSubmitting, setClarSubmitting] = useState(false);

  // Incident creation
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [incTitle, setIncTitle] = useState("");
  const [incSummary, setIncSummary] = useState("");
  const [incLocationDesc, setIncLocationDesc] = useState("");
  const [incLinkReason, setIncLinkReason] = useState("");
  const [selectedRelated, setSelectedRelated] = useState<number[]>([]);
  const [incPriority, setIncPriority] = useState("normal");
  const [incSubmitting, setIncSubmitting] = useState(false);

  // Link to existing incident
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkIncidentId, setLinkIncidentId] = useState("");
  const [linkReason, setLinkReason] = useState("");
  const [linkSubmitting, setLinkSubmitting] = useState(false);

  const loadReport = useCallback(async () => {
    try {
      const data = await api.get<ModerationReport>(`/moderation/reports/${id}`);
      setReport(data);
    } catch {
      setError("Failed to load report.");
    }
  }, [id]);

  const loadRelated = useCallback(async () => {
    try {
      const data = await api.get<RelatedMatch[]>(`/moderation/reports/${id}/related`);
      setRelated(data);
    } catch { /* ignore */ }
  }, [id]);

  const loadIncidents = useCallback(async () => {
    try {
      const data = await api.get<PaginatedResponse<Incident>>("/moderation/incidents?per_page=50");
      setIncidents(data.data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadReport(), loadRelated(), loadIncidents()]).finally(() =>
      setLoading(false)
    );
  }, [loadReport, loadRelated, loadIncidents]);

  async function handleDecision(e: React.FormEvent) {
    e.preventDefault();
    if (!report || !decision || !reason) return;
    setSubmitting(true);
    setDecisionError("");
    try {
      const res = await api.post<{ message: string; report: ModerationReport }>(
        `/moderation/reports/${report.id}/decide`,
        { decision, reason, version: report.version }
      );
      setReport(res.report);
      setDecision("");
      setReason("");
    } catch (err: any) {
      if (err.status === 409) {
        setDecisionError("Another moderator updated this report. Reloading...");
        await loadReport();
      } else {
        setDecisionError(err.message || "Failed to submit decision.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClarification(e: React.FormEvent) {
    e.preventDefault();
    if (!report || !clarMessage) return;
    setClarSubmitting(true);
    try {
      await api.post(`/moderation/reports/${report.id}/clarification`, {
        message: clarMessage,
      });
      setClarMessage("");
      await loadReport();
    } catch { /* ignore */ }
    setClarSubmitting(false);
  }

  async function handleCreateIncident(e: React.FormEvent) {
    e.preventDefault();
    if (!report) return;
    setIncSubmitting(true);
    try {
      const reportIds = [report.id, ...selectedRelated];
      await api.post("/moderation/incidents", {
        title: incTitle,
        category_id: report.category_id,
        community_id: report.community_id,
        location_description: incLocationDesc || null,
        summary: incSummary || null,
        priority: incPriority,
        report_ids: reportIds,
        link_reason: incLinkReason,
      });
      setShowIncidentForm(false);
      await loadReport();
    } catch { /* ignore */ }
    setIncSubmitting(false);
  }

  async function handleLinkToIncident(e: React.FormEvent) {
    e.preventDefault();
    if (!report || !linkIncidentId) return;
    setLinkSubmitting(true);
    try {
      await api.post(`/moderation/incidents/${linkIncidentId}/link`, {
        report_id: report.id,
        link_reason: linkReason,
        report_version: report.version,
      });
      setShowLinkForm(false);
      await loadReport();
    } catch { /* ignore */ }
    setLinkSubmitting(false);
  }

  if (loading) return <div className="mod-loading">Loading report...</div>;
  if (error || !report) return <div className="mod-empty">{error || "Report not found."}</div>;

  return (
    <div className="mod-page">
      {/* Breadcrumb */}
      <div className="mod-breadcrumb">
        <button className="mod-back-btn" onClick={() => navigate("/review")}>
          &larr; Back to Queue
        </button>
        <span className="mod-breadcrumb-ref">{report.reference_number}</span>
        <span className={`mod-badge mod-badge-${report.review_status}`}>
          {REVIEW_LABELS[report.review_status] || report.review_status}
        </span>
      </div>

      <div className="mod-review-layout">
        {/* Left column — report details */}
        <div className="mod-review-main">
          {/* Report info */}
          <div className="mod-card">
            <h2>Report Details</h2>
            <div className="mod-fields">
              <div className="mod-field">
                <span className="mod-field-label">Category</span>
                <span>{report.category.name}</span>
              </div>
              <div className="mod-field">
                <span className="mod-field-label">Community</span>
                <span>{report.community.name}</span>
              </div>
              <div className="mod-field">
                <span className="mod-field-label">Landmark</span>
                <span>{report.landmark}</span>
              </div>
              <div className="mod-field">
                <span className="mod-field-label">Submitted</span>
                <span>{new Date(report.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
              </div>
            </div>
            <div className="mod-desc-block">
              <span className="mod-field-label">Description</span>
              <p className="mod-desc-text">{report.description}</p>
            </div>
          </div>

          {/* Location */}
          {report.location && (
            <div className="mod-card">
              <h2>Location</h2>
              <div className="mod-fields">
                <div className="mod-field">
                  <span className="mod-field-label">Latitude</span>
                  <span>{report.location.latitude.toFixed(6)}</span>
                </div>
                <div className="mod-field">
                  <span className="mod-field-label">Longitude</span>
                  <span>{report.location.longitude.toFixed(6)}</span>
                </div>
                {report.location.accuracy_metres && (
                  <div className="mod-field">
                    <span className="mod-field-label">Accuracy</span>
                    <span>{report.location.accuracy_metres.toFixed(0)}m</span>
                  </div>
                )}
                <div className="mod-field">
                  <span className="mod-field-label">Source</span>
                  <span>{report.location.source === "gps" ? "GPS" : "Map Pin"}</span>
                </div>
              </div>
              <div style={{ marginTop: "0.75rem" }}>
                <Suspense fallback={<div style={{ padding: "1rem", fontSize: "13px", color: "var(--muted)" }}>Loading map...</div>}>
                  <LocationMap
                    latitude={report.location.latitude}
                    longitude={report.location.longitude}
                    accuracy={report.location.accuracy_metres}
                    popupText={`${report.reference_number} — ${report.category?.name || "Report"}`}
                  />
                </Suspense>
              </div>
            </div>
          )}

          {/* Photos */}
          {report.attachments && report.attachments.length > 0 && (
            <div className="mod-card">
              <h2>Photo Evidence ({report.attachments.length})</h2>
              <div className="mod-photo-grid">
                {report.attachments.map((att) => (
                  <div key={att.id} className="mod-photo-thumb">
                    <AuthImage
                      src={`${ATTACHMENT_BASE}/${report.id}/attachments/${att.id}/file`}
                      alt={att.original_filename}
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Clarification history */}
          {report.clarifications && report.clarifications.length > 0 && (
            <div className="mod-card">
              <h2>Clarification History</h2>
              <div className="mod-clar-list">
                {report.clarifications.map((c) => (
                  <div key={c.id} className="mod-clar-item">
                    <div className="mod-clar-q">
                      <span className="mod-clar-label">Moderator asked:</span>
                      <p>{c.message}</p>
                    </div>
                    {c.response ? (
                      <div className="mod-clar-a">
                        <span className="mod-clar-label">Resident responded:</span>
                        <p>{c.response}</p>
                        <span className="mod-clar-time">
                          {c.responded_at ? new Date(c.responded_at).toLocaleDateString("en-GB") : ""}
                        </span>
                      </div>
                    ) : (
                      <div className="mod-clar-pending">Awaiting response</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Decision history */}
          {report.moderation_decisions && report.moderation_decisions.length > 0 && (
            <div className="mod-card">
              <h2>Decision History</h2>
              <div className="mod-decision-list">
                {report.moderation_decisions.map((d) => (
                  <div key={d.id} className="mod-decision-item">
                    <div className="mod-decision-header">
                      <span className={`mod-badge mod-badge-${d.decision}`}>
                        {REVIEW_LABELS[d.decision] || d.decision}
                      </span>
                      <span className="mod-decision-by">
                        by {d.moderator?.name || "Unknown"}
                      </span>
                      <span className="mod-decision-date">
                        {new Date(d.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </span>
                    </div>
                    <p className="mod-decision-reason">{d.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column — actions + related */}
        <div className="mod-review-sidebar">
          {/* Decision form */}
          <div className="mod-card">
            <h2>Make Decision</h2>
            <form onSubmit={handleDecision} className="mod-decision-form">
              <label>
                Decision
                <select value={decision} onChange={(e) => setDecision(e.target.value)} required>
                  <option value="">Select...</option>
                  <option value="reviewed">Mark Reviewed</option>
                  <option value="separate">Mark Separate</option>
                  <option value="flagged">Flag for Attention</option>
                </select>
              </label>
              <label>
                Reason
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain your decision (min 5 characters)..."
                  rows={3}
                  required
                  minLength={5}
                />
              </label>
              {decisionError && <div className="mod-form-error">{decisionError}</div>}
              <button type="submit" disabled={submitting || !decision || reason.length < 5}>
                {submitting ? "Submitting..." : "Submit Decision"}
              </button>
            </form>
          </div>

          {/* Clarification form */}
          <div className="mod-card">
            <h2>Request Clarification</h2>
            <form onSubmit={handleClarification} className="mod-decision-form">
              <label>
                Message to Resident
                <textarea
                  value={clarMessage}
                  onChange={(e) => setClarMessage(e.target.value)}
                  placeholder="What do you need the resident to clarify? (min 10 characters)"
                  rows={3}
                  required
                  minLength={10}
                />
              </label>
              <button type="submit" disabled={clarSubmitting || clarMessage.length < 10}>
                {clarSubmitting ? "Sending..." : "Send Clarification Request"}
              </button>
            </form>
          </div>

          {/* Incident actions */}
          <div className="mod-card">
            <h2>Incident Linking</h2>
            <div className="mod-incident-actions">
              <button className="mod-btn-secondary" onClick={() => { setShowIncidentForm(true); setShowLinkForm(false); }}>
                Create New Incident
              </button>
              <button className="mod-btn-secondary" onClick={() => { setShowLinkForm(true); setShowIncidentForm(false); }}>
                Link to Existing Incident
              </button>
            </div>

            {showIncidentForm && (
              <form onSubmit={handleCreateIncident} className="mod-decision-form" style={{ marginTop: "0.75rem" }}>
                <label>
                  Incident Title
                  <input type="text" value={incTitle} onChange={(e) => setIncTitle(e.target.value)} required minLength={5} />
                </label>
                <label>
                  Location Description
                  <input type="text" value={incLocationDesc} onChange={(e) => setIncLocationDesc(e.target.value)} />
                </label>
                <label>
                  Summary
                  <textarea value={incSummary} onChange={(e) => setIncSummary(e.target.value)} rows={2} />
                </label>
                <label>
                  Priority
                  <select value={incPriority} onChange={(e) => setIncPriority(e.target.value)}>
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </label>
                <label>
                  Link Reason
                  <textarea value={incLinkReason} onChange={(e) => setIncLinkReason(e.target.value)} rows={2} required minLength={5} placeholder="Why are these reports related?" />
                </label>
                {related.length > 0 && (
                  <fieldset className="mod-related-select">
                    <legend>Include related reports</legend>
                    {related.map((r) => (
                      <label key={r.report.id} className="mod-related-check">
                        <input
                          type="checkbox"
                          checked={selectedRelated.includes(r.report.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedRelated((s) => [...s, r.report.id]);
                            } else {
                              setSelectedRelated((s) => s.filter((x) => x !== r.report.id));
                            }
                          }}
                        />
                        <span>{r.report.reference_number} — score {r.score}</span>
                      </label>
                    ))}
                  </fieldset>
                )}
                <button type="submit" disabled={incSubmitting || incTitle.length < 5 || incLinkReason.length < 5}>
                  {incSubmitting ? "Creating..." : "Create Incident"}
                </button>
              </form>
            )}

            {showLinkForm && (
              <form onSubmit={handleLinkToIncident} className="mod-decision-form" style={{ marginTop: "0.75rem" }}>
                <label>
                  Select Incident
                  <select value={linkIncidentId} onChange={(e) => setLinkIncidentId(e.target.value)} required>
                    <option value="">Choose...</option>
                    {incidents.map((inc) => (
                      <option key={inc.id} value={inc.id}>
                        {inc.reference} — {inc.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Link Reason
                  <textarea value={linkReason} onChange={(e) => setLinkReason(e.target.value)} rows={2} required minLength={5} placeholder="Why does this report belong to this incident?" />
                </label>
                <button type="submit" disabled={linkSubmitting || !linkIncidentId || linkReason.length < 5}>
                  {linkSubmitting ? "Linking..." : "Link to Incident"}
                </button>
              </form>
            )}
          </div>

          {/* Related reports */}
          {related.length > 0 && (
            <div className="mod-card">
              <h2>Related Reports ({related.length})</h2>
              <div className="mod-related-list">
                {related.map((r) => (
                  <div key={r.report.id} className="mod-related-item" onClick={() => navigate(`/review/${r.report.id}`)}>
                    <div className="mod-related-header">
                      <span className="mod-ref">{r.report.reference_number}</span>
                      <span className="mod-related-score">Score: {r.score}</span>
                    </div>
                    <p className="mod-related-desc">{r.report.landmark}</p>
                    <div className="mod-related-reasons">
                      {r.reasons.map((reason, i) => (
                        <span key={i} className="mod-reason-tag">{reason}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
