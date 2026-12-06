import { useState, useEffect, type FormEvent } from "react";
import { useAuth } from "../../hooks/useAuth";
import { api } from "../../lib/api";
import { useI18n } from "../../i18n/useI18n";
import "../../pages.css";

interface NotifPrefs {
  in_app: boolean;
  sms: boolean;
  whatsapp: boolean;
}

interface NotifPrefsResponse {
  preferences: NotifPrefs;
  channels_available: { in_app: boolean; sms: boolean; whatsapp: boolean };
}

const ROLE_LABELS: Record<string, string> = {
  resident: "Resident",
  moderator: "Moderator",
  institutional_staff: "Institutional Staff",
  admin: "Administrator",
};

export default function MyAccount() {
  const { t } = useI18n();
  const { user, refreshUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwError, setPwError] = useState("");

  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>({ in_app: true, sms: false, whatsapp: false });
  const [channelsAvailable, setChannelsAvailable] = useState({ in_app: true, sms: false, whatsapp: false });
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifMsg, setNotifMsg] = useState("");
  const [notifError, setNotifError] = useState("");

  const [mfaEnabled, setMfaEnabled] = useState(user?.mfa_enabled || false);
  const [mfaPassword, setMfaPassword] = useState("");
  const [mfaSaving, setMfaSaving] = useState(false);
  const [mfaMsg, setMfaMsg] = useState("");
  const [mfaError, setMfaError] = useState("");

  useEffect(() => {
    api.get<NotifPrefsResponse>("/user/notification-preferences")
      .then((res) => {
        setNotifPrefs(res.preferences);
        setChannelsAvailable(res.channels_available);
      })
      .catch(() => {});
  }, []);

  if (!user) return null;

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    setProfileError("");
    setSaving(true);

    try {
      await api.put("/user/profile", { name, phone: phone || null });
      setProfileMsg("Profile updated successfully.");
      if (refreshUser) refreshUser();
    } catch (err: unknown) {
      const e = err as { message?: string };
      setProfileError(e.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault();
    setPwMsg("");
    setPwError("");

    if (newPassword !== confirmPassword) {
      setPwError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters.");
      return;
    }

    setPwSaving(true);

    try {
      await api.put("/user/password", {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setPwMsg("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const e = err as { message?: string };
      setPwError(e.message || "Failed to change password.");
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="page-container">
      <h1 className="page-title">{t("account.title")}</h1>
      <p className="page-subtitle">{t("account.subtitle")}</p>

      <section className="page-section">
        <h2 className="section-heading">{t("account.profile")}</h2>

        <div className="account-info-row">
          <span className="account-info-label">{t("account.email")}</span>
          <span className="account-info-value">{user.email}</span>
        </div>
        <div className="account-info-row">
          <span className="account-info-label">{t("account.role")}</span>
          <span className="account-info-value">{ROLE_LABELS[user.role] || user.role}</span>
        </div>
        {user.community && (
          <div className="account-info-row">
            <span className="account-info-label">{t("account.community")}</span>
            <span className="account-info-value">{user.community.name}, {user.community.city}</span>
          </div>
        )}

        {profileMsg && <div className="page-success-msg">{profileMsg}</div>}
        {profileError && <div className="error-message">{profileError}</div>}

        <form onSubmit={handleProfileSave} className="account-form">
          <label>
            {t("account.name")}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>

          <label>
            {t("account.phone")} <span className="label-optional">{t("report.optional")}</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +265 999 123 456"
            />
          </label>

          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? t("account.saving") : t("account.saveChanges")}
          </button>
        </form>
      </section>

      <section className="page-section">
        <h2 className="section-heading">{t("account.changePassword")}</h2>

        {pwMsg && <div className="page-success-msg">{pwMsg}</div>}
        {pwError && <div className="error-message">{pwError}</div>}

        <form onSubmit={handlePasswordChange} className="account-form">
          <label>
            {t("account.currentPassword")}
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>

          <label>
            {t("account.newPassword")}
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>

          <label>
            {t("account.confirmPassword")}
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>

          <button type="submit" disabled={pwSaving} className="btn-primary">
            {pwSaving ? t("account.changing") : t("account.changeBtn")}
          </button>
        </form>
      </section>

      <section className="page-section">
        <h2 className="section-heading">{t("account.mfa")}</h2>
        <p className="page-text" style={{ marginBottom: "0.75rem" }}>
          {mfaEnabled ? t("account.mfaEnabled") : t("account.mfaDisabled")}
        </p>

        {mfaMsg && <div className="page-success-msg">{mfaMsg}</div>}
        {mfaError && <div className="error-message">{mfaError}</div>}

        <div className="account-form" style={{ maxWidth: 400 }}>
          <label>
            {t("account.mfaConfirmPassword")}
            <input
              type="password"
              value={mfaPassword}
              onChange={(e) => setMfaPassword(e.target.value)}
              placeholder="Enter current password"
              autoComplete="current-password"
            />
          </label>

          <button
            className={mfaEnabled ? "btn-outline" : "btn-primary"}
            disabled={mfaSaving || !mfaPassword}
            onClick={async () => {
              setMfaSaving(true);
              setMfaMsg("");
              setMfaError("");
              try {
                const res = await api.post<{ message: string; mfa_enabled: boolean }>("/user/mfa", {
                  enabled: !mfaEnabled,
                  password: mfaPassword,
                });
                setMfaEnabled(res.mfa_enabled);
                setMfaMsg(res.message);
                setMfaPassword("");
              } catch (err: unknown) {
                const e = err as { message?: string };
                setMfaError(e.message || "Failed to update MFA setting.");
              } finally {
                setMfaSaving(false);
              }
            }}
          >
            {mfaSaving ? t("account.saving") : mfaEnabled ? t("account.mfaDisable") : t("account.mfaEnable")}
          </button>
        </div>
      </section>

      <section className="page-section">
        <h2 className="section-heading">{t("account.notifications")}</h2>
        <p className="page-text" style={{ marginBottom: "0.75rem" }}>
          {t("account.notifDesc")}
        </p>

        {notifMsg && <div className="page-success-msg">{notifMsg}</div>}
        {notifError && <div className="error-message">{notifError}</div>}

        <div className="notif-prefs-grid">
          <label className="notif-pref-row">
            <input
              type="checkbox"
              checked={notifPrefs.in_app}
              onChange={(e) => setNotifPrefs((p) => ({ ...p, in_app: e.target.checked }))}
            />
            <div>
              <strong>{t("account.notifInApp")}</strong>
              <span className="notif-pref-desc">{t("account.notifInAppDesc")}</span>
            </div>
          </label>

          <label className={`notif-pref-row ${!channelsAvailable.sms ? "notif-pref-disabled" : ""}`}>
            <input
              type="checkbox"
              checked={notifPrefs.sms}
              disabled={!channelsAvailable.sms}
              onChange={(e) => setNotifPrefs((p) => ({ ...p, sms: e.target.checked }))}
            />
            <div>
              <strong>{t("account.notifSms")}</strong>
              <span className="notif-pref-desc">
                {channelsAvailable.sms ? t("account.notifSmsEnabled") : t("account.notifSmsDisabled")}
              </span>
            </div>
          </label>

          <label className={`notif-pref-row ${!channelsAvailable.whatsapp ? "notif-pref-disabled" : ""}`}>
            <input
              type="checkbox"
              checked={notifPrefs.whatsapp}
              disabled={!channelsAvailable.whatsapp}
              onChange={(e) => setNotifPrefs((p) => ({ ...p, whatsapp: e.target.checked }))}
            />
            <div>
              <strong>{t("account.notifWhatsapp")}</strong>
              <span className="notif-pref-desc">
                {channelsAvailable.whatsapp ? t("account.notifWhatsappEnabled") : t("account.notifWhatsappDisabled")}
              </span>
            </div>
          </label>
        </div>

        <button
          className="btn-primary"
          disabled={notifSaving}
          style={{ marginTop: "0.75rem" }}
          onClick={async () => {
            setNotifSaving(true);
            setNotifMsg("");
            setNotifError("");
            try {
              const res = await api.put<{ message: string }>("/user/notification-preferences", notifPrefs);
              setNotifMsg(res.message);
            } catch (err: unknown) {
              const e = err as { message?: string };
              setNotifError(e.message || "Failed to save preferences.");
            } finally {
              setNotifSaving(false);
            }
          }}
        >
          {notifSaving ? t("account.saving") : t("account.savePrefs")}
        </button>
      </section>

      <section className="page-section">
        <h2 className="section-heading">{t("account.privacy")}</h2>
        <p className="page-text">{t("account.privacyText")}</p>
      </section>
    </div>
  );
}
