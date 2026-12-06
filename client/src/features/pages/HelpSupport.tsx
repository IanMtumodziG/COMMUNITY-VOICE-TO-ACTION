import { useI18n } from "../../i18n/useI18n";
import "../../pages.css";

const FAQ_KEYS = [1, 2, 3, 4, 5, 6, 7];

const EMERGENCY_CONTACTS = [
  { nameKey: "emergency.waterBoard", phone: "+265 1 872 000", descKey: "help.emergency.waterDesc" },
  { nameKey: "help.emergency.council", phone: "+265 1 871 644", descKey: "help.emergency.councilDesc" },
  { nameKey: "emergency.national", phone: "997", descKey: "help.emergency.nationalDesc" },
];

export default function HelpSupport() {
  const { t } = useI18n();
  return (
    <div className="page-container">
      <h1 className="page-title">{t("help.title")}</h1>
      <p className="page-subtitle">{t("help.subtitle")}</p>

      <section className="page-section">
        <div className="emergency-banner">
          <div className="emergency-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4" /><path d="M12 17h.01" /></svg>
          </div>
          <div className="emergency-text">
            <strong>{t("help.emergencyBanner")}</strong>
            <span> {t("help.emergencyBannerDesc")}</span>
          </div>
        </div>

        <h2 className="section-heading">{t("help.emergencyTitle")}</h2>
        <div className="contact-grid">
          {EMERGENCY_CONTACTS.map((c) => (
            <div key={c.nameKey} className="contact-card">
              <span className="contact-name">{t(c.nameKey)}</span>
              <span className="contact-desc">{t(c.descKey)}</span>
              <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="contact-phone">{c.phone}</a>
            </div>
          ))}
        </div>
      </section>

      <section className="page-section">
        <h2 className="section-heading">{t("help.faqTitle")}</h2>
        <div className="faq-list">
          {FAQ_KEYS.map((n) => (
            <details key={n} className="faq-item">
              <summary className="faq-question">{t(`help.faq${n}.q`)}</summary>
              <p className="faq-answer">{t(`help.faq${n}.a`)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="page-section">
        <h2 className="section-heading">{t("help.aboutTitle")}</h2>
        <p className="page-text">{t("help.aboutText1")}</p>
        <p className="page-text">{t("help.aboutText2")}</p>
      </section>

      <section className="page-section">
        <h2 className="section-heading">{t("help.moreHelp")}</h2>
        <p className="page-text">{t("help.moreHelpText")}</p>
      </section>
    </div>
  );
}
