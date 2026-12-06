import { useState, useEffect, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import type { Category, Community, StoreReportResponse } from "../../types";
import "../../moderation.css";

export default function AssistedReport() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<StoreReportResponse | null>(null);

  const [categoryId, setCategoryId] = useState("");
  const [communityId, setCommunityId] = useState("");
  const [description, setDescription] = useState("");
  const [landmark, setLandmark] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [residentName, setResidentName] = useState("");
  const [residentPhone, setResidentPhone] = useState("");

  useEffect(() => {
    api.get<Category[]>("/categories").then(setCategories).catch(() => {});
    api.get<Community[]>("/communities").then(setCommunities).catch(() => {});
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post<StoreReportResponse>("/moderation/assisted-report", {
        category_id: Number(categoryId),
        community_id: Number(communityId),
        description,
        landmark,
        contact_info: contactInfo || null,
        resident_name: residentName,
        resident_phone: residentPhone || null,
      });
      setSuccess(res);
    } catch (err: unknown) {
      const e = err as { message?: string; errors?: Record<string, string[]> };
      if (e.errors) {
        setError(Object.values(e.errors).flat().join(" "));
      } else {
        setError(e.message || "Failed to submit report.");
      }
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setSuccess(null);
    setCategoryId("");
    setCommunityId("");
    setDescription("");
    setLandmark("");
    setContactInfo("");
    setResidentName("");
    setResidentPhone("");
  }

  if (success) {
    return (
      <div className="mod-page">
        <div className="mod-card" style={{ maxWidth: 600, margin: "0 auto", textAlign: "center", padding: "2rem" }}>
          <h2 style={{ color: "var(--status-success)", marginBottom: "0.5rem" }}>Assisted Report Submitted</h2>
          <p style={{ color: "var(--muted)", marginBottom: "1rem" }}>
            The report has been submitted on behalf of <strong>{success.report.community?.name}</strong> resident.
          </p>
          <div style={{ background: "var(--surface)", borderRadius: "8px", padding: "1rem", marginBottom: "1rem" }}>
            <div style={{ fontSize: "12px", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Reference Number</div>
            <div style={{ fontSize: "20px", fontWeight: 700, fontFamily: "'Consolas', monospace", color: "var(--primary-dark)" }}>
              {success.report.reference_number}
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/review" className="btn-primary" style={{ fontSize: "13px", padding: "0.5rem 1rem" }}>Back to Queue</Link>
            <button onClick={resetForm} className="btn-outline" style={{ fontSize: "13px", padding: "0.5rem 1rem" }}>Submit Another</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mod-page">
      <div className="mod-breadcrumb">
        <Link to="/review" className="mod-back-btn">&larr; Back to Queue</Link>
        <span className="mod-breadcrumb-ref">Assisted Report</span>
      </div>

      <div className="mod-card" style={{ maxWidth: 650 }}>
        <h2>Submit Report on Behalf of Resident</h2>
        <p style={{ color: "var(--muted)", fontSize: "13px", marginBottom: "1rem" }}>
          Use this form when a community member reports an issue in person, by phone, or at a community meeting but cannot submit it themselves.
        </p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="mod-decision-form">
          <label>
            Resident Name *
            <input
              type="text"
              value={residentName}
              onChange={(e) => setResidentName(e.target.value)}
              required
              placeholder="Name of the person reporting"
            />
          </label>

          <label>
            Resident Phone <span style={{ fontWeight: 400, color: "var(--placeholder)" }}>(optional)</span>
            <input
              type="tel"
              value={residentPhone}
              onChange={(e) => setResidentPhone(e.target.value)}
              placeholder="e.g. +265 999 123 456"
            />
          </label>

          <label>
            Issue Category *
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              <option value="">Select a category...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </label>

          <label>
            Community / Area *
            <select value={communityId} onChange={(e) => setCommunityId(e.target.value)} required>
              <option value="">Select the affected community...</option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}, {c.city}</option>
              ))}
            </select>
          </label>

          <label>
            Description *
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              minLength={10}
              maxLength={5000}
              required
              placeholder="Describe the issue as reported by the resident."
            />
          </label>

          <label>
            Nearby Landmark *
            <input
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              minLength={5}
              maxLength={500}
              required
              placeholder="e.g. Near the borehole by the school"
            />
          </label>

          <label>
            Additional Contact Info <span style={{ fontWeight: 400, color: "var(--placeholder)" }}>(optional)</span>
            <input
              type="text"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="Alternative contact details"
            />
          </label>

          <button type="submit" disabled={loading || !residentName || !categoryId || !communityId || description.length < 10 || landmark.length < 5}>
            {loading ? "Submitting..." : "Submit Assisted Report"}
          </button>
        </form>
      </div>
    </div>
  );
}
