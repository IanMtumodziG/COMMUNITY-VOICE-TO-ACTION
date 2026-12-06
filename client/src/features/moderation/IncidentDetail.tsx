import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import type { Incident } from "../../types";
import "../../moderation.css";

export default function IncidentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlinkingId, setUnlinkingId] = useState<number | null>(null);
  const [unlinkReason, setUnlinkReason] = useState("");
  const [unlinkError, setUnlinkError] = useState("");

  function loadIncident() {
    api
      .get<Incident>(`/moderation/incidents/${id}`)
      .then(setIncident)
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadIncident(); }, [id]);

  if (loading) return <div className="mod-loading">Loading incident...</div>;
  if (!incident) return <div className="mod-empty">Incident not found.</div>;

  return (
    <div className="mod-page">
      <div className="mod-breadcrumb">
        <button className="mod-back-btn" onClick={() => navigate("/review/incidents")}>
          &larr; Back to Incidents
        </button>
        <span className="mod-breadcrumb-ref">{incident.reference}</span>
        <span className={`mod-badge mod-badge-${incident.status}`}>
          {incident.status.charAt(0).toUpperCase() + incident.status.slice(1)}
        </span>
      </div>

      <div className="mod-card">
        <h2>{incident.title}</h2>
        <div className="mod-fields">
          <div className="mod-field">
            <span className="mod-field-label">Category</span>
            <span>{incident.category?.name}</span>
          </div>
          <div className="mod-field">
            <span className="mod-field-label">Community</span>
            <span>{incident.community?.name}</span>
          </div>
          <div className="mod-field">
            <span className="mod-field-label">Created</span>
            <span>{new Date(incident.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
          </div>
          <div className="mod-field">
            <span className="mod-field-label">Created by</span>
            <span>{incident.creator?.name || "Unknown"}</span>
          </div>
          {incident.location_description && (
            <div className="mod-field">
              <span className="mod-field-label">Location</span>
              <span>{incident.location_description}</span>
            </div>
          )}
        </div>
        {incident.summary && (
          <div className="mod-desc-block">
            <span className="mod-field-label">Summary</span>
            <p className="mod-desc-text">{incident.summary}</p>
          </div>
        )}
      </div>

      {/* Linked reports */}
      <div className="mod-card">
        <h2>Linked Reports ({incident.reports?.length ?? 0})</h2>
        {incident.reports && incident.reports.length > 0 ? (
          <div className="mod-table-wrap">
            <table className="mod-table mod-table-compact">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Category</th>
                  <th>Community</th>
                  <th>Submitted</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {incident.reports.map((r) => (
                  <React.Fragment key={r.id}>
                  <tr className="mod-table-row">
                    <td className="mod-ref" onClick={() => navigate(`/review/${r.id}`)}>{r.reference_number}</td>
                    <td onClick={() => navigate(`/review/${r.id}`)}>{r.category?.name}</td>
                    <td onClick={() => navigate(`/review/${r.id}`)}>{r.community?.name}</td>
                    <td className="mod-date" onClick={() => navigate(`/review/${r.id}`)}>{new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
                    <td className="mod-action-cell" style={{ display: "flex", gap: "0.35rem" }}>
                      <span className="mod-review-link" onClick={() => navigate(`/review/${r.id}`)}>Review</span>
                      <button
                        className="mod-unlink-btn"
                        onClick={(e) => { e.stopPropagation(); setUnlinkingId(unlinkingId === r.id ? null : r.id); setUnlinkReason(""); setUnlinkError(""); }}
                      >
                        Unlink
                      </button>
                    </td>
                  </tr>
                  {unlinkingId === r.id && (
                    <tr>
                      <td colSpan={5} style={{ padding: "0.5rem 0.6rem" }}>
                        <div style={{ display: "flex", gap: "0.4rem", alignItems: "flex-end", flexWrap: "wrap" }}>
                          <input
                            type="text"
                            placeholder="Reason for unlinking (min 5 chars)"
                            value={unlinkReason}
                            onChange={(e) => setUnlinkReason(e.target.value)}
                            style={{ flex: 1, minWidth: "200px", padding: "0.35rem 0.5rem", border: "1px solid var(--border-strong)", borderRadius: "6px", fontSize: "12.5px", fontFamily: "inherit" }}
                          />
                          <button
                            className="btn-primary"
                            style={{ fontSize: "12px", padding: "0.35rem 0.65rem" }}
                            disabled={unlinkReason.length < 5}
                            onClick={async () => {
                              setUnlinkError("");
                              try {
                                await api.post(`/moderation/incidents/${incident!.id}/unlink/${r.id}`, {
                                  reason: unlinkReason,
                                  report_version: (r as any).version ?? 0,
                                });
                                setUnlinkingId(null);
                                loadIncident();
                              } catch (err: any) {
                                setUnlinkError(err.message || "Failed to unlink.");
                              }
                            }}
                          >
                            Confirm Unlink
                          </button>
                          <button className="btn-outline" style={{ fontSize: "12px", padding: "0.35rem 0.65rem" }} onClick={() => setUnlinkingId(null)}>Cancel</button>
                        </div>
                        {unlinkError && <div className="error-message" style={{ marginTop: "0.3rem", fontSize: "12px" }}>{unlinkError}</div>}
                      </td>
                    </tr>
                  )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mod-empty-inline">No reports linked yet.</p>
        )}
      </div>
    </div>
  );
}
