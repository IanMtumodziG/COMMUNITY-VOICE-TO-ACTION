import { useState, useEffect, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { api } from "../../lib/api";
import { useI18n } from "../../i18n/useI18n";
import type { Community } from "../../types";
import "../../pages.css";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();

  const [communities, setCommunities] = useState<Community[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [communityId, setCommunityId] = useState<number | "">("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [consent, setConsent] = useState(false);

  useEffect(() => {
    api.get<Community[]>("/communities").then(setCommunities);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== passwordConfirmation) {
      setError("Passwords do not match.");
      return;
    }

    if (communityId === "") {
      setError("Please select your community.");
      return;
    }

    setSubmitting(true);

    try {
      await register({
        name,
        email,
        password,
        password_confirmation: passwordConfirmation,
        community_id: communityId,
        phone: phone || undefined,
      });
      navigate("/dashboard");
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? (err as { message: string }).message
          : "Registration failed. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>{t("auth.register")}</h1>
        <p className="auth-subtitle">{t("auth.registerSubtitle")}</p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>
            {t("auth.nameLabel")}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>

          <label>
            {t("auth.emailLabel")}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>

          <label>
            {t("auth.phoneLabel")} {t("report.optional")}
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>

          <label>
            {t("auth.communityLabel")}
            <select
              value={communityId}
              onChange={(e) => setCommunityId(Number(e.target.value))}
              required
            >
              <option value="">{t("auth.communityPlaceholder")}</option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}, {c.city}
                </option>
              ))}
            </select>
          </label>

          <label>
            {t("auth.passwordLabel")}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>

          <label>
            {t("auth.confirmPassword")}
            <input
              type="password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>

          <div className="privacy-consent">
            <div className="privacy-consent-title">{t("auth.privacyTitle")}</div>
            <div className="privacy-consent-text">
              <p>{t("auth.privacyIntro")}</p>
              <ul>
                <li>{t("auth.privacyStore")}</li>
                <li>{t("auth.privacyUse")}</li>
                <li>{t("auth.privacyShare")}</li>
                <li>{t("auth.privacyIdentity")}</li>
              </ul>
            </div>
            <label className="consent-checkbox">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                required
              />
              {t("auth.privacyConsent")}
            </label>
          </div>

          <button type="submit" disabled={submitting || !consent}>
            {submitting ? t("auth.registering") : t("auth.registerBtn")}
          </button>
        </form>

        <p className="auth-link">
          {t("auth.haveAccount")} <Link to="/login">{t("auth.login")}</Link>
        </p>
      </div>
    </div>
  );
}
