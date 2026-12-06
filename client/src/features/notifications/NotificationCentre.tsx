import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import type { AppNotification, PaginatedResponse } from "../../types";
import "../../notifications.css";

export default function NotificationCentre() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (filter) params.set("filter", filter);

    api
      .get<PaginatedResponse<AppNotification>>(`/notifications?${params}`)
      .then((res) => {
        setNotifications(res.data);
        setLastPage(res.last_page);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, filter]);

  async function handleMarkRead(id: number) {
    try {
      await api.post(`/notifications/${id}/read`, {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n))
      );
    } catch { /* ignore */ }
  }

  async function handleMarkUnread(id: number) {
    try {
      await api.post(`/notifications/${id}/unread`, {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: false, read_at: null } : n))
      );
    } catch { /* ignore */ }
  }

  async function handleMarkAllRead() {
    try {
      await api.post("/notifications/mark-all-read", {});
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true, read_at: new Date().toISOString() })));
    } catch { /* ignore */ }
  }

  function handleOpen(notif: AppNotification) {
    if (!notif.is_read) {
      handleMarkRead(notif.id);
    }
    if (notif.report_id) {
      navigate(`/reports/${notif.report_id}`);
    }
  }

  return (
    <div className="notif-page">
      <div className="notif-header">
        <div>
          <h1>Notifications</h1>
          <p className="notif-subtitle">Updates about your reports</p>
        </div>
        <button className="notif-mark-all" onClick={handleMarkAllRead}>
          Mark all as read
        </button>
      </div>

      {/* Filters */}
      <div className="notif-filters">
        <button className={`notif-filter-btn ${filter === "" ? "active" : ""}`} onClick={() => { setFilter(""); setPage(1); }}>All</button>
        <button className={`notif-filter-btn ${filter === "unread" ? "active" : ""}`} onClick={() => { setFilter("unread"); setPage(1); }}>Unread</button>
        <button className={`notif-filter-btn ${filter === "read" ? "active" : ""}`} onClick={() => { setFilter("read"); setPage(1); }}>Read</button>
      </div>

      {/* List */}
      {loading ? (
        <div className="notif-loading">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="notif-empty">
          {filter === "unread" ? "No unread notifications." : "No notifications yet. You will receive updates when institutions respond to your reports."}
        </div>
      ) : (
        <div className="notif-list">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`notif-item ${n.is_read ? "" : "unread"}`}
              onClick={() => handleOpen(n)}
            >
              <div className="notif-item-left">
                {!n.is_read && <span className="notif-unread-dot" />}
                <div className="notif-item-content">
                  <span className="notif-item-title">{n.title}</span>
                  <p className="notif-item-message">{n.message}</p>
                  <div className="notif-item-meta">
                    {n.report_id && <span className="notif-item-ref">Report linked</span>}
                    <span className="notif-item-time">
                      {new Date(n.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      {" "}
                      {new Date(n.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              </div>
              <div className="notif-item-actions" onClick={(e) => e.stopPropagation()}>
                {n.is_read ? (
                  <button className="notif-action-btn" onClick={() => handleMarkUnread(n.id)} title="Mark as unread">
                    Unread
                  </button>
                ) : (
                  <button className="notif-action-btn" onClick={() => handleMarkRead(n.id)} title="Mark as read">
                    Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {lastPage > 1 && (
        <div className="notif-pagination">
          <button className="btn-outline" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
          <span className="notif-page-info">Page {page} of {lastPage}</span>
          <button className="btn-outline" onClick={() => setPage((p) => Math.min(lastPage, p + 1))} disabled={page === lastPage}>Next</button>
        </div>
      )}
    </div>
  );
}
