import { useState } from "react";
import { Link } from "react-router-dom";
import { LanguageSwitcher, useI18n } from "../i18n/useI18n";
import govLogo from "../images/download (1).jfif";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { t } = useI18n();

  function scrollTo(id: string) {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo">
          <img src={govLogo} alt="Government of Malawi" className="navbar-gov-logo" />
          {t("app.name")}
        </Link>

        <ul className="navbar-links">
          <li><a href="#how-it-works" onClick={() => scrollTo("how-it-works")}>{t("nav.howItWorks")}</a></li>
          <li><a href="#report" onClick={() => scrollTo("report")}>{t("nav.issues")}</a></li>
          <li><Link to="/track">{t("nav.track")}</Link></li>
          <li><Link to="/report-guest">{t("nav.quickReport")}</Link></li>
          <li><a href="#about" onClick={() => scrollTo("about")}>{t("nav.about")}</a></li>
          <li><Link to="/login" className="btn-signin">{t("nav.signIn")}</Link></li>
          <li><Link to="/register" className="btn-report">{t("nav.reportIssue")}</Link></li>
          <li><LanguageSwitcher /></li>
        </ul>

        <button
          className="navbar-hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      <div className={`navbar-mobile ${menuOpen ? "open" : ""}`}>
        <a href="#how-it-works" onClick={() => scrollTo("how-it-works")}>{t("nav.howItWorks")}</a>
        <a href="#report" onClick={() => scrollTo("report")}>{t("nav.reportIssue")}</a>
        <Link to="/track" onClick={() => setMenuOpen(false)}>{t("nav.track")}</Link>
        <Link to="/report-guest" onClick={() => setMenuOpen(false)}>{t("nav.quickReport")}</Link>
        <a href="#about" onClick={() => scrollTo("about")}>{t("nav.about")}</a>
        <Link to="/login" onClick={() => setMenuOpen(false)}>{t("nav.signIn")}</Link>
        <Link to="/register" className="btn-report-mobile" onClick={() => setMenuOpen(false)}>
          {t("nav.reportIssue")}
        </Link>
        <div style={{ padding: "0.5rem 0" }}>
          <LanguageSwitcher />
        </div>
      </div>
    </nav>
  );
}
