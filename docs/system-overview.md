# Community Voice to Action (CVA) — System Overview

**Version:** 1.0  
**Date:** 5 December 2026  
**Purpose:** Complete end-to-end documentation of how the CVA platform works, covering every module from resident registration through institutional resolution and analytics.

---

## Table of Contents

1. [System Architecture](#1-system-architecture)
2. [Technology Stack](#2-technology-stack)
3. [User Roles and Permissions](#3-user-roles-and-permissions)
4. [Module-by-Module Walkthrough](#4-module-by-module-walkthrough)
   - [M00 — Project Scaffolding](#m00--project-scaffolding)
   - [M01 — Authentication and Registration](#m01--authentication-and-registration)
   - [M02 — Report Submission](#m02--report-submission)
   - [M03 — Location and Photo Attachments](#m03--location-and-photo-attachments)
   - [M04 — Moderation and Review](#m04--moderation-and-review)
   - [M05 — Institutional Response](#m05--institutional-response)
   - [M06 — Notifications](#m06--notifications)
   - [M07 — Resolution Feedback](#m07--resolution-feedback)
   - [M08 — Analytics Dashboard and Audit](#m08--analytics-dashboard-and-audit)
   - [M09 — Controlled Pilot Readiness](#m09--controlled-pilot-readiness)
5. [Data Flow Summary](#5-data-flow-summary)
6. [Security Model](#6-security-model)
7. [Database Schema Overview](#7-database-schema-overview)
8. [API Route Map](#8-api-route-map)
9. [Frontend Page Map](#9-frontend-page-map)
10. [Environment and Deployment](#10-environment-and-deployment)

---

## 1. System Architecture

CVA is a single-page application with a decoupled frontend and backend:

```
┌─────────────────────────┐         ┌─────────────────────────┐
│      Frontend (SPA)     │  HTTP   │      Backend (API)      │
│  React 19 + TypeScript  │ ──────► │   Laravel 13 (PHP 8.5)  │
│  Vite dev server :5173  │ ◄────── │   php artisan serve     │
│                         │  JSON   │        :8000             │
└─────────────────────────┘         └────────────┬────────────┘
                                                 │
                                                 ▼
                                    ┌─────────────────────────┐
                                    │   MariaDB 10.11 (XAMPP) │
                                    │   MySQL-compatible      │
                                    │   root / no password    │
                                    └─────────────────────────┘
```

- The **frontend** is a React single-page application bundled by Vite. It runs on port 5173 during development. The Vite config proxies any request starting with `/api` to the Laravel backend on port 8000.
- The **backend** is a Laravel 13 application exposing a RESTful JSON API. It handles authentication, validation, business logic, and database access.
- The **database** is MariaDB 10.11 running through XAMPP. It is MySQL-compatible, accessed by Laravel through the `mysql` driver with `root` and no password in development.

There is no server-side HTML rendering. The frontend fetches all data through API calls and renders everything in the browser.

---

## 2. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend framework | React 19 | Component-based UI rendering |
| Frontend language | TypeScript | Type safety across all frontend code |
| Build tool | Vite | Fast development server with hot module replacement and production bundling |
| Routing | React Router v6 | Client-side page navigation without full-page reloads |
| Styling | Plain CSS with custom properties | Design tokens for colours, spacing, typography — no CSS framework |
| Font | Inter (Google Fonts CDN) | Clean sans-serif typeface loaded from Google's CDN |
| Backend framework | Laravel 13 | PHP web framework with routing, ORM, validation, middleware |
| Backend language | PHP 8.5 | Server-side language running Laravel |
| Authentication | Laravel Sanctum | Token-based API authentication — issues a plain-text token on login, validated on every protected request |
| Database | MariaDB 10.11 | Relational database storing all application data |
| Database ORM | Eloquent | Laravel's built-in object-relational mapper |
| File storage | Local disk (`storage/app`) | Uploaded photos stored on the server filesystem |
| Email | `MAIL_MAILER=log` | No real email delivery — all mail is written to Laravel's log file for development |

---

## 3. User Roles and Permissions

The system defines four roles in the `User` model (`server/app/Models/User.php`):

| Role | Constant | Who they are | What they can do |
|------|----------|-------------|-----------------|
| `resident` | `ROLE_RESIDENT` | Community members in Manase or Nancholi | Submit reports, add location/photos, respond to clarification requests, view their own reports, receive notifications, provide resolution feedback |
| `moderator` | `ROLE_MODERATOR` | CVA platform moderators | Everything a resident can do, plus: review reports, accept/reject/flag reports, request clarification from residents, create incidents, link reports to incidents, review resident feedback, create referrals, view analytics |
| `institutional_staff` | `ROLE_INSTITUTIONAL_STAFF` | Water board officers, district council staff | Everything a resident can do, plus: acknowledge incidents, assign officers, conduct investigations, plan corrective work, approve work plans, log progress updates, resolve incidents, view analytics |
| `admin` | `ROLE_ADMIN` | System administrators | Everything all other roles can do, plus: create and manage staff accounts, change user roles, view the full audit log, access all administrative functions |

### How roles are enforced

**Backend:** The `CheckRole` middleware (`server/app/Http/Middleware/CheckRole.php`) is attached to route groups. It reads the authenticated user's `role` field and checks it against the allowed roles for that route group. If the user's role is not in the allowed list, the middleware returns a `403 Forbidden` JSON response. Example from `routes/api.php`:

```php
Route::middleware('role:moderator,admin')->prefix('moderation')->group(function () {
    // Only moderators and admins can access these routes
});
```

**Frontend:** The `AppShell` component reads the user's role from the auth context and builds the sidebar navigation conditionally. Residents see a simple flat menu. Staff and admins see grouped sections with role-appropriate items. This is a convenience — even if a resident manually typed an admin URL, the backend API would reject the request with 403.

---

## 4. Module-by-Module Walkthrough

### M00 — Project Scaffolding

**What it sets up:**

- Laravel project with database migrations for the core tables: `users`, `communities`, `categories`
- React project with Vite, TypeScript configuration, design tokens in CSS custom properties
- API health check endpoint at `GET /health` that verifies the database connection
- Base CSS with the full colour system, typography, and shared component styles
- Vite proxy configuration so the frontend can call `/api/*` and reach Laravel

**Key files:**
- `server/.env` — database credentials, app key, mail configuration
- `client/vite.config.ts` — proxy rule forwarding `/api` to `http://localhost:8000`
- `client/src/index.css` — all CSS custom properties (design tokens)

---

### M01 — Authentication and Registration

**How registration works:**

1. The resident visits `/register` in the browser.
2. The `RegisterPage` component renders a form asking for: full name, email, password, password confirmation, community (dropdown loaded from `GET /communities`), and optional phone number.
3. On submit, the frontend calls `POST /register` with the form data.
4. The backend `AuthController::register()` method:
   - Validates all fields (name required, email unique, password minimum 8 characters, community must exist in the database).
   - Creates a new `User` record with `role: resident`. The password is automatically hashed by Laravel's `hashed` cast on the model.
   - Generates a Sanctum API token by calling `$user->createToken('auth')`.
   - Returns the user object and the plain-text token in the JSON response.
5. The frontend's `AuthProvider` stores the token in `localStorage` and sets the user in React state.
6. All subsequent API calls include the token in the `Authorization: Bearer <token>` header (handled by the `api` utility in `client/src/lib/api.ts`).

**How login works:**

1. The resident visits `/login`.
2. The `LoginPage` component renders email and password fields.
3. On submit, the frontend calls `POST /login`.
4. The backend `AuthController::login()` method:
   - Finds the user by email.
   - Verifies the password against the stored hash.
   - If valid, creates and returns a new Sanctum token.
   - If invalid, returns a `401 Unauthorized` response.
5. The frontend stores the token and redirects to `/dashboard`.

**How session persistence works:**

- On every page load, the `AuthProvider` checks if a token exists in `localStorage`.
- If it does, it calls `GET /user` with the token to fetch the current user's data.
- If the token is expired or invalid, the backend returns 401, the frontend removes the token, and the user is redirected to `/login`.

**How logout works:**

1. The user clicks "Sign Out" in the sidebar.
2. The frontend calls `POST /logout`.
3. The backend `AuthController::logout()` deletes the user's current Sanctum token from the database.
4. The frontend removes the token from `localStorage` and clears the user from React state.
5. The user is redirected to the landing page.

---

### M02 — Report Submission

**What happens when a resident submits a report:**

1. The resident navigates to `/report` (sidebar: "Submit a Report").
2. The `ReportForm` component loads:
   - `GET /categories` → list of issue categories (e.g., "Burst Pipe", "No Water Supply", "Contaminated Water")
   - `GET /communities` → list of communities (e.g., "Manase, Blantyre", "Nancholi, Blantyre")
3. The resident fills in:
   - **Issue Category** — dropdown selection
   - **Community / Area** — dropdown selection
   - **Description** — free text, 10–5000 characters, describing the problem
   - **Nearby Landmark** — text field, 5–500 characters, so responders can find the location
   - **Contact Information** — optional, for the institution to reach them
4. When the form loads, a cryptographic **idempotency key** is generated (48-character hex string from `crypto.getRandomValues`). This key is sent with the report.
5. On submit, the frontend calls `POST /reports` with all fields plus the idempotency key.
6. The backend `ReportController::store()` method:
   - First checks if a report with the same idempotency key already exists for this user. If yes, returns the existing report (prevents duplicates from double-clicks or network retries).
   - If no duplicate, wraps the creation in a database transaction with a row-level lock (`lockForUpdate`) to prevent race conditions.
   - Generates a unique reference number using `Report::generateReference()`.
   - Creates the `Report` record with `status: submitted`.
   - Returns the report with its reference number.
7. The frontend shows a success screen with the reference number and options to add location/photos, view reports, or submit another.

**Idempotency explained:** If the user clicks "Submit" and the network is slow, they might click again. Without idempotency, two identical reports would be created. The idempotency key ensures that even if the same request arrives twice, only one report is created. The second request returns the already-created report.

---

### M03 — Location and Photo Attachments

**After submitting a report, the resident can enhance it with location and photos.**

**Location capture:**

1. On the report detail page (`/reports/:id`), there is a "Capture GPS Location" button.
2. When clicked, the browser calls `navigator.geolocation.getCurrentPosition()` to get the device's GPS coordinates.
3. The frontend sends `POST /reports/:id/location` with latitude, longitude, accuracy in metres, and source (`gps`).
4. The backend `ReportLocationController::store()` creates a `report_locations` record linked to the report.
5. The location is displayed on the page with coordinates.
6. The resident can remove it (`DELETE /reports/:id/location`) and recapture.

**Photo upload:**

1. The report detail page has an "Add Photos" button that opens a file picker.
2. The resident selects one or more image files.
3. For each file, the frontend:
   - Generates an idempotency key for that specific file.
   - Sends `POST /reports/:id/attachments` as a `multipart/form-data` request with the file and the idempotency key.
4. The backend `ReportAttachmentController::store()`:
   - Validates the file (type, size limits).
   - Checks the idempotency key to avoid duplicate uploads.
   - Stores the file on disk in Laravel's storage directory.
   - Creates a `report_attachments` record with the original filename, MIME type, and file size.
5. Photos are displayed as thumbnails on the report detail page.
6. The resident can delete individual photos (`DELETE /reports/:id/attachments/:attachmentId`).

---

### M04 — Moderation and Review

**This is where moderators assess incoming reports and decide what action to take.**

**Moderator workflow:**

1. A moderator logs in and navigates to the **Review** section.
2. The **Review Queue** page (`/review`) loads:
   - `GET /moderation/stats` → counts: pending, in_review, clarification, linked, reviewed, total.
   - `GET /moderation/queue` → paginated list of reports awaiting moderation, with filters for status, community, category.
3. The moderator clicks on a report to review it (`/review/:id`):
   - `GET /moderation/reports/:id` → full report details including description, landmark, location, photos, any previous decisions, clarification history.
   - `GET /moderation/reports/:id/related` → the backend searches for related reports by matching category, community, timeframe, and geographic proximity. Returns a list of matches with a similarity score and reasons (e.g., "Same category", "Within 500m", "Reported in last 7 days").

4. The moderator has three options:

   **Option A — Accept the report:**
   - `POST /moderation/reports/:id/decide` with `decision: "accept"` and a reason.
   - The report status changes to `verified`.
   - The moderator can then link it to an existing incident or create a new one.

   **Option B — Request clarification:**
   - `POST /moderation/reports/:id/clarification` with a question message.
   - The report status changes to `clarification_requested`.
   - The resident receives a notification and can respond on their report detail page.
   - When the resident responds (`POST /clarifications/:id/respond`), the status returns to `pending` and the report re-enters the queue.

   **Option C — Reject the report:**
   - `POST /moderation/reports/:id/decide` with `decision: "reject"` and a reason.
   - The report status changes to `rejected`.
   - The resident is notified.

5. **Creating incidents:**
   - `POST /moderation/incidents` with a title, category, community, and optional location description and summary.
   - An incident groups one or more related reports into a single case for institutional response.
   - `POST /moderation/incidents/:id/link` — links a report to the incident.

6. **Viewing incidents:**
   - `GET /moderation/incidents` → list of all incidents.
   - `GET /moderation/incidents/:id` → incident details with linked reports.

**Optimistic locking:** Reports have a `version` column. When a moderator submits a decision, the backend checks that the version hasn't changed since they loaded the report. If another moderator made a change in the meantime, the request is rejected with a conflict error, and the moderator must reload and try again. This prevents two moderators from accidentally making conflicting decisions on the same report.

---

### M05 — Institutional Response

**This module handles the full lifecycle of responding to an incident, from acknowledgement through resolution.**

**The institutional workflow has six stages:**

**Stage 1 — Acknowledgement:**
- An institutional staff member sees the incident in their queue at `/response`.
- `GET /institutional/stats` → counts by response status (awaiting_acknowledgement, acknowledged, assigned, under_investigation, planning, in_progress, resolved).
- `GET /institutional/queue` → incidents assigned to their community.
- They acknowledge receipt: `POST /institutional/incidents/:id/acknowledge` with an optional note.
- The incident's `response_status` changes from `awaiting_acknowledgement` to `acknowledged`.

**Stage 2 — Assignment:**
- `GET /institutional/incidents/:id/officers` → list of eligible officers (institutional staff in the same community).
- `POST /institutional/incidents/:id/assign` with the officer's ID, optional note, due date, and priority.
- The `response_status` changes to `assigned`.

**Stage 3 — Investigation:**
- The assigned officer investigates the issue on the ground.
- `POST /institutional/incidents/:id/investigations` with a summary of findings, investigation date, status, and visibility level (public or internal).
- The `response_status` changes to `under_investigation`.
- Internal notes are only visible to institutional staff, not to residents.

**Stage 4 — Planning corrective work:**
- `POST /institutional/incidents/:id/planned-work` with a description of proposed work, responsible officer, expected start and completion dates, required resources, and planning notes.
- The `response_status` changes to `planning_corrective_work`.
- Another officer can approve the plan: `POST /institutional/incidents/:id/planned-work/:workId/approve`.

**Stage 5 — Work in progress:**
- `POST /institutional/incidents/:id/progress` with a progress summary, work completed, challenges encountered, next steps, and expected completion date.
- The `response_status` changes to `in_progress` or `work_scheduled`.
- Multiple progress updates can be added over time.

**Stage 6 — Resolution:**
- `POST /institutional/incidents/:id/resolve` with a resolution summary, actions taken, resolution date, and optional supporting notes.
- The `response_status` changes to `resolved`.
- All residents who submitted linked reports are notified that the issue has been resolved.

**Full history:** At any point, `GET /institutional/incidents/:id/history` returns all acknowledgements, assignments, investigations, planned work, progress updates, and resolutions in chronological order.

---

### M06 — Notifications

**How notifications work:**

The `NotificationService` on the backend creates notifications automatically when significant events occur. It uses a template system — each notification type has a predefined title and message template, with placeholders filled in from the event data.

**Events that trigger notifications:**
- Report status changes (verified, rejected, clarification requested)
- Incident created from a report
- Incident acknowledged, assigned, investigation completed
- Progress updates on an incident
- Incident resolved
- Feedback reviewed

**Deduplication:** Each notification has an `event_key` (e.g., `report.123.verified`). The service checks if a notification with that key already exists for the user. If it does, no duplicate is created.

**Frontend:**
- `GET /notifications` → paginated list of all notifications for the logged-in user.
- `GET /notifications/unread-count` → integer count of unread notifications (polled every 60 seconds by the `AppShell`).
- `POST /notifications/:id/read` → marks a single notification as read.
- `POST /notifications/mark-all-read` → marks all as read.
- `POST /notifications/:id/unread` → marks one as unread again.
- `GET /reports/:id/updates` → all updates and notifications specific to one report (used on the report detail page to show a timeline).

The unread count appears as a badge on both the topbar bell icon and the sidebar "Notifications" nav item.

---

### M07 — Resolution Feedback

**After an incident is resolved, residents whose reports were linked to that incident can provide feedback on whether the resolution actually fixed the problem.**

**Resident flow:**

1. The resident visits their report detail page.
2. `GET /reports/:id/feedback-eligibility` checks:
   - Is the report linked to an incident?
   - Is that incident resolved?
   - Has the resident already submitted current feedback?
   - Returns the resolution details and any existing feedback.
3. If eligible, the resident submits feedback: `POST /reports/:id/feedback` with:
   - **Outcome:** `resolved` (issue is fixed), `unresolved` (issue persists), `partly_improved` (better but not fully fixed), or `recurring` (keeps coming back).
   - **Explanation:** optional free-text elaboration.
4. The feedback is created with `review_status: awaiting_review` and `is_current: true`.
5. The resident can revise their feedback once: `POST /feedback/:id/revise` — the old feedback's `is_current` is set to `false`, and the new version becomes current.

**Moderator review flow:**

1. Moderators navigate to `/review/feedback` (sidebar: "Feedback Review").
2. `GET /moderation/feedback/stats` → counts by outcome and review status.
3. `GET /moderation/feedback/queue` → paginated list of feedback awaiting review.
4. For each feedback item (`GET /moderation/feedback/:id`):
   - View the feedback, the original report, the incident, the resolution, and the full feedback history.
   - `POST /moderation/feedback/:id/review` with a decision (`acknowledged`, `escalated`, `dismissed`) and notes.
5. If the feedback indicates the resolution failed:
   - `POST /moderation/feedback/:id/referral` creates a referral back to the institutional team with a reason.
   - `POST /moderation/feedback/referrals/:id/status` updates the referral status as the institution responds.

**Why this matters:** This closes the feedback loop. Without it, the institution resolves an issue and moves on. With feedback, they learn whether their resolution actually worked for the community.

---

### M08 — Analytics Dashboard and Audit

**Analytics Dashboard** (`/analytics`) — available to moderators, institutional staff, and admins.

`GET /analytics/summary` returns:
- **Metrics:** total reports, total incidents, unacknowledged incidents, under investigation, work in progress, resolved incidents, feedback received, feedback requiring review.
- **Reports vs Incidents:** total reports, reports linked to incidents, reports still pending moderation, total incidents, incidents with multiple reports.
- **Incident status breakdown:** count per status (awaiting_acknowledgement, acknowledged, assigned, under_investigation, etc.).
- **Community comparison:** per community — reports, incidents, unresolved, resolved, feedback count, recurring issues.
- **Category distribution:** per category — reports and incidents count.

`GET /analytics/performance` returns:
- **Acknowledgement performance:** average and median hours to acknowledge.
- **Assignment performance:** average hours to assign.
- **Resolution performance:** total resolved, average hours to resolve.
- **Feedback distribution:** counts by outcome (resolved, unresolved, partly_improved, recurring), confirmation rate.
- **6-month trends:** monthly counts of reports, incidents created, incidents acknowledged, incidents resolved.
- **Recent activity:** last 20 actions in the system (who did what, when).

**Audit Review** (`/analytics/audit`) — admin only.

`GET /analytics/audit` returns a paginated log of every significant action in the system: report decisions, incident creation, status changes, assignments, resolutions, feedback reviews. Each entry records the user, action, target type, target ID, reason, and timestamp. Admins can search and filter by type, action, and date range.

---

### M09 — Controlled Pilot Readiness

**This module tracks whether the system is ready for a live pilot deployment in Manase and Nancholi.**

**Backend:**
- `readiness_items` table with columns: readiness_area, requirement, status, evidence, responsible_person, blocker, next_action.
- `ReadinessController` auto-seeds 11 default readiness items covering: database migrations, authentication, report submission, moderation, institutional response, notifications, feedback, analytics, regression testing, operational handover, community readiness.
- `GET /readiness` returns all items with an overall readiness classification (technical, operational, live-pilot).
- `PUT /readiness/:id` updates a single item. If status is changed to `verified`, the `evidence` field is required.

**Staging environment:**
- When `VITE_APP_ENV=staging` is set, a yellow banner appears at the top of the page reading "STAGING ENVIRONMENT — Fictional test data only. Not for live use."
- The `StagingDemoSeeder` creates 7 fictional test accounts and sample reports/incidents for testing.

**Documentation:**
- `docs/m09-readiness.md` — overall readiness status and blocking items.
- `docs/m09-regression-plan.md` — 70+ test cases covering all modules.
- `docs/m09-operational-handover.md` — deployment guide, database migration guide, troubleshooting.
- `docs/m09-backup-restoration.md` — backup and restore procedures.
- `docs/m09-uat-and-readiness.md` — user acceptance testing scope and evidence requirements.
- `docs/m09-community-institutional-readiness.md` — 30+ checklist items for community engagement, institutional participation, privacy governance, and hosting ownership.

---

## 5. Data Flow Summary

```
RESIDENT                    MODERATOR                  INSTITUTION               ANALYTICS
   │                            │                           │                        │
   ├─ Register ─────────────────┤                           │                        │
   ├─ Login ────────────────────┤                           │                        │
   │                            │                           │                        │
   ├─ Submit Report ────────────┤                           │                        │
   ├─ Add Location ─────────────┤                           │                        │
   ├─ Upload Photos ────────────┤                           │                        │
   │                            │                           │                        │
   │                 Review Report ──────┐                  │                        │
   │                 Accept / Reject     │                  │                        │
   │  ◄── Request Clarification ◄───────┤                  │                        │
   │  ──► Respond to Clarification ─────┤                  │                        │
   │                            │       │                  │                        │
   │                 Create Incident ────┤                  │                        │
   │                 Link Reports ───────┤                  │                        │
   │                            │       │                  │                        │
   │                            │       └──► Acknowledge ──┤                        │
   │                            │            Assign ───────┤                        │
   │                            │            Investigate ──┤                        │
   │                            │            Plan Work ────┤                        │
   │                            │            Log Progress ─┤                        │
   │                            │            Resolve ──────┤                        │
   │                            │                          │                        │
   │  ◄─── Notification (resolved) ◄───────────────────────┤                        │
   │                            │                          │                        │
   ├─ Submit Feedback ──────────┤                          │                        │
   │                 Review Feedback                       │                        │
   │                 Refer Back ───────────────────────────►│                        │
   │                            │                          │                        │
   │                            │                          │       ◄── Summary ─────┤
   │                            │                          │       ◄── Performance ─┤
   │                            │                          │       ◄── Audit Log ───┤
```

---

## 6. Security Model

| Mechanism | What it does |
|-----------|-------------|
| **Sanctum tokens** | Every API request to a protected route must include a valid token in the `Authorization: Bearer <token>` header. Tokens are stored in the `personal_access_tokens` database table and validated by the `auth:sanctum` middleware. |
| **CheckRole middleware** | Route groups are gated by role. A resident cannot access moderation endpoints, a moderator cannot access admin endpoints, etc. Returns 403 if the role check fails. |
| **Password hashing** | Passwords are automatically hashed using bcrypt via Laravel's `hashed` cast. Plain-text passwords are never stored. |
| **Validation** | Every endpoint validates its input using Laravel's validation rules. Invalid data returns 422 with field-specific error messages. |
| **Optimistic locking** | Reports and incidents have a `version` column. On update, the backend checks the version matches. If another user modified the record since it was loaded, the update is rejected (409 Conflict). This prevents lost updates from concurrent editing. |
| **Idempotency keys** | Report submission and file upload accept an idempotency key. If the same key is sent twice, the second request returns the already-created record instead of creating a duplicate. |
| **CORS** | Laravel's CORS middleware restricts which origins can make API requests. In development, the Vite proxy avoids CORS issues by routing through the same origin. |
| **SQL injection prevention** | All database queries use Eloquent ORM or parameterised queries. User input is never interpolated into raw SQL. |
| **XSS prevention** | React escapes all rendered content by default. User-generated text is rendered as text nodes, not HTML. |
| **File upload validation** | Uploaded files are validated for type and size before being stored. Files are served through a controller endpoint, not directly from a public URL, so the backend controls access. |

---

## 7. Database Schema Overview

| Table | Purpose | Key columns |
|-------|---------|------------|
| `users` | All registered users | id, name, email, password, role, community_id, phone |
| `communities` | Pilot communities | id, name, city, country |
| `categories` | Issue categories | id, name, description, active |
| `reports` | Resident-submitted reports | id, reference_number, user_id, category_id, community_id, description, landmark, contact_info, status, review_status, incident_id, idempotency_key, version |
| `report_locations` | GPS coordinates for reports | id, report_id, latitude, longitude, accuracy_metres, source |
| `report_attachments` | Photos/files attached to reports | id, report_id, uploaded_by, original_filename, mime_type, file_size, disk_path, idempotency_key |
| `moderation_decisions` | Moderator actions on reports | id, report_id, moderator_id, decision, reason, previous_status, new_status |
| `clarification_requests` | Questions from moderators to residents | id, report_id, requested_by, message, response, status, responded_at |
| `incidents` | Grouped issues for institutional response | id, reference, title, category_id, community_id, location_description, summary, status, response_status, acknowledged_by, assigned_to, created_by, version |
| `incident_acknowledgements` | Acknowledgement records | id, incident_id, acknowledged_by, note, acknowledged_at |
| `incident_assignments` | Assignment records | id, incident_id, assigned_to, assigned_by, note, due_date, priority, status |
| `investigations` | Investigation findings | id, incident_id, investigating_officer, summary, findings, status, visibility |
| `planned_works` | Corrective work plans | id, incident_id, created_by, work_description, proposed_action, responsible_officer, expected_start_date, expected_completion_date, resources, approval_status |
| `progress_updates` | Work progress logs | id, incident_id, updated_by, progress_summary, work_completed, challenges, next_steps, progress_status, visibility |
| `incident_resolutions` | Resolution records | id, incident_id, resolved_by, resolution_summary, actions_taken, resolution_date, visibility |
| `notifications` | User notifications | id, user_id, report_id, incident_id, event_key, type, title, message, is_read |
| `resolution_feedback` | Resident feedback on resolutions | id, reference, report_id, incident_id, resolution_id, user_id, outcome, explanation, is_current, review_status |
| `feedback_reviews` | Moderator reviews of feedback | id, feedback_id, moderator_id, decision, notes, previous_review_status, new_review_status |
| `feedback_referrals` | Referrals back to institutions | id, feedback_id, incident_id, resolution_id, reason, referred_by, referral_status |
| `audit_logs` | Full audit trail | id, user_id, action, auditable_type, auditable_id, reason, metadata |
| `readiness_items` | Pilot readiness tracker | id, readiness_area, requirement, status, evidence, responsible_person, blocker, next_action |

---

## 8. API Route Map

### Public (no authentication required)

| Method | URL | Controller | Purpose |
|--------|-----|-----------|---------|
| GET | `/health` | Inline closure | Database connectivity check |
| GET | `/communities` | CommunityController@index | List all communities |
| GET | `/categories` | CategoryController@index | List all categories |
| POST | `/register` | AuthController@register | Create a resident account |
| POST | `/login` | AuthController@login | Authenticate and receive token |
| GET | `/reports/track/{reference}` | ReportController@track | Public report tracking by reference number |

### Protected (requires `auth:sanctum` — any logged-in user)

| Method | URL | Controller | Purpose |
|--------|-----|-----------|---------|
| GET | `/user` | AuthController@user | Get current user |
| POST | `/logout` | AuthController@logout | Revoke token |
| GET | `/reports` | ReportController@index | List user's own reports |
| POST | `/reports` | ReportController@store | Submit a new report |
| GET | `/reports/{id}` | ReportController@show | View report detail |
| POST | `/reports/{id}/location` | ReportLocationController@store | Add GPS location |
| GET | `/reports/{id}/location` | ReportLocationController@show | Get report location |
| DELETE | `/reports/{id}/location` | ReportLocationController@destroy | Remove location |
| GET | `/reports/{id}/attachments` | ReportAttachmentController@index | List attachments |
| POST | `/reports/{id}/attachments` | ReportAttachmentController@store | Upload a photo |
| GET | `/reports/{id}/attachments/{aId}/file` | ReportAttachmentController@file | Download file |
| DELETE | `/reports/{id}/attachments/{aId}` | ReportAttachmentController@destroy | Delete attachment |
| POST | `/clarifications/{id}/respond` | ModerationController@respondClarification | Resident responds to clarification |
| GET | `/reports/{id}/feedback-eligibility` | ResolutionFeedbackController@eligibility | Check feedback eligibility |
| POST | `/reports/{id}/feedback` | ResolutionFeedbackController@store | Submit feedback |
| GET | `/reports/{id}/feedback` | ResolutionFeedbackController@history | Feedback history |
| POST | `/feedback/{id}/revise` | ResolutionFeedbackController@revise | Revise feedback |
| GET | `/notifications` | NotificationController@index | List notifications |
| GET | `/notifications/unread-count` | NotificationController@unreadCount | Unread count |
| POST | `/notifications/mark-all-read` | NotificationController@markAllRead | Mark all read |
| POST | `/notifications/{id}/read` | NotificationController@markRead | Mark one read |
| POST | `/notifications/{id}/unread` | NotificationController@markUnread | Mark one unread |
| GET | `/reports/{id}/updates` | NotificationController@reportUpdates | Report timeline |

### Moderation (requires `role:moderator,admin`)

| Method | URL | Controller | Purpose |
|--------|-----|-----------|---------|
| GET | `/moderation/stats` | ModerationController@stats | Queue statistics |
| GET | `/moderation/queue` | ModerationController@queue | Reports to review |
| GET | `/moderation/reports/{id}` | ModerationController@showReport | Report detail for review |
| GET | `/moderation/reports/{id}/related` | ModerationController@relatedReports | Find related reports |
| POST | `/moderation/reports/{id}/decide` | ModerationController@decide | Accept/reject/flag |
| POST | `/moderation/reports/{id}/clarification` | ModerationController@requestClarification | Ask resident for info |
| GET | `/moderation/incidents` | ModerationController@incidents | List incidents |
| POST | `/moderation/incidents` | ModerationController@createIncident | Create incident |
| GET | `/moderation/incidents/{id}` | ModerationController@showIncident | Incident detail |
| POST | `/moderation/incidents/{id}/link` | ModerationController@linkReport | Link report to incident |

### Feedback Moderation (requires `role:moderator,admin`)

| Method | URL | Controller | Purpose |
|--------|-----|-----------|---------|
| GET | `/moderation/feedback/stats` | FeedbackModerationController@stats | Feedback statistics |
| GET | `/moderation/feedback/queue` | FeedbackModerationController@queue | Feedback to review |
| GET | `/moderation/feedback/referrals` | FeedbackModerationController@referrals | List referrals |
| GET | `/moderation/feedback/{id}` | FeedbackModerationController@show | Feedback detail |
| POST | `/moderation/feedback/{id}/review` | FeedbackModerationController@review | Review feedback |
| POST | `/moderation/feedback/{id}/referral` | FeedbackModerationController@createReferral | Create referral |
| POST | `/moderation/feedback/referrals/{id}/status` | FeedbackModerationController@updateReferralStatus | Update referral status |

### Institutional (requires `role:institutional_staff,admin`)

| Method | URL | Controller | Purpose |
|--------|-----|-----------|---------|
| GET | `/institutional/stats` | InstitutionalController@stats | Response statistics |
| GET | `/institutional/queue` | InstitutionalController@queue | Incidents to respond to |
| GET | `/institutional/incidents/{id}` | InstitutionalController@show | Incident detail |
| GET | `/institutional/incidents/{id}/history` | InstitutionalController@history | Full response history |
| GET | `/institutional/incidents/{id}/officers` | InstitutionalController@eligibleOfficers | Officers available |
| POST | `/institutional/incidents/{id}/acknowledge` | InstitutionalController@acknowledge | Acknowledge incident |
| POST | `/institutional/incidents/{id}/assign` | InstitutionalController@assign | Assign officer |
| POST | `/institutional/incidents/{id}/status` | InstitutionalController@updateStatus | Update status |
| POST | `/institutional/incidents/{id}/investigations` | InstitutionalController@addInvestigation | Record investigation |
| POST | `/institutional/incidents/{id}/planned-work` | InstitutionalController@addPlannedWork | Plan corrective work |
| POST | `/institutional/incidents/{id}/planned-work/{wId}/approve` | InstitutionalController@approvePlannedWork | Approve work plan |
| POST | `/institutional/incidents/{id}/progress` | InstitutionalController@addProgress | Log progress |
| POST | `/institutional/incidents/{id}/resolve` | InstitutionalController@resolve | Resolve incident |

### Analytics (requires `role:moderator,institutional_staff,admin`)

| Method | URL | Controller | Purpose |
|--------|-----|-----------|---------|
| GET | `/analytics/summary` | DashboardAnalyticsController@summary | Overview metrics |
| GET | `/analytics/performance` | DashboardAnalyticsController@performance | Performance metrics |
| GET | `/analytics/audit` | DashboardAnalyticsController@audit | Audit log (admin-visible) |

### Admin (requires `role:admin`)

| Method | URL | Controller | Purpose |
|--------|-----|-----------|---------|
| GET | `/admin/users` | AdminUserController@index | List all users |
| POST | `/admin/users` | AdminUserController@store | Create staff account |
| PUT | `/admin/users/{id}` | AdminUserController@update | Update user |

---

## 9. Frontend Page Map

| URL | Component | Access | Purpose |
|-----|-----------|--------|---------|
| `/` | LandingPage | Public | Marketing/information landing page |
| `/login` | LoginPage | Guest only | Login form |
| `/register` | RegisterPage | Guest only | Registration form |
| `/dashboard` | DashboardPage | All logged-in | Home dashboard |
| `/report` | ReportForm | All logged-in | Submit a new report |
| `/my-reports` | MyReports | All logged-in | List of user's reports |
| `/reports/:id` | ReportDetailPage | All logged-in | Report detail with location/photos |
| `/review` | ModerationDashboard | Moderator, Admin | Moderation queue |
| `/review/:id` | ReviewReport | Moderator, Admin | Review a specific report |
| `/review/feedback` | FeedbackDashboard | Moderator, Admin | Feedback review queue |
| `/review/feedback/:id` | FeedbackDetail | Moderator, Admin | Review specific feedback |
| `/review/incidents` | IncidentsPage | Moderator, Admin | List all incidents |
| `/review/incidents/:id` | IncidentDetail | Moderator, Admin | Incident detail from moderation view |
| `/response` | InstitutionalDashboard | Institutional Staff, Admin | Incident response queue |
| `/response/:id` | IncidentWorkspace | Institutional Staff, Admin | Full incident workspace |
| `/notifications` | NotificationCentre | All logged-in | Notification list |
| `/analytics` | AnalyticsDashboard | Moderator, Institutional Staff, Admin | Analytics and metrics |
| `/analytics/audit` | AuditReview | Admin | Full audit log |
| `/admin/users` | UserManagement | Admin | User account management |

---

## 10. Environment and Deployment

### Development setup

**Backend:**
```
cd server
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```
This starts the Laravel API server on `http://localhost:8000`.

**Frontend:**
```
cd client
npm install
npm run dev
```
This starts the Vite development server on `http://localhost:5173` with hot module replacement. The Vite proxy forwards `/api/*` requests to `http://localhost:8000`.

### Key environment variables

**Backend (`server/.env`):**
| Variable | Development value | Purpose |
|----------|------------------|---------|
| `APP_URL` | `http://localhost:8000` | Base URL for the application |
| `DB_CONNECTION` | `mysql` | Database driver |
| `DB_HOST` | `127.0.0.1` | Database host |
| `DB_PORT` | `3306` | Database port |
| `DB_DATABASE` | `cva` | Database name |
| `DB_USERNAME` | `root` | Database user |
| `DB_PASSWORD` | (empty) | Database password |
| `MAIL_MAILER` | `log` | Email driver (logs to file, no real delivery) |

**Frontend (`client/.env`):**
| Variable | Development value | Purpose |
|----------|------------------|---------|
| `VITE_APP_NAME` | `CVA` | Application name |
| `VITE_APP_ENV` | `development` | Set to `staging` to show the staging banner |

### Staging test data

Run `php artisan db:seed --class=StagingDemoSeeder` to create:
- 7 fictional test accounts (admin, moderator, 2 institutional staff, 3 residents) — all with password `password123`
- 3 sample reports
- 1 sample incident with 2 linked reports

### Production considerations (not yet implemented)

- Replace `MAIL_MAILER=log` with a real mail driver (SMTP, Mailgun, etc.)
- Use a proper database user with a strong password (not `root` with no password)
- Build the frontend for production: `npm run build` (outputs static files to `dist/`)
- Serve the frontend from a web server (Nginx, Apache) or a CDN
- Configure HTTPS
- Set `APP_ENV=production` and `APP_DEBUG=false`
- Run `php artisan config:cache` and `php artisan route:cache`
