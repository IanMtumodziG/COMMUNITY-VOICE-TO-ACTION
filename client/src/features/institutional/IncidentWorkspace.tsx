import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../../lib/api";
import type {
  InstitutionalIncidentDetail, Incident, EligibleOfficer,
  InvestigationRecord, PlannedWork, ProgressUpdate,
} from "../../types";
import "../../institutional.css";

const RESPONSE_LABELS: Record<string, string> = {
  awaiting_acknowledgement: "Awaiting Acknowledgement",
  acknowledged: "Acknowledged",
  assigned: "Assigned",
  under_investigation: "Under Investigation",
  planning_corrective_work: "Planning Work",
  work_scheduled: "Work Scheduled",
  in_progress: "In Progress",
  awaiting_resolution: "Awaiting Resolution",
  resolved: "Resolved",
};

export default function IncidentWorkspace() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<InstitutionalIncidentDetail | null>(null);
  const [officers, setOfficers] = useState<EligibleOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const incident = data?.incident ?? null;

  const loadData = useCallback(async () => {
    try {
      const res = await api.get<InstitutionalIncidentDetail>(`/institutional/incidents/${id}`);
      setData(res);
    } catch {
      setError("Failed to load incident.");
    }
  }, [id]);

  const loadOfficers = useCallback(async () => {
    try {
      const res = await api.get<EligibleOfficer[]>(`/institutional/incidents/${id}/officers`);
      setOfficers(res);
    } catch { /* ignore */ }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadData(), loadOfficers()]).finally(() => setLoading(false));
  }, [loadData, loadOfficers]);

  if (loading) return <div className="inst-loading">Loading incident...</div>;
  if (error || !incident) return <div className="inst-empty">{error || "Incident not found."}</div>;

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "reports", label: `Reports (${incident.reports?.length ?? 0})` },
    { key: "investigate", label: "Investigation" },
    { key: "planned", label: "Planned Work" },
    { key: "progress", label: "Progress" },
    { key: "resolve", label: "Resolution" },
    { key: "history", label: "History" },
  ];

  return (
    <div className="inst-page">
      <div className="inst-breadcrumb">
        <button className="inst-back-btn" onClick={() => navigate("/response")}>
          &larr; Back to Queue
        </button>
        <span className="inst-breadcrumb-ref">{incident.reference}</span>
        <span className={`inst-badge inst-badge-${incident.response_status}`}>
          {RESPONSE_LABELS[incident.response_status] || incident.response_status}
        </span>
      </div>

      {/* Tabs */}
      <div className="inst-tabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            className={`inst-tab ${activeTab === t.key ? "active" : ""}`}
            onClick={() => setActiveTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="inst-tab-content">
        {activeTab === "overview" && <OverviewTab incident={incident} officers={officers} onReload={loadData} />}
        {activeTab === "reports" && <ReportsTab incident={incident} />}
        {activeTab === "investigate" && <InvestigationTab incidentId={incident.id} investigations={data!.investigations} onReload={loadData} />}
        {activeTab === "planned" && <PlannedWorkTab incidentId={incident.id} plannedWork={data!.planned_work} officers={officers} onReload={loadData} />}
        {activeTab === "progress" && <ProgressTab incidentId={incident.id} updates={data!.progress_updates} onReload={loadData} />}
        {activeTab === "resolve" && <ResolutionTab incident={incident} data={data!} onReload={loadData} />}
        {activeTab === "history" && <HistoryTab incidentId={incident.id} />}
      </div>
    </div>
  );
}

// ── Overview tab ──

