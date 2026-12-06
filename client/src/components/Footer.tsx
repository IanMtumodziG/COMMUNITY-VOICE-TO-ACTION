import { Link } from "react-router-dom";
import { useI18n } from "../i18n/useI18n";
import govLogo from "../images/download (1).jfif";

function scrollTo(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <div className="navbar-logo">
            <img src={govLogo} alt="Government of Malawi" className="navbar-gov-logo" />
            {t("app.name")}
          </div>
          <p>{t("footer.desc")}</p>
        </div>

        <div>
          <h4>{t("footer.explore")}</h4>
          <ul className="footer-links">
            <li><a href="#how-it-works" onClick={() => scrollTo("how-it-works")}>{t("nav.howItWorks")}</a></li>
            <li><a href="#report" onClick={() => scrollTo("report")}>{t("nav.reportIssue")}</a></li>
            <li><a href="#track" onClick={() => scrollTo("track")}>{t("landing.hero.trackBtn")}</a></li>
            <li><a href="#about" onClick={() => scrollTo("about")}>{t("landing.about.eyebrow")}</a></li>
          </ul>
        </div>

        <div>
          <h4>{t("footer.legal")}</h4>
          <ul className="footer-links">
            <li><a href="#privacy">{t("footer.privacy")}</a></li>
            <li><a href="#terms">{t("footer.terms")}</a></li>
          </ul>
        </div>

        <div>
          <h4>{t("footer.access")}</h4>
          <ul className="footer-links">
            <li><Link to="/login">{t("nav.signIn")}</Link></li>
            <li><Link to="/register">{t("auth.register")}</Link></li>
            <li><Link to="/login">{t("footer.institutional")}</Link></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} {t("footer.copyright")}</p>
      </div>
    </footer>
  );
}
