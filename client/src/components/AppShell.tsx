import { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { api } from "../lib/api";
import { LanguageSwitcher, useI18n } from "../i18n/useI18n";
import govLogo from "../images/download (1).jfif";
import "../app-shell.css";
import "../notifications.css";

const ROLE_LABELS: Record<string, string> = {
  resident: "Resident",
  moderator: "Moderator",
  institutional_staff: "Institutional Staff",
  admin: "Administrator",
};

/* ---- Lucide-style SVG icons ---- */

function IconDashboard() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></svg>;
}

function IconFilePlus() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M12 18v-6" /><path d="M9 15h6" /></svg>;
}

function IconFiles() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 7h-3a2 2 0 0 1-2-2V2" /><path d="M9 18a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7l4 4v10a2 2 0 0 1-2 2Z" /><path d="M3 7.6v12.8A1.6 1.6 0 0 0 4.6 22h9.8" /></svg>;
}

function IconFolderOpen() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" /></svg>;
}

function IconClipboardList() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="2" width="8" height="4" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" /></svg>;
}

function IconMapPinned() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8c0 4.5-6 9-6 9s-6-4.5-6-9a6 6 0 0 1 12 0" /><circle cx="12" cy="8" r="2" /><path d="M8.835 14H5a1 1 0 0 0-.9.7l-2 6c-.1.1-.1.2-.1.3 0 .6.4 1 1 1h18c.6 0 1-.4 1-1 0-.1 0-.2-.1-.3l-2-6a1 1 0 0 0-.9-.7h-3.835" /></svg>;
}

function IconMap() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 7 6-3 6 3 6-3v13l-6 3-6-3-6 3Z" /><path d="M9 4v13" /><path d="M15 7v13" /></svg>;
}

function IconMessageSquare() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
}

function IconClipboardCheck() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="2" width="8" height="4" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="m9 14 2 2 4-4" /></svg>;
}

function IconBell() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>;
}

function IconUsers() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
}

function IconChartCombined() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16v5" /><path d="M16 14v7" /><path d="M20 10v11" /><path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15" /><path d="M4 18v3" /><path d="M8 14v7" /></svg>;
}

function IconUserCog() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 21a8 8 0 0 1 10.434-7.62" /><circle cx="10" cy="8" r="5" /><circle cx="18" cy="18" r="3" /><path d="m19.5 14.3-.4.9" /><path d="m16.9 20.8-.4.9" /><path d="m21.7 19.5-.9-.4" /><path d="m15.2 16.9-.9-.4" /><path d="m21.7 16.5-.9.4" /><path d="m15.2 19.1-.9.4" /><path d="m19.5 21.7-.4-.9" /><path d="m16.9 15.2-.4-.9" /></svg>;
}

function IconCircleHelp() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></svg>;
}

function IconHome() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" /><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>;
}

function IconLogOut() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>;
}

function IconMenu() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="18" x2="20" y2="18" /></svg>;
}

function IconX() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>;
}

function IconPlus() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>;
}

/* ---- Types ---- */

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  active?: boolean;
  end?: boolean;
}

interface NavSection {
  label?: string;
  items: NavItem[];
}

