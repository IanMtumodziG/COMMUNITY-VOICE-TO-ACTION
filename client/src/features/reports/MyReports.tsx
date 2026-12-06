import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import type { Report, PaginatedResponse } from "../../types";
import "../../report.css";

export default function MyReports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setLoading(true);
    api
      .get<PaginatedResponse<Report>>(`/reports?page=${page}`)
      .then((res) => {
        setReports(res.data);
        setLastPage(res.last_page);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="reports-inner">
      <div className="reports-header">
        <div>
          <h1 className="reports-title">My Reports</h1>
          <p className="report-subtitle">
            {total === 0 ? "You haven't submitted any reports yet." : `${total} report${total === 1 ? "" : "s"} submitted`}
          </p>
        </div>
        <Link to="/report" className="btn-primary">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          New Report
        </Link>
      </div>

      {loading ? (
        <div className="reports-loading">Loading reports...</div>
      ) : reports.length === 0 ? (
        <div className="reports-empty">
          <div className="reports-empty-icon">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" /></svg>
          </div>
          <p>No reports yet</p>
          <span>Submit your first report to get started.</span>
          <Link to="/report" className="btn-primary" style={{ marginTop: "1rem" }}>Submit Your First Report</Link>
        </div>
      ) : (
        <>
          <div className="reports-list">
            {reports.map((report) => (
              <div
                key={report.id}
                className="report-row report-row-clickable"
                onClick={() => navigate(`/reports/${report.id}`)}
              >
                <div className="report-row-main">
                  <div className="report-row-ref">{report.reference_number}</div>
                  <div className="report-row-title">
                    {report.description.length > 80 ? report.description.slice(0, 80) + "..." : report.description}
                  </div>
                  <div className="report-row-meta">
                    <span>{report.category.name}</span>
                    <span className="report-row-dot">&middot;</span>
                    <span>{report.community.name}</span>
                    <span className="report-row-dot">&middot;</span>
                    <span>{new Date(report.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                  </div>
                </div>
                <div className="report-row-right">
                  {(report as Report & { attachments_count?: number }).attachments_count
                    ? <span className="report-row-photos" title="Photos attached">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
                        {(report as Report & { attachments_count?: number }).attachments_count}
                      </span>
                    : null}
                  <span className={`status-badge status-${report.status}`}>
                    {report.status === "submitted" ? "Submitted" : report.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {lastPage > 1 && (
            <div className="reports-pagination">
              <button
                className="btn-outline"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <span className="reports-page-info">Page {page} of {lastPage}</span>
              <button
                className="btn-outline"
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                disabled={page === lastPage}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
