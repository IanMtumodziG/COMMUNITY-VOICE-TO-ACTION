import { useState, type FormEvent } from "react";
import { api } from "../../lib/api";
import { useI18n } from "../../i18n/useI18n";
import type { TrackResult } from "../../types";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  submitted: { label: "Submitted", className: "track-status submitted" },
  in_review: { label: "In Review", className: "track-status in-review" },
  clarification_requested: { label: "Clarification Requested", className: "track-status clarification" },
  verified: { label: "Verified", className: "track-status verified" },
  linked: { label: "Linked to Incident", className: "track-status linked" },
  resolved: { label: "Resolved", className: "track-status resolved" },
  rejected: { label: "Rejected", className: "track-status rejected" },
};

export default function TrackReport() {
  const { t } = useI18n();
  const [reference, setReference] = useState("");
  const [result, setResult] = useState<TrackResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = reference.trim();
    if (!trimmed) return;

    setError("");
    setResult(null);
    setLoading(true);

    try {
      const data = await api.get<TrackResult>(`/reports/track/${encodeURIComponent(trimmed)}`);
      setResult(data);
    } catch {
      setError("No report found with that reference number. Please check and try again.");
    } finally {
      setLoading(false);
    }
  }

  const statusInfo = result ? STATUS_LABELS[result.status] || { label: result.status, className: "track-status" } : null;

  return (
    <div className="track-page">
      <div className="track-card">
        <div className="track-header">
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
          <h1>{t("track.title")}</h1>
          <p>{t("track.subtitle")}</p>
        </div>

        <form onSubmit={handleSubmit} className="track-form">
          <label>
            {t("track.refLabel")}
            <input
              type="text"
              placeholder={t("track.placeholder")}
              value={reference}
              onChange={(e) => setReference(e.target.value.toUpperCase())}
              required
              autoFocus
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? t("track.searching") : t("track.search")}
          </button>
        </form>

        {error && <div className="track-error">{t("track.notFound")}</div>}

        {result && (
          <div className="track-result">
            <div className="track-result-header">
              <span className="track-ref">{result.reference_number}</span>
              {statusInfo && <span className={statusInfo.className}>{statusInfo.label}</span>}
            </div>

            <div className="track-details">
              <div className="track-detail-row">
                <span className="track-detail-label">{t("common.category")}</span>
                <span>{result.category.name}</span>
              </div>
              <div className="track-detail-row">
                <span className="track-detail-label">{t("common.community")}</span>
                <span>{result.community.name}, {result.community.city}</span>
              </div>
              <div className="track-detail-row">
                <span className="track-detail-label">{t("track.location")}</span>
                <span>{result.landmark}</span>
              </div>
              <div className="track-detail-row">
                <span className="track-detail-label">{t("track.submitted")}</span>
                <span>{new Date(result.created_at).toLocaleDateString("en-MW", { year: "numeric", month: "long", day: "numeric" })}</span>
              </div>
            </div>

            <div className="track-timeline">
              <div className="track-timeline-step done">
                <div className="track-timeline-dot" />
                <span>{t("track.submitted")}</span>
              </div>
              <div className={`track-timeline-step ${["in_review", "clarification_requested", "verified", "linked", "resolved"].includes(result.status) ? "done" : ""}`}>
                <div className="track-timeline-dot" />
                <span>{t("track.underReview")}</span>
              </div>
              <div className={`track-timeline-step ${["verified", "linked", "resolved"].includes(result.status) ? "done" : ""}`}>
                <div className="track-timeline-dot" />
                <span>{t("track.verified")}</span>
              </div>
              <div className={`track-timeline-step ${result.status === "resolved" ? "done" : ""}`}>
                <div className="track-timeline-dot" />
                <span>{t("track.resolved")}</span>
              </div>
            </div>
          </div>
        )}

        <div className="track-footer">
          <p>{t("track.footer")}</p>
        </div>
      </div>
    </div>
  );
}