/* ---- Component ---- */

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    function fetchUnread() {
      api.get<{ unread_count: number }>("/notifications/unread-count")
        .then((res) => { if (!cancelled) setUnreadCount(res.unread_count); })
        .catch(() => {});
    }
    fetchUnread();
    const interval = setInterval(fetchUnread, 60_000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  if (!user) return null;

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const isResident = user.role === "resident";

  /* ---- Build navigation by role context ---- */

  const sections: NavSection[] = [];

  if (isResident) {
    sections.push({
      items: [
        { to: "/dashboard", label: t("sidebar.home"), icon: <IconHome /> },
        { to: "/report", label: t("sidebar.submitReport"), icon: <IconFilePlus /> },
        { to: "/my-reports", label: t("sidebar.myReports"), icon: <IconFolderOpen /> },
        { to: "/map", label: t("sidebar.issuesMap"), icon: <IconMap /> },
        { to: "/notifications", label: t("sidebar.notifications"), icon: <IconBell />, badge: unreadCount },
        { to: "/account", label: t("sidebar.myAccount"), icon: <IconUserCog /> },
        { to: "/help", label: t("sidebar.helpSupport"), icon: <IconCircleHelp /> },
      ],
    });
  } else {
    sections.push({
      items: [
        { to: "/dashboard", label: t("sidebar.dashboard"), icon: <IconDashboard /> },
      ],
    });

    sections.push({
      label: t("sidebar.reporting"),
      items: [
        { to: "/report", label: t("sidebar.newReport"), icon: <IconFilePlus /> },
        { to: "/my-reports", label: t("sidebar.allReports"), icon: <IconFiles /> },
      ],
    });

    if (user.role === "moderator" || user.role === "admin") {
      sections.push({
        label: t("sidebar.review"),
        items: [
          { to: "/review", label: t("sidebar.reviewQueue"), icon: <IconClipboardList />, end: true },
          { to: "/review/incidents", label: t("sidebar.incidents"), icon: <IconMapPinned /> },
          { to: "/map", label: t("sidebar.issuesMap"), icon: <IconMap /> },
          { to: "/review/feedback", label: t("sidebar.feedbackReview"), icon: <IconMessageSquare /> },
          { to: "/review/assisted", label: t("sidebar.assistedReport"), icon: <IconFilePlus /> },
        ],
      });
    }

    if (user.role === "institutional_staff" || user.role === "admin") {
      sections.push({
        label: t("sidebar.response"),
        items: [
          { to: "/response", label: t("sidebar.incidentResponse"), icon: <IconClipboardCheck /> },
        ],
      });
    }

    sections.push({
      label: t("sidebar.updates"),
      items: [
        { to: "/notifications", label: t("sidebar.notifications"), icon: <IconBell />, badge: unreadCount },
      ],
    });

    const adminItems: NavItem[] = [];
    if (user.role === "admin") {
      adminItems.push({ to: "/admin/users", label: t("sidebar.userManagement"), icon: <IconUsers /> });
    }
    adminItems.push({ to: "/analytics", label: t("sidebar.analytics"), icon: <IconChartCombined /> });
    sections.push({ label: t("sidebar.admin"), items: adminItems });
  }

  const isStaging = import.meta.env.VITE_APP_ENV === "staging";

  return (
    <div className="shell">
      {isStaging && (
        <div className="shell-staging-banner">
          STAGING ENVIRONMENT — Fictional test data only. Not for live use.
        </div>
      )}
      {sidebarOpen && <div className="shell-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`shell-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="shell-sidebar-header">
          <Link to="/" className="shell-brand">
            <img src={govLogo} alt="Government of Malawi" className="shell-brand-logo" />
            <span className="shell-brand-text">CVA</span>
          </Link>
          <button className="shell-sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <IconX />
          </button>
        </div>

        <nav className="shell-nav">
          {sections.map((section, idx) => (
            <div key={section.label || `s${idx}`} className="shell-nav-section">
              {section.label && <div className="shell-nav-label">{section.label}</div>}
              {section.items.map((item) =>
                item.active === false ? (
                  <span key={item.to} className="shell-nav-item disabled" title="Coming soon">
                    {item.icon}
                    {item.label}
                    <span className="shell-nav-soon">Soon</span>
                  </span>
                ) : (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `shell-nav-item ${isActive ? "active" : ""}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    {item.icon}
                    {item.label}
                    {item.badge != null && item.badge > 0 && (
                      <span className="shell-nav-badge">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    )}
                  </NavLink>
                )
              )}
            </div>
          ))}
        </nav>

        <div className="shell-sidebar-footer">
          <div className="shell-user-card">
            <div className="shell-user-avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="shell-user-info">
              <div className="shell-user-name">{user.name}</div>
              <div className="shell-user-role">{ROLE_LABELS[user.role] || user.role}</div>
            </div>
          </div>
          <div style={{ padding: "0 0.75rem 0.5rem" }}>
            <LanguageSwitcher />
          </div>
          <button className="shell-logout" onClick={handleLogout}>
            <IconLogOut />
            {t("sidebar.signOut")}
          </button>
        </div>
      </aside>

      <div className="shell-main">
        <header className="shell-topbar">
          <button className="shell-hamburger" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <IconMenu />
          </button>
          <div className="shell-topbar-left">
            {user.community && (
              <span className="shell-community-label">
                <IconHome />
                {user.community.name}, {user.community.city}
              </span>
            )}
          </div>
          <div className="shell-topbar-right">
            <div className="shell-bell-wrap">
              <button className="shell-bell-btn" onClick={() => navigate("/notifications")} aria-label="Notifications">
                <IconBell />
              </button>
              {unreadCount > 0 && (
                <span className="shell-bell-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
              )}
            </div>
            <Link to="/report" className="shell-topbar-cta">
              <IconPlus /> <span>{isResident ? t("sidebar.submitReport") : t("sidebar.newReport")}</span>
            </Link>
          </div>
        </header>

        <main className="shell-content">
          {children}
        </main>
      </div>
    </div>
  );
}
