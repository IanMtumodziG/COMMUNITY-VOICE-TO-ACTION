import { useState, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { useI18n } from "../../i18n/useI18n";
import type { TrackResult } from "../../types";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import malawiGovImg from "../../images/download (1).jfif";
import heroImg from "../../images/hero-bg.jfif";

/* ---- Scroll Reveal ---- */
function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setVis] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setVis(true); return; }
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry?.isIntersecting) { setVis(true); obs.disconnect(); } },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${vis ? "revealed" : ""} ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}

/* ---- SVG Icons ---- */
function IconDroplet() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2C12 2 5 9 5 14a7 7 0 0 0 14 0c0-5-7-12-7-12z"/></svg>;
}
function IconClipboard() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>;
}
function IconSearch() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>;
}
function IconMessageCircle() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>;
}
function IconWrench() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>;
}
function IconAlertTriangle() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
}
function IconMapPin() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
}
function IconUsers() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
}
function IconBuilding() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>;
}
function IconCheck() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
}
function IconHelpCircle() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
}
function IconArrowRight() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>;
}

/* ---- Hero ---- */
function Hero() {
  const { t } = useI18n();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setLoaded(true), 150); return () => clearTimeout(timer); }, []);

  return (
    <section className="hero" style={{ backgroundImage: `url(${heroImg})` }}>
      <div className="hero-overlay" />
      <div className="landing-container hero-content" style={{ opacity: loaded ? 1 : 0, transform: loaded ? "none" : "translateY(12px)", transition: "opacity 0.5s, transform 0.5s" }}>
        <h1 className="hero-headline">
          {t("landing.hero.title")}
          <br />
          <span className="accent">{t("landing.hero.accent")}</span>
        </h1>
        <p className="hero-desc">{t("landing.hero.desc")}</p>
        <div className="hero-buttons">
          <Link to="/register" className="btn-primary">
            {t("landing.hero.reportBtn")} <IconArrowRight />
          </Link>
          <Link to="/report-guest" className="btn-outline">
            {t("landing.hero.guestBtn")}
          </Link>
          <a href="#track" className="btn-outline" onClick={(e) => {
            e.preventDefault();
            document.getElementById("track")?.scrollIntoView({ behavior: "smooth" });
          }}>
            {t("landing.hero.trackBtn")}
          </a>
        </div>
      </div>
    </section>
  );
}

