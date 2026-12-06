import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useI18n } from "../../i18n/useI18n";

export default function LoginPage() {
  const { login, verifyMfa } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [mfaStep, setMfaStep] = useState(false);
  const [mfaEmail, setMfaEmail] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [mfaCode, setMfaCode] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const result = await login(email, password);
      if (result?.mfa_required) {
        setMfaStep(true);
        setMfaEmail(email);
        setMaskedEmail(result.email);
      } else {
        navigate("/dashboard");
      }
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? (err as { message: string }).message
          : "Login failed. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMfaSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await verifyMfa(mfaEmail, mfaCode);
      navigate("/dashboard");
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? (err as { message: string }).message
          : "Verification failed. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (mfaStep) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>{t("mfa.title")}</h1>
          <p className="auth-subtitle">
            {t("mfa.subtitle")} <strong>{maskedEmail}</strong>
          </p>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleMfaSubmit}>
            <label>
              {t("mfa.codeLabel")}
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
                autoComplete="one-time-code"
                placeholder="000000"
                style={{ textAlign: "center", letterSpacing: "0.3em", fontSize: "20px", fontFamily: "'Consolas', monospace" }}
              />
            </label>

            <button type="submit" disabled={submitting || mfaCode.length !== 6}>
              {submitting ? t("mfa.verifying") : t("mfa.verify")}
            </button>
          </form>

          <p className="auth-link">
            <button
              type="button"
              onClick={() => { setMfaStep(false); setMfaCode(""); setError(""); }}
              style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer", textDecoration: "underline", fontSize: "13px" }}
            >
              {t("mfa.backToLogin")}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>{t("auth.login")}</h1>
        <p className="auth-subtitle">{t("auth.subtitle")}</p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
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
            {t("auth.passwordLabel")}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>

          <button type="submit" disabled={submitting}>
            {submitting ? t("auth.loggingIn") : t("auth.loginBtn")}
          </button>
        </form>

        <p className="auth-link">
          {t("auth.noAccount")} <Link to="/register">{t("auth.register")}</Link>
        </p>
      </div>
    </div>
  );
}