function OverviewTab({ incident, officers, onReload }: { incident: Incident; officers: EligibleOfficer[]; onReload: () => Promise<void> }) {
  const [ackNote, setAckNote] = useState("");
  const [ackSubmitting, setAckSubmitting] = useState(false);
  const [assignTo, setAssignTo] = useState("");
  const [assignNote, setAssignNote] = useState("");
  const [assignDue, setAssignDue] = useState("");
  const [assignPriority, setAssignPriority] = useState("");
  const [assignSubmitting, setAssignSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [newPriority, setNewPriority] = useState(incident.priority || "normal");
  const [prioritySubmitting, setPrioritySubmitting] = useState(false);

  async function handleAcknowledge(e: React.FormEvent) {
    e.preventDefault();
    setAckSubmitting(true);
    setFormError("");
    try {
      await api.post(`/institutional/incidents/${incident.id}/acknowledge`, {
        note: ackNote || null,
        version: incident.version,
      });
      setAckNote("");
      await onReload();
    } catch (err: any) {
      setFormError(err.message || "Failed to acknowledge.");
    }
    setAckSubmitting(false);
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!assignTo) return;
    setAssignSubmitting(true);
    setFormError("");
    try {
      await api.post(`/institutional/incidents/${incident.id}/assign`, {
        assigned_to: Number(assignTo),
        note: assignNote || null,
        due_date: assignDue || null,
        priority: assignPriority || null,
        version: incident.version,
      });
      setAssignTo("");
      setAssignNote("");
      setAssignDue("");
      setAssignPriority("");
      await onReload();
    } catch (err: any) {
      if (err.status === 409) {
        setFormError("Incident modified by another user. Reloading...");
        await onReload();
      } else {
        setFormError(err.message || "Failed to assign.");
      }
    }
    setAssignSubmitting(false);
  }

  return (
    <div className="inst-overview-layout">
      <div className="inst-overview-main">
        <div className="inst-card">
          <h2>Incident Details</h2>
          <div className="inst-fields">
            <div className="inst-field">
              <span className="inst-field-label">Reference</span>
              <span>{incident.reference}</span>
            </div>
            <div className="inst-field">
              <span className="inst-field-label">Category</span>
              <span>{incident.category?.name}</span>
            </div>
            <div className="inst-field">
              <span className="inst-field-label">Community</span>
              <span>{incident.community?.name}</span>
            </div>
            <div className="inst-field">
              <span className="inst-field-label">Created</span>
              <span>{new Date(incident.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
            </div>
            <div className="inst-field">
              <span className="inst-field-label">Created By</span>
              <span>{incident.creator?.name || "Unknown"}</span>
            </div>
            <div className="inst-field">
              <span className="inst-field-label">Linked Reports</span>
              <span>{incident.reports_count ?? incident.reports?.length ?? 0}</span>
            </div>
            <div className="inst-field">
              <span className="inst-field-label">Priority</span>
              <span className={`priority-badge priority-${incident.priority || "normal"}`}>
                {(incident.priority || "normal").charAt(0).toUpperCase() + (incident.priority || "normal").slice(1)}
              </span>
            </div>
            {incident.escalated_at && (
              <div className="inst-field">
                <span className="inst-field-label">Escalated</span>
                <span className="escalation-flag">
                  {incident.escalation_reason || "Deadline exceeded"} — {new Date(incident.escalated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            )}
            {incident.acknowledgement_deadline && !incident.acknowledged_by && (
              <div className="inst-field">
                <span className="inst-field-label">Ack. Deadline</span>
                <span className={new Date(incident.acknowledgement_deadline) < new Date() ? "deadline-overdue" : ""}>
                  {new Date(incident.acknowledgement_deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            )}
            {incident.resolution_deadline && incident.response_status !== "resolved" && (
              <div className="inst-field">
                <span className="inst-field-label">Resolution Deadline</span>
                <span className={new Date(incident.resolution_deadline) < new Date() ? "deadline-overdue" : ""}>
                  {new Date(incident.resolution_deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            )}
            {incident.location_description && (
              <div className="inst-field full">
                <span className="inst-field-label">Location</span>
                <span>{incident.location_description}</span>
              </div>
            )}
          </div>
          {incident.summary && (
            <div className="inst-desc-block">
              <span className="inst-field-label">Summary</span>
              <p className="inst-desc-text">{incident.summary}</p>
            </div>
          )}
        </div>

        {/* Current assignment */}
        <div className="inst-card">
          <h2>Current Assignment</h2>
          {incident.assignee ? (
            <div className="inst-fields">
              <div className="inst-field">
                <span className="inst-field-label">Assigned To</span>
                <span>{incident.assignee.name}</span>
              </div>
              <div className="inst-field">
                <span className="inst-field-label">Assigned By</span>
                <span>{incident.assigner?.name || "—"}</span>
              </div>
              <div className="inst-field">
                <span className="inst-field-label">Assigned At</span>
                <span>{incident.assigned_at ? new Date(incident.assigned_at).toLocaleDateString("en-GB") : "—"}</span>
              </div>
            </div>
          ) : (
            <p className="inst-muted-text">No officer assigned yet.</p>
          )}

          {/* Assignment history */}
          {incident.assignments && incident.assignments.length > 0 && (
            <div className="inst-history-mini">
              <h3>Assignment History</h3>
              {incident.assignments.map((a) => (
                <div key={a.id} className="inst-history-row">
                  <span className="inst-history-who">{a.officer?.name}</span>
                  <span className={`inst-mini-badge inst-mini-badge-${a.status}`}>{a.status}</span>
                  <span className="inst-history-date">{new Date(a.created_at).toLocaleDateString("en-GB")}</span>
                  {a.note && <p className="inst-history-note">{a.note}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="inst-overview-sidebar">
        {/* Acknowledge */}
        {!incident.acknowledged_by && (
          <div className="inst-card">
            <h2>Acknowledge Incident</h2>
            <form onSubmit={handleAcknowledge} className="inst-form">
              <label>
                Note (optional)
                <textarea value={ackNote} onChange={(e) => setAckNote(e.target.value)} rows={2} placeholder="Add an acknowledgement note..." />
              </label>
              {formError && <div className="inst-form-error">{formError}</div>}
              <button type="submit" disabled={ackSubmitting}>
                {ackSubmitting ? "Acknowledging..." : "Acknowledge Incident"}
              </button>
            </form>
          </div>
        )}

        {incident.acknowledged_by && (
          <div className="inst-card inst-card-success">
            <h2>Acknowledged</h2>
            <div className="inst-fields">
              <div className="inst-field">
                <span className="inst-field-label">By</span>
                <span>{incident.acknowledger?.name}</span>
              </div>
              <div className="inst-field">
                <span className="inst-field-label">At</span>
                <span>{incident.acknowledged_at ? new Date(incident.acknowledged_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"}</span>
              </div>
            </div>
          </div>
        )}

        {/* Assign */}
        <div className="inst-card">
          <h2>{incident.assigned_to ? "Reassign Incident" : "Assign Incident"}</h2>
          <form onSubmit={handleAssign} className="inst-form">
            <label>
              Assign To
              <select value={assignTo} onChange={(e) => setAssignTo(e.target.value)} required>
                <option value="">Select officer...</option>
                {officers.map((o) => (
                  <option key={o.id} value={o.id}>{o.name} ({o.role})</option>
                ))}
              </select>
            </label>
            <label>
              Note
              <textarea value={assignNote} onChange={(e) => setAssignNote(e.target.value)} rows={2} placeholder="Assignment instructions..." />
            </label>
            <label>
              Due Date
              <input type="date" value={assignDue} onChange={(e) => setAssignDue(e.target.value)} />
            </label>
            <label>
              Priority
              <select value={assignPriority} onChange={(e) => setAssignPriority(e.target.value)}>
                <option value="">None</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
            {formError && <div className="inst-form-error">{formError}</div>}
            <button type="submit" disabled={assignSubmitting || !assignTo}>
              {assignSubmitting ? "Assigning..." : incident.assigned_to ? "Reassign" : "Assign"}
            </button>
          </form>
        </div>
        {/* Change Priority */}
        <div className="inst-card">
          <h2>Change Priority</h2>
          <div className="inst-priority-change">
            <select
              className="inst-priority-select"
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as Incident["priority"])}
            >
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <button
              className="inst-priority-btn"
              disabled={prioritySubmitting || newPriority === (incident.priority || "normal")}
              onClick={async () => {
                setPrioritySubmitting(true);
                setFormError("");
                try {
                  await api.put(`/institutional/incidents/${incident.id}/priority`, {
                    priority: newPriority,
                    version: incident.version,
                  });
                  await onReload();
                } catch (err: any) {
                  if (err.status === 409) {
                    setFormError("Incident modified by another user. Reloading...");
                    await onReload();
                  } else {
                    setFormError(err.message || "Failed to change priority.");
                  }
                }
                setPrioritySubmitting(false);
              }}
            >
              {prioritySubmitting ? "Saving..." : "Update Priority"}
            </button>
          </div>
          {formError && <div className="inst-form-error" style={{ marginTop: "0.5rem" }}>{formError}</div>}
        </div>
      </div>
    </div>
  );
}

// ── Reports tab ──

function ReportsTab({ incident }: { incident: Incident }) {
  const navigate = useNavigate();
  if (!incident.reports || incident.reports.length === 0) {
    return <div className="inst-empty">No linked reports.</div>;
  }

  return (
    <div className="inst-card">
      <h2>Linked Resident Reports</h2>
      <div className="inst-table-wrap">
        <table className="inst-table inst-table-compact">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Category</th>
              <th>Landmark</th>
              <th>Submitted</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {incident.reports.map((r) => (
              <tr key={r.id} className="inst-table-row">
                <td className="inst-ref">{r.reference_number}</td>
                <td>{r.category?.name}</td>
                <td>{r.landmark}</td>
                <td className="inst-date">{new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
                <td className="inst-action-cell">
                  <button className="inst-link-btn" onClick={() => navigate(`/review/${r.id}`)}>Review</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Investigation tab ──

function InvestigationTab({ incidentId, investigations, onReload }: { incidentId: number; investigations: InvestigationRecord[]; onReload: () => Promise<void> }) {
  const [summary, setSummary] = useState("");
  const [findings, setFindings] = useState("");
  const [status, setStatus] = useState("in_progress");
  const [visibility, setVisibility] = useState("internal");
  const [notes, setNotes] = useState("");
  const [invDate, setInvDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/institutional/incidents/${incidentId}/investigations`, {
        summary,
        findings: findings || null,
        status,
        visibility,
        internal_notes: notes || null,
        investigation_date: invDate || null,
      });
      setSummary(""); setFindings(""); setNotes(""); setInvDate("");
      await onReload();
    } catch { /* ignore */ }
    setSubmitting(false);
  }

  return (
    <div className="inst-tab-split">
      <div className="inst-tab-form-col">
        <div className="inst-card">
          <h2>Add Investigation Record</h2>
          <form onSubmit={handleSubmit} className="inst-form">
            <label>
              Summary *
              <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} required minLength={10} placeholder="Describe the investigation..." />
            </label>
            <label>
              Findings
              <textarea value={findings} onChange={(e) => setFindings(e.target.value)} rows={3} placeholder="What was found..." />
            </label>
            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="awaiting_information">Awaiting Information</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label>
              Visibility
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                <option value="internal">Internal Only</option>
                <option value="public">Public Summary</option>
              </select>
            </label>
            <label>
              Internal Notes
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Notes visible only to staff..." />
            </label>
            <label>
              Investigation Date
              <input type="date" value={invDate} onChange={(e) => setInvDate(e.target.value)} />
            </label>
            <button type="submit" disabled={submitting || summary.length < 10}>
              {submitting ? "Saving..." : "Add Investigation Record"}
            </button>
          </form>
        </div>
      </div>
      <div className="inst-tab-list-col">
        <div className="inst-card">
          <h2>Investigation History ({investigations.length})</h2>
          {investigations.length === 0 ? (
            <p className="inst-muted-text">No investigation records yet.</p>
          ) : (
            <div className="inst-record-list">
              {investigations.map((inv) => (
                <div key={inv.id} className="inst-record-item">
                  <div className="inst-record-header">
                    <span className={`inst-mini-badge inst-mini-badge-${inv.status}`}>{inv.status.replace(/_/g, " ")}</span>
                    <span className="inst-vis-badge">{inv.visibility}</span>
                    <span className="inst-record-date">{new Date(inv.created_at).toLocaleDateString("en-GB")}</span>
                  </div>
                  <p className="inst-record-summary">{inv.summary}</p>
                  {inv.findings && <p className="inst-record-detail"><strong>Findings:</strong> {inv.findings}</p>}
                  {inv.internal_notes && <p className="inst-record-detail inst-internal"><strong>Internal:</strong> {inv.internal_notes}</p>}
                  <span className="inst-record-by">by {inv.officer?.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Planned work tab ──

function PlannedWorkTab({ incidentId, plannedWork, officers, onReload }: { incidentId: number; plannedWork: PlannedWork[]; officers: EligibleOfficer[]; onReload: () => Promise<void> }) {
  const [desc, setDesc] = useState("");
  const [action, setAction] = useState("");
  const [officer, setOfficer] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [resources, setResources] = useState("");
  const [planNotes, setPlanNotes] = useState("");
  const [visibility, setVisibility] = useState("internal");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/institutional/incidents/${incidentId}/planned-work`, {
        work_description: desc,
        proposed_action: action || null,
        responsible_officer: officer ? Number(officer) : null,
        expected_start_date: startDate || null,
        expected_completion_date: endDate || null,
        resources: resources || null,
        planning_notes: planNotes || null,
        visibility,
      });
      setDesc(""); setAction(""); setOfficer(""); setStartDate(""); setEndDate("");
      setResources(""); setPlanNotes("");
      await onReload();
    } catch { /* ignore */ }
    setSubmitting(false);
  }

  async function handleApproval(workId: number, approval: "approved" | "rejected") {
    try {
      await api.post(`/institutional/incidents/${incidentId}/planned-work/${workId}/approve`, {
        approval_status: approval,
      });
      await onReload();
    } catch { /* ignore */ }
  }

  return (
    <div className="inst-tab-split">
      <div className="inst-tab-form-col">
        <div className="inst-card">
          <h2>Record Planned Work</h2>
          <form onSubmit={handleSubmit} className="inst-form">
            <label>
              Work Description *
              <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} required minLength={10} placeholder="Describe the corrective work..." />
            </label>
            <label>
              Proposed Action
              <textarea value={action} onChange={(e) => setAction(e.target.value)} rows={2} placeholder="Specific actions to take..." />
            </label>
            <label>
              Responsible Officer
              <select value={officer} onChange={(e) => setOfficer(e.target.value)}>
                <option value="">Select...</option>
                {officers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
            <div className="inst-form-row">
              <label>
                Start Date
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </label>
              <label>
                Completion Date
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </label>
            </div>
            <label>
              Resources
              <textarea value={resources} onChange={(e) => setResources(e.target.value)} rows={2} placeholder="Required resources..." />
            </label>
            <label>
              Notes
              <textarea value={planNotes} onChange={(e) => setPlanNotes(e.target.value)} rows={2} />
            </label>
            <label>
              Visibility
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                <option value="internal">Internal Only</option>
                <option value="public">Public Summary</option>
              </select>
            </label>
            <button type="submit" disabled={submitting || desc.length < 10}>
              {submitting ? "Saving..." : "Record Planned Work"}
            </button>
          </form>
        </div>
      </div>
      <div className="inst-tab-list-col">
        <div className="inst-card">
          <h2>Work Plans ({plannedWork.length})</h2>
          {plannedWork.length === 0 ? (
            <p className="inst-muted-text">No work plans recorded yet.</p>
          ) : (
            <div className="inst-record-list">
              {plannedWork.map((w) => (
                <div key={w.id} className="inst-record-item">
                  <div className="inst-record-header">
                    <span className={`inst-mini-badge inst-mini-badge-${w.approval_status}`}>{w.approval_status}</span>
                    <span className="inst-vis-badge">{w.visibility}</span>
                    <span className="inst-record-date">{new Date(w.created_at).toLocaleDateString("en-GB")}</span>
                  </div>
                  <p className="inst-record-summary">{w.work_description}</p>
                  {w.proposed_action && <p className="inst-record-detail"><strong>Action:</strong> {w.proposed_action}</p>}
                  {w.expected_start_date && <p className="inst-record-detail"><strong>Start:</strong> {w.expected_start_date} → {w.expected_completion_date || "TBD"}</p>}
                  <span className="inst-record-by">by {w.creator?.name}</span>
                  {w.approval_status === "draft" && (
                    <div className="inst-approval-actions">
                      <button className="inst-approve-btn" onClick={() => handleApproval(w.id, "approved")}>Approve</button>
                      <button className="inst-reject-btn" onClick={() => handleApproval(w.id, "rejected")}>Reject</button>
                    </div>
                  )}
                  {w.approver && (
                    <span className="inst-approval-note">{w.approval_status} by {w.approver.name}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Progress tab ──

function ProgressTab({ incidentId, updates, onReload }: { incidentId: number; updates: ProgressUpdate[]; onReload: () => Promise<void> }) {
  const [progressSummary, setProgressSummary] = useState("");
  const [workCompleted, setWorkCompleted] = useState("");
  const [challenges, setChallenges] = useState("");
  const [nextSteps, setNextSteps] = useState("");
  const [expDate, setExpDate] = useState("");
  const [progressStatus, setProgressStatus] = useState("in_progress");
  const [visibility, setVisibility] = useState("internal");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/institutional/incidents/${incidentId}/progress`, {
        progress_summary: progressSummary,
        work_completed: workCompleted || null,
        challenges: challenges || null,
        next_steps: nextSteps || null,
        expected_completion_date: expDate || null,
        progress_status: progressStatus,
        visibility,
      });
      setProgressSummary(""); setWorkCompleted(""); setChallenges(""); setNextSteps(""); setExpDate("");
      await onReload();
    } catch { /* ignore */ }
    setSubmitting(false);
  }

  return (
    <div className="inst-tab-split">
      <div className="inst-tab-form-col">
        <div className="inst-card">
          <h2>Add Progress Update</h2>
          <form onSubmit={handleSubmit} className="inst-form">
            <label>
              Progress Summary *
              <textarea value={progressSummary} onChange={(e) => setProgressSummary(e.target.value)} rows={3} required minLength={10} placeholder="Describe current progress..." />
            </label>
            <label>
              Work Completed
              <textarea value={workCompleted} onChange={(e) => setWorkCompleted(e.target.value)} rows={2} placeholder="What has been done..." />
            </label>
            <label>
              Challenges
              <textarea value={challenges} onChange={(e) => setChallenges(e.target.value)} rows={2} placeholder="Current obstacles..." />
            </label>
            <label>
              Next Steps
              <textarea value={nextSteps} onChange={(e) => setNextSteps(e.target.value)} rows={2} placeholder="What comes next..." />
            </label>
            <label>
              Status
              <select value={progressStatus} onChange={(e) => setProgressStatus(e.target.value)}>
                <option value="not_started">Not Started</option>
                <option value="work_scheduled">Work Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="delayed">Delayed</option>
                <option value="temporarily_paused">Temporarily Paused</option>
                <option value="completed_awaiting_verification">Completed, Awaiting Verification</option>
              </select>
            </label>
            <label>
              Expected Completion
              <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} />
            </label>
            <label>
              Visibility
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                <option value="internal">Internal Only</option>
                <option value="public">Public Summary</option>
              </select>
            </label>
            <button type="submit" disabled={submitting || progressSummary.length < 10}>
              {submitting ? "Saving..." : "Add Progress Update"}
            </button>
          </form>
        </div>
      </div>
      <div className="inst-tab-list-col">
        <div className="inst-card">
          <h2>Progress History ({updates.length})</h2>
          {updates.length === 0 ? (
            <p className="inst-muted-text">No progress updates yet.</p>
          ) : (
            <div className="inst-record-list">
              {updates.map((u) => (
                <div key={u.id} className="inst-record-item">
                  <div className="inst-record-header">
                    <span className={`inst-mini-badge inst-mini-badge-${u.progress_status}`}>{u.progress_status.replace(/_/g, " ")}</span>
                    <span className="inst-vis-badge">{u.visibility}</span>
                    <span className="inst-record-date">{new Date(u.created_at).toLocaleDateString("en-GB")}</span>
                  </div>
                  <p className="inst-record-summary">{u.progress_summary}</p>
                  {u.work_completed && <p className="inst-record-detail"><strong>Completed:</strong> {u.work_completed}</p>}
                  {u.challenges && <p className="inst-record-detail"><strong>Challenges:</strong> {u.challenges}</p>}
                  {u.next_steps && <p className="inst-record-detail"><strong>Next:</strong> {u.next_steps}</p>}
                  <span className="inst-record-by">by {u.author?.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Resolution tab ──

function ResolutionTab({ incident, data, onReload }: { incident: Incident; data: InstitutionalIncidentDetail; onReload: () => Promise<void> }) {
  const [resSummary, setResSummary] = useState("");
  const [actions, setActions] = useState("");
  const [resDate, setResDate] = useState("");
  const [resNotes, setResNotes] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [submitting, setSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState("");
  const [reopenReason, setReopenReason] = useState("");
  const [reopening, setReopening] = useState(false);
  const [showReopen, setShowReopen] = useState(false);

  async function handleResolve() {
    setSubmitting(true);
    setFormError("");
    try {
      await api.post(`/institutional/incidents/${incident.id}/resolve`, {
        resolution_summary: resSummary,
        actions_taken: actions,
        resolution_date: resDate,
        supporting_notes: resNotes || null,
        visibility,
        version: incident.version,
      });
      setShowConfirm(false);
      await onReload();
    } catch (err: any) {
      if (err.status === 409) {
        setFormError("Incident modified by another user. Reloading...");
        await onReload();
      } else {
        setFormError(err.message || "Failed to resolve.");
      }
    }
    setSubmitting(false);
  }

  if (incident.response_status === "resolved") {
    return (
      <div className="inst-card inst-card-success">
        <h2>Incident Resolved</h2>
        {data.resolutions.map((r) => (
          <div key={r.id} className="inst-resolution-detail">
            <div className="inst-fields">
              <div className="inst-field">
                <span className="inst-field-label">Resolved By</span>
                <span>{r.resolver?.name}</span>
              </div>
              <div className="inst-field">
                <span className="inst-field-label">Date</span>
                <span>{r.resolution_date}</span>
              </div>
            </div>
            <div className="inst-desc-block">
              <span className="inst-field-label">Summary</span>
              <p className="inst-desc-text">{r.resolution_summary}</p>
            </div>
            <div className="inst-desc-block">
              <span className="inst-field-label">Actions Taken</span>
              <p className="inst-desc-text">{r.actions_taken}</p>
            </div>
            {r.supporting_notes && (
              <div className="inst-desc-block">
                <span className="inst-field-label">Notes</span>
                <p className="inst-desc-text">{r.supporting_notes}</p>
              </div>
            )}
          </div>
        ))}

        {/* Reopen incident */}
        <div style={{ marginTop: "1rem", borderTop: "1px solid var(--border)", paddingTop: "0.75rem" }}>
          {!showReopen ? (
            <button className="inst-cancel-btn" onClick={() => setShowReopen(true)}>
              Reopen Incident
            </button>
          ) : (
            <div className="inst-form" style={{ gap: "0.5rem" }}>
              <label style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--ink-soft)" }}>
                Reason for reopening
                <textarea
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  rows={2}
                  placeholder="Explain why this incident needs to be reopened (min 5 chars)"
                  style={{ padding: "0.45rem 0.6rem", border: "1px solid var(--border-strong)", borderRadius: "6px", fontSize: "13px", fontFamily: "inherit", resize: "vertical" }}
                />
              </label>
              {formError && <div className="inst-form-error">{formError}</div>}
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  className="inst-confirm-btn"
                  style={{ background: "var(--status-warning)" }}
                  disabled={reopening || reopenReason.length < 5}
                  onClick={async () => {
                    setReopening(true);
                    setFormError("");
                    try {
                      await api.post(`/institutional/incidents/${incident.id}/reopen`, {
                        reason: reopenReason,
                        version: incident.version,
                      });
                      setShowReopen(false);
                      await onReload();
                    } catch (err: any) {
                      if (err.status === 409) {
                        setFormError("Incident modified by another user. Reloading...");
                        await onReload();
                      } else {
                        setFormError(err.message || "Failed to reopen.");
                      }
                    }
                    setReopening(false);
                  }}
                >
                  {reopening ? "Reopening..." : "Confirm Reopen"}
                </button>
                <button className="inst-cancel-btn" onClick={() => { setShowReopen(false); setReopenReason(""); }}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="inst-card">
      <h2>Record Resolution</h2>

      {!showConfirm ? (
        <form
          onSubmit={(e) => { e.preventDefault(); setShowConfirm(true); }}
          className="inst-form"
        >
          <label>
            Resolution Summary *
            <textarea value={resSummary} onChange={(e) => setResSummary(e.target.value)} rows={3} required minLength={10} placeholder="Summarise what was resolved..." />
          </label>
          <label>
            Actions Taken *
            <textarea value={actions} onChange={(e) => setActions(e.target.value)} rows={3} required minLength={10} placeholder="List the actions that were taken..." />
          </label>
          <label>
            Resolution Date *
            <input type="date" value={resDate} onChange={(e) => setResDate(e.target.value)} required />
          </label>
          <label>
            Supporting Notes
            <textarea value={resNotes} onChange={(e) => setResNotes(e.target.value)} rows={2} />
          </label>
          <label>
            Visibility
            <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              <option value="public">Public (visible to residents)</option>
              <option value="internal">Internal Only</option>
            </select>
          </label>
          <button type="submit" disabled={resSummary.length < 10 || actions.length < 10 || !resDate}>
            Review Before Confirming
          </button>
        </form>
      ) : (
        <div className="inst-confirm-block">
          <h3>Confirm Resolution</h3>
          <div className="inst-confirm-summary">
            <p><strong>Summary:</strong> {resSummary}</p>
            <p><strong>Actions:</strong> {actions}</p>
            <p><strong>Date:</strong> {resDate}</p>
            {resNotes && <p><strong>Notes:</strong> {resNotes}</p>}
            <p><strong>Visibility:</strong> {visibility === "public" ? "Public" : "Internal"}</p>
          </div>
          {formError && <div className="inst-form-error">{formError}</div>}
          <div className="inst-confirm-actions">
            <button className="inst-confirm-btn" onClick={handleResolve} disabled={submitting}>
              {submitting ? "Resolving..." : "Confirm Resolution"}
            </button>
            <button className="inst-cancel-btn" onClick={() => setShowConfirm(false)}>
              Go Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── History tab ──

function HistoryTab({ incidentId }: { incidentId: number }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<any[]>(`/institutional/incidents/${incidentId}/history`)
      .then(setLogs)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [incidentId]);

  if (loading) return <div className="inst-loading">Loading history...</div>;

  return (
    <div className="inst-card">
      <h2>Activity History</h2>
      {logs.length === 0 ? (
        <p className="inst-muted-text">No activity recorded yet.</p>
      ) : (
        <div className="inst-history-list">
          {logs.map((log) => (
            <div key={log.id} className="inst-history-event">
              <div className="inst-history-event-header">
                <span className="inst-history-action">{log.action.replace(/\./g, " → ").replace(/_/g, " ")}</span>
                <span className="inst-history-event-date">{new Date(log.created_at).toLocaleString("en-GB")}</span>
              </div>
              <span className="inst-history-event-by">by {log.user?.name || "System"}</span>
              {log.reason && <p className="inst-history-event-reason">{log.reason}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