/* ---- Stats Bar ---- */
function StatsBar() {
  const { t } = useI18n();
  return (
    <Reveal>
      <div className="stats-bar">
        <div className="stats-bar-inner">
          <div className="stat-item">
            <div className="stat-value">2</div>
            <div className="stat-label">{t("landing.stats.communities")}</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">7</div>
            <div className="stat-label">{t("landing.stats.categories")}</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">4</div>
            <div className="stat-label">{t("landing.stats.roles")}</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{t("landing.stats.pilotLabel")}</div>
            <div className="stat-label">{t("landing.stats.pilot")}</div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

/* ---- How It Works ---- */
function HowItWorks() {
  const { t } = useI18n();
  return (
    <section className="landing-section bg-surface" id="how-it-works">
      <div className="landing-container text-center">
        <Reveal>
          <span className="eyebrow">{t("landing.howItWorks")}</span>
          <h2 className="section-heading">{t("landing.howItWorks.heading")}</h2>
          <p className="section-desc mx-auto">{t("landing.howItWorks.desc")}</p>
        </Reveal>

        <div className="steps-row">
          {[
            { icon: <IconClipboard />, n: "1", title: t("landing.step1.title"), desc: t("landing.step1.desc") },
            { icon: <IconSearch />, n: "2", title: t("landing.step2.title"), desc: t("landing.step2.desc") },
            { icon: <IconMessageCircle />, n: "3", title: t("landing.step3.title"), desc: t("landing.step3.desc") },
          ].map((s, i) => (
            <Reveal key={s.n} delay={i * 120}>
              <div className="step-item">
                <div className="step-icon-wrap">
                  {s.icon}
                  <span className="step-number-badge">{s.n}</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---- Report Categories ---- */
const categories = [
  { name: "Water supply interruption", desc: "No water or very low pressure in the area", icon: <IconDroplet /> },
  { name: "Burst pipe", desc: "A pipe has burst and water is leaking or flooding", icon: <IconAlertTriangle /> },
  { name: "Water leakage", desc: "Slow or steady leak from infrastructure", icon: <IconDroplet /> },
  { name: "Damaged infrastructure", desc: "Broken tap, valve, meter or other fitting", icon: <IconWrench /> },
  { name: "Water point problem", desc: "Communal water point not functioning", icon: <IconMapPin /> },
  { name: "Maintenance issue", desc: "Scheduled or unscheduled maintenance needed", icon: <IconWrench /> },
  { name: "Other concern", desc: "Water-related issue not covered above", icon: <IconHelpCircle /> },
];

function ReportCategories() {
  const { t } = useI18n();
  return (
    <section className="landing-section bg-white" id="report">
      <div className="landing-container">
        <Reveal>
          <span className="eyebrow">{t("landing.categories.eyebrow")}</span>
          <h2 className="section-heading">{t("landing.categories.heading")}</h2>
          <p className="section-desc">{t("landing.categories.desc")}</p>
        </Reveal>

        <div className="cat-grid">
          {categories.map((cat, i) => (
            <Reveal key={cat.name} delay={i * 60}>
              <Link to="/register" className="cat-card">
                <div className="cat-icon">{cat.icon}</div>
                <div>
                  <h4>{cat.name}</h4>
                  <p>{cat.desc}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---- Track Report ---- */
const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  verified: "Verified",
  assigned: "Assigned",
  in_progress: "In Progress",
  escalated: "Escalated",
  resolved: "Resolved",
  closed: "Closed",
};

function TrackReport() {
  const { t } = useI18n();
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackResult | null>(null);
  const [error, setError] = useState("");

  async function handleTrack(e: FormEvent) {
    e.preventDefault();
    if (!reference.trim()) return;
    setLoading(true);
    setResult(null);
    setError("");

    try {
      const report = await api.get<TrackResult>(`/reports/track/${encodeURIComponent(reference.trim())}`);
      setResult(report);
    } catch {
      setError("No report found with that reference number. Please check and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="landing-section bg-surface" id="track">
      <div className="landing-container text-center">
        <Reveal>
          <span className="eyebrow">{t("landing.track.eyebrow")}</span>
          <h2 className="section-heading">{t("landing.track.heading")}</h2>
          <p className="section-desc mx-auto">{t("landing.track.desc")}</p>
        </Reveal>

        <Reveal delay={100}>
          <div className="track-wrapper">
            <div className="track-box">
              <h3>{t("landing.track.boxTitle")}</h3>
              <p>{t("landing.track.boxDesc")}</p>
              <form className="track-form" onSubmit={handleTrack}>
                <input
                  type="text"
                  placeholder={t("landing.track.placeholder")}
                  value={reference}
                  onChange={(e) => { setReference(e.target.value); setResult(null); setError(""); }}
                  aria-label="Reference number"
                />
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? t("landing.track.searching") : t("landing.track.btn")}
                </button>
              </form>
              {error && <div className="track-info">{error}</div>}
              {result && (
                <div className="track-info" style={{ textAlign: "left" }}>
                  <div style={{ marginBottom: "0.5rem" }}>
                    <strong style={{ color: "var(--primary-dark)" }}>{result.reference_number}</strong>
                  </div>
                  <div style={{ marginBottom: "0.3rem" }}><strong>{t("common.category")}:</strong> {result.category.name}</div>
                  <div style={{ marginBottom: "0.3rem" }}><strong>{t("common.community")}:</strong> {result.community.name}</div>
                  <div style={{ marginBottom: "0.3rem" }}><strong>{t("common.landmark")}:</strong> {result.landmark}</div>
                  <div style={{ marginBottom: "0.3rem" }}>
                    <strong>{t("common.status")}:</strong> {STATUS_LABELS[result.status] || result.status}
                  </div>
                  <div><strong>{t("track.submitted")}:</strong> {new Date(result.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</div>
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---- Accountability ---- */
function Accountability() {
  const { t } = useI18n();
  const steps = [
    { key: "status.submitted", cls: "s1" },
    { key: "status.verified", cls: "s2" },
    { key: "status.assigned", cls: "s3" },
    { key: "status.in_progress", cls: "s4" },
    { key: "status.escalated", cls: "s5" },
    { key: "status.resolved", cls: "s6" },
    { key: "status.closed", cls: "s7" },
  ];

  return (
    <section className="landing-section bg-white">
      <div className="landing-container text-center">
        <Reveal>
          <span className="eyebrow">{t("landing.transparency")}</span>
          <h2 className="section-heading">{t("landing.transparency.heading")}</h2>
          <p className="section-desc mx-auto">{t("landing.transparency.desc")}</p>
        </Reveal>

        <Reveal delay={120}>
          <div className="flow-row">
            {steps.map((s, i) => (
              <div className="flow-step" key={s.cls}>
                <span className={`flow-badge ${s.cls}`}>{t(s.key)}</span>
                {i < steps.length - 1 && <span className="flow-arrow">&#8594;</span>}
              </div>
            ))}
          </div>

          <p className="flow-note">{t("landing.transparency.note")}</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ---- Benefits ---- */
function Benefits() {
  const { t } = useI18n();

  const residentBenefits = [
    "landing.benefits.r1", "landing.benefits.r2", "landing.benefits.r3",
    "landing.benefits.r4", "landing.benefits.r5", "landing.benefits.r6",
  ];
  const institutionBenefits = [
    "landing.benefits.i1", "landing.benefits.i2", "landing.benefits.i3",
    "landing.benefits.i4", "landing.benefits.i5", "landing.benefits.i6",
  ];

  return (
    <section className="landing-section bg-surface">
      <div className="landing-container text-center">
        <Reveal>
          <span className="eyebrow">{t("landing.benefits")}</span>
          <h2 className="section-heading">{t("landing.benefits.heading")}</h2>
          <p className="section-desc mx-auto">{t("landing.benefits.desc")}</p>
        </Reveal>

        <div className="benefits-grid">
          <Reveal delay={0}>
            <div className="benefit-card">
              <div className="benefit-card-header">
                <div className="benefit-card-icon"><IconUsers /></div>
                <h3>{t("landing.benefits.residents")} <span>{t("landing.benefits.residentsTag")}</span></h3>
              </div>
              <ul className="benefit-list">
                {residentBenefits.map((key) => (
                  <li key={key}><span className="benefit-check"><IconCheck /></span>{t(key)}</li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="benefit-card">
              <div className="benefit-card-header">
                <div className="benefit-card-icon"><IconBuilding /></div>
                <h3>{t("landing.benefits.institutions")} <span>{t("landing.benefits.institutionsTag")}</span></h3>
              </div>
              <ul className="benefit-list">
                {institutionBenefits.map((key) => (
                  <li key={key}><span className="benefit-check"><IconCheck /></span>{t(key)}</li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---- About ---- */
function About() {
  const { t } = useI18n();
  return (
    <section className="landing-section bg-white" id="about">
      <div className="landing-container">
        <div className="about-grid">
          <Reveal>
            <div>
              <span className="eyebrow">{t("landing.about.eyebrow")}</span>
              <h2 className="section-heading">{t("landing.about.heading")}</h2>

              <blockquote className="about-quote">{t("landing.about.quote")}</blockquote>

              <p className="about-text">{t("landing.about.text1")}</p>
              <p className="about-text">{t("landing.about.text2")}</p>
            </div>
          </Reveal>

          <Reveal delay={160}>
            <div>
              <h3 className="about-side-heading">{t("landing.about.pilotTitle")}</h3>
              <div className="pilot-cards">
                <div className="pilot-card">
                  <div className="pilot-card-icon"><IconMapPin /></div>
                  <div>
                    <h4>Manase</h4>
                    <p>Blantyre, Malawi</p>
                  </div>
                </div>
                <div className="pilot-card">
                  <div className="pilot-card-icon"><IconMapPin /></div>
                  <div>
                    <h4>Nancholi</h4>
                    <p>Blantyre, Malawi</p>
                  </div>
                </div>
                <div className="pilot-card pilot-card-dashed">
                  <div className="pilot-card-icon"><IconBuilding /></div>
                  <div>
                    <h4>{t("emergency.waterBoard")}</h4>
                    <p>{t("landing.about.stakeholder")}</p>
                  </div>
                </div>
                <div className="pilot-card">
                  <div className="pilot-card-icon">
                    <img src={malawiGovImg} alt="Government of Malawi" />
                  </div>
                  <div>
                    <h4>Government of Malawi</h4>
                    <p>{t("landing.about.govContext")}</p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---- CTA ---- */
function CTA() {
  const { t } = useI18n();
  return (
    <section className="cta-banner">
      <Reveal>
        <h2>{t("landing.cta.title")}</h2>
        <p>{t("landing.cta.desc")}</p>
        <div className="cta-buttons">
          <Link to="/register" className="btn-cta-white">
            {t("landing.cta.reportBtn")} <IconArrowRight />
          </Link>
          <a href="#track" className="btn-cta-ghost" onClick={(e) => {
            e.preventDefault();
            document.getElementById("track")?.scrollIntoView({ behavior: "smooth" });
          }}>
            {t("landing.cta.trackBtn")}
          </a>
        </div>
      </Reveal>
    </section>
  );
}

/* ---- Main Page ---- */
export default function LandingPage() {
  return (
    <div>
      <Navbar />
      <Hero />
      <StatsBar />
      <HowItWorks />
      <ReportCategories />
      <TrackReport />
      <Accountability />
      <Benefits />
      <About />
      <CTA />
      <Footer />
    </div>
  );
}
