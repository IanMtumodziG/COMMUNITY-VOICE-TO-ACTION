import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { useI18n } from "../../i18n/useI18n";
import type { Category, Community, StoreReportResponse } from "../../types";
import "../../report.css";
import "../../pages.css";

function generateKey(): string {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

export default function ReportForm() {
  const { t } = useI18n();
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

  const idempotencyKey = useRef(generateKey());

  useEffect(() => {
    api.get<Category[]>("/categories").then(setCategories).catch(() => {});
    api.get<Community[]>("/communities").then(setCommunities).catch(() => {});
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post<StoreReportResponse>("/reports", {
        category_id: Number(categoryId),
        community_id: Number(communityId),
        description,
        landmark,
        contact_info: contactInfo || null,
        idempotency_key: idempotencyKey.current,
      });
      setSuccess(res);
    } catch (err: unknown) {
      const e = err as { message?: string; errors?: Record<string, string[]> };
      if (e.errors) {
        setError(Object.values(e.errors).flat().join(" "));
      } else {
        setError(e.message || "Something went wrong. Please try again.");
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
    idempotencyKey.current = generateKey();
  }

  if (success) {
    return (
      <div className="report-inner">
        <div className="report-card">
          <div className="report-success">
            <div className="report-success-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
            </div>
            <h1>{t("report.success.title")}</h1>
            <p className="report-success-desc">
              {t("report.success.desc")}
            </p>
            <div className="report-ref-box">
              <span className="report-ref-label">{t("report.success.refLabel")}</span>
              <span className="report-ref-value">{success.report.reference_number}</span>
            </div>
            <div className="report-success-details">
              <div className="report-detail-row">
                <span className="report-detail-label">{t("common.category")}</span>
                <span>{success.report.category.name}</span>
              </div>
              <div className="report-detail-row">
                <span className="report-detail-label">{t("common.community")}</span>
                <span>{success.report.community.name}</span>
              </div>
              <div className="report-detail-row">
                <span className="report-detail-label">{t("common.landmark")}</span>
                <span>{success.report.landmark}</span>
              </div>
              <div className="report-detail-row">
                <span className="report-detail-label">{t("common.status")}</span>
                <span className="status-badge status-submitted">{t("status.submitted")}</span>
              </div>
            </div>
            <div className="report-success-actions">
              <Link to={`/reports/${success.report.id}`} className="btn-primary">
                {t("report.success.addLocation")}
              </Link>
              <Link to="/my-reports" className="btn-outline">{t("report.success.viewReports")}</Link>
              <button onClick={resetForm} className="btn-outline">
                {t("report.success.submitAnother")}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="report-inner">
      <div className="report-card">
        <h1>{t("report.title")}</h1>
        <p className="report-subtitle">
          {t("report.subtitle")}
        </p>

        <div className="emergency-guidance">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4" /><path d="M12 17h.01" /></svg>
          <div className="emergency-guidance-text">
            <strong>{t("emergency.banner")}</strong>
            {" "}{t("emergency.text")}
            {" "}{t("emergency.national")} <a href="tel:997">997</a>{" "}
            {t("emergency.waterBoard")} <a href="tel:+2651872000">+265 1 872 000</a>.
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>
            {t("report.category")}
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              <option value="">{t("report.categoryPlaceholder")}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </label>

          <label>
            {t("report.community")}
            <select
              value={communityId}
              onChange={(e) => setCommunityId(e.target.value)}
              required
            >
              <option value="">{t("report.communityPlaceholder")}</option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}, {c.city}</option>
              ))}
            </select>
          </label>

          <label className="full-width">
            {t("report.description")}
            <textarea
              placeholder={t("report.descriptionPlaceholder")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              minLength={10}
              maxLength={5000}
              required
            />
            <span className="field-hint">{description.length}/5000 characters</span>
          </label>

          <label className="full-width">
            {t("report.landmark")}
            <input
              type="text"
              placeholder={t("report.landmarkPlaceholder")}
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              minLength={5}
              maxLength={500}
              required
            />
            <span className="field-hint">
              {t("report.landmarkHint")}
            </span>
          </label>

          <label className="full-width">
            {t("report.contact")} <span className="label-optional">{t("report.optional")}</span>
            <input
              type="text"
              placeholder={t("report.contactPlaceholder")}
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              maxLength={500}
            />
            <span className="field-hint">
              {t("report.contactHint")}
            </span>
          </label>

          <button type="submit" disabled={loading}>
            {loading ? t("report.submitting") : t("report.submit")}
          </button>
        </form>
      </div>
    </div>
  );
}
