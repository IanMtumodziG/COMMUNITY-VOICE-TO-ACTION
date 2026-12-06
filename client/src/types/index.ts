export interface Community {
  id: number;
  name: string;
  city: string;
  country: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: "resident" | "moderator" | "institutional_staff" | "admin";
  phone: string | null;
  mfa_enabled: boolean;
  community_id: number | null;
  community: Community | null;
  created_at?: string;
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
}

export interface Report {
  id: number;
  reference_number: string;
  user_id: number;
  category_id: number;
  community_id: number;
  description: string;
  landmark: string;
  contact_info: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  category: Category;
  community: Community;
}

export interface TrackResult {
  reference_number: string;
  category: Category;
  community: Community;
  landmark: string;
  status: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface StoreReportResponse {
  message: string;
  report: Report;
}

export interface ReportLocation {
  id: number;
  report_id: number;
  latitude: number;
  longitude: number;
  accuracy_metres: number | null;
  source: "gps" | "map_pin";
  created_at: string;
  updated_at: string;
}

export interface ReportAttachment {
  id: number;
  report_id: number;
  uploaded_by: number;
  original_filename: string;
  mime_type: string;
  file_size: number;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportDetail extends Report {
  location: ReportLocation | null;
  attachments: ReportAttachment[];
  clarifications?: ClarificationRequest[];
}

export interface LocationResponse {
  message: string;
  location: ReportLocation;
}

export interface AttachmentResponse {
  message: string;
  attachment: ReportAttachment;
}

// M04 — Moderation types

export interface ModerationDecision {
  id: number;
  report_id: number;
  moderator_id: number;
  decision: string;
  reason: string;
  previous_status: string | null;
  new_status: string;
  created_at: string;
  moderator?: { id: number; name: string };
}

export interface ClarificationRequest {
  id: number;
  report_id: number;
  requested_by: number;
  message: string;
  response: string | null;
  status: string;
  responded_at: string | null;
  created_at: string;
}

export interface ModerationReport extends Report {
  review_status: string;
  incident_id: number | null;
  version: number;
  attachments_count?: number;
  location: ReportLocation | null;
  attachments: ReportAttachment[];
  moderation_decisions?: ModerationDecision[];
  clarifications?: ClarificationRequest[];
}

export interface ModerationStats {
  pending: number;
  in_review: number;
  clarification: number;
  linked: number;
  reviewed: number;
  total: number;
}

export interface RelatedMatch {
  report: Report & { location?: ReportLocation | null };
  score: number;
  reasons: string[];
}

export interface Incident {
  id: number;
  reference: string;
  title: string;
  category_id: number;
  community_id: number;
  location_description: string | null;
  summary: string | null;
  status: string;
  response_status: string;
  priority: "low" | "normal" | "high" | "urgent";
  acknowledged_by: number | null;
  acknowledged_at: string | null;
  assigned_to: number | null;
  assigned_by: number | null;
  assigned_at: string | null;
  escalated_at: string | null;
  escalation_reason: string | null;
  reopened_at: string | null;
  reopen_reason: string | null;
  reopened_by: number | null;
  acknowledgement_deadline: string | null;
  resolution_deadline: string | null;
  created_by: number;
  version: number;
  created_at: string;
  updated_at: string;
  category?: Category;
  community?: Community;
  creator?: { id: number; name: string };
  acknowledger?: { id: number; name: string };
  assignee?: { id: number; name: string };
  assigner?: { id: number; name: string };
  reports?: Report[];
  reports_count?: number;
  acknowledgements?: IncidentAcknowledgement[];
  assignments?: IncidentAssignmentRecord[];
}

// M05 — Institutional Response types

export interface IncidentAcknowledgement {
  id: number;
  incident_id: number;
  acknowledged_by: number;
  note: string | null;
  acknowledged_at: string;
  acknowledger?: { id: number; name: string };
}

export interface IncidentAssignmentRecord {
  id: number;
  incident_id: number;
  assigned_to: number;
  assigned_by: number;
  note: string | null;
  due_date: string | null;
  priority: string | null;
  status: string;
  created_at: string;
  officer?: { id: number; name: string };
  assigner?: { id: number; name: string };
}

export interface InvestigationRecord {
  id: number;
  incident_id: number;
  investigating_officer: number;
  summary: string;
  findings: string | null;
  status: string;
  visibility: string;
  internal_notes?: string | null;
  investigation_date: string | null;
  created_at: string;
  officer?: { id: number; name: string };
}

export interface PlannedWork {
  id: number;
  incident_id: number;
  created_by: number;
  work_description: string;
  proposed_action: string | null;
  responsible_officer: number | null;
  expected_start_date: string | null;
  expected_completion_date: string | null;
  resources: string | null;
  planning_notes: string | null;
  approval_status: string;
  approved_by: number | null;
  approved_at: string | null;
  visibility: string;
  created_at: string;
  creator?: { id: number; name: string };
  responsible_officer_user?: { id: number; name: string };
  approver?: { id: number; name: string };
}

export interface ProgressUpdate {
  id: number;
  incident_id: number;
  updated_by: number;
  progress_summary: string;
  work_completed: string | null;
  challenges: string | null;
  next_steps: string | null;
  expected_completion_date: string | null;
  progress_status: string;
  visibility: string;
  created_at: string;
  author?: { id: number; name: string };
}

export interface IncidentResolutionRecord {
  id: number;
  incident_id: number;
  resolved_by: number;
  resolution_summary: string;
  actions_taken: string;
  resolution_date: string;
  supporting_notes: string | null;
  visibility: string;
  created_at: string;
  resolver?: { id: number; name: string };
}

export interface InstitutionalStats {
  total: number;
  awaiting_acknowledgement: number;
  acknowledged: number;
  assigned: number;
  under_investigation: number;
  planning: number;
  in_progress: number;
  resolved: number;
}

export interface InstitutionalIncidentDetail {
  incident: Incident;
  investigations: InvestigationRecord[];
  planned_work: PlannedWork[];
  progress_updates: ProgressUpdate[];
  resolutions: IncidentResolutionRecord[];
}

export interface EligibleOfficer {
  id: number;
  name: string;
  role: string;
  community_id: number | null;
}

// M06 — Notification types

export interface AppNotification {
  id: number;
  user_id: number;
  report_id: number | null;
  incident_id: number | null;
  event_key: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportUpdate {
  id: number;
  type: "progress" | "resolution";
  summary: string;
  status?: string;
  actions_taken?: string;
  date: string;
}

export interface IncidentSummary {
  reference: string;
  title: string;
  response_status: string | null;
  status: string;
}

// M07 — Resolution Feedback types

export interface ResolutionSummary {
  id: number;
  resolution_summary: string;
  actions_taken: string;
  resolution_date: string;
  incident_reference: string;
  incident_title: string;
  incident_response_status: string;
}

export interface ResolutionFeedbackRecord {
  id: number;
  reference: string;
  report_id: number;
  incident_id: number;
  resolution_id: number;
  user_id: number;
  outcome: "resolved" | "unresolved" | "partly_improved" | "recurring";
  explanation: string | null;
  is_current: boolean;
  review_status: string;
  created_at: string;
  updated_at: string;
  report?: {
    id: number;
    reference_number: string;
    community_id: number;
    community?: Community;
    category?: Category;
    status?: string;
    description?: string;
  };
  incident?: { id: number; reference: string; title: string; status?: string; response_status?: string };
  resolution?: { id: number; resolution_summary: string; actions_taken: string; resolution_date: string };
  user?: { id: number; name: string };
  reviews?: FeedbackReviewRecord[];
  referrals?: FeedbackReferralRecord[];
}

export interface FeedbackEligibility {
  eligible: boolean;
  reason: string | null;
  resolution: ResolutionSummary | null;
  current_feedback: ResolutionFeedbackRecord | null;
  feedback_history: ResolutionFeedbackRecord[];
  has_current_feedback?: boolean;
}

export interface FeedbackReviewRecord {
  id: number;
  feedback_id: number;
  moderator_id: number;
  decision: string;
  notes: string | null;
  previous_review_status: string;
  new_review_status: string;
  created_at: string;
  moderator?: { id: number; name: string };
}

export interface FeedbackReferralRecord {
  id: number;
  feedback_id: number;
  incident_id: number;
  resolution_id: number;
  reason: string;
  referred_by: number;
  referral_status: string;
  created_at: string;
  updated_at: string;
  feedback?: { id: number; reference: string; outcome: string; review_status: string };
  incident?: { id: number; reference: string; title: string };
  referrer?: { id: number; name: string };
}

export interface FeedbackStats {
  total: number;
  resolved: number;
  unresolved: number;
  partly_improved: number;
  recurring: number;
  awaiting_review: number;
  under_review: number;
  reviewed: number;
}

export interface FeedbackDetailResponse {
  feedback: ResolutionFeedbackRecord;
  feedback_history: ResolutionFeedbackRecord[];
}

export interface ReportUpdatesResponse {
  report: {
    id: number;
    reference_number: string;
    description: string;
    landmark: string;
    status: string;
    category: Category;
    community: Community;
    created_at: string;
  };
  incident_summary: IncidentSummary | null;
  updates: ReportUpdate[];
  notifications: AppNotification[];
}

// M08 — Dashboard Analytics types

export interface AnalyticsMetrics {
  total_reports: number;
  total_incidents: number;
  unacknowledged: number;
  under_investigation: number;
  work_in_progress: number;
  resolved_incidents: number;
  feedback_received: number;
  requiring_review: number;
}

export interface ReportsVsIncidents {
  total_reports: number;
  reports_linked: number;
  reports_pending_moderation: number;
  total_incidents: number;
  incidents_with_multiple_reports: number;
}

export interface CommunityStatRow {
  community_id: number;
  community_name: string;
  reports: number;
  incidents: number;
  unresolved: number;
  resolved: number;
  feedback: number;
  recurring: number;
}

export interface CategoryStatRow {
  category_id: number;
  category_name: string;
  reports: number;
  incidents: number;
}

export interface AnalyticsSummaryResponse {
  generated_at: string;
  metrics: AnalyticsMetrics;
  reports_vs_incidents: ReportsVsIncidents;
  incident_statuses: Record<string, number>;
  community_stats: CommunityStatRow[];
  category_stats: CategoryStatRow[];
}

export interface AcknowledgementPerformance {
  total_acknowledged: number;
  total_awaiting: number;
  avg_hours: number | null;
  median_hours: number | null;
}

export interface FeedbackPerformance {
  total: number;
  resolved: number;
  unresolved: number;
  partly_improved: number;
  recurring: number;
  awaiting_review: number;
  referred: number;
  confirmation_rate: number | null;
}

export interface TrendRow {
  period: string;
  reports: number;
  incidents_created: number;
  incidents_acknowledged: number;
  incidents_resolved: number;
}

export interface RecentActivityRow {
  id: number;
  action: string;
  user_name: string;
  user_role: string;
  auditable_type: string;
  auditable_id: number;
  created_at: string;
}

export interface AnalyticsPerformanceResponse {
  generated_at: string;
  acknowledgement: AcknowledgementPerformance;
  assignment: { avg_hours: number | null };
  resolution: { total_resolved: number; avg_hours: number | null };
  feedback: FeedbackPerformance;
  trends: TrendRow[];
  recent_activity: RecentActivityRow[];
}

export interface AuditLogEntry {
  id: number;
  user_id: number | null;
  action: string;
  auditable_type: string;
  auditable_id: number;
  reason: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  user?: { id: number; name: string; role: string };
}
