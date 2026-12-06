# M09 Regression Test Plan

## 1. Automated Baseline

| Area | Command | Required result |
|---|---|---|
| Backend tests | `cd server && php artisan test` | All tests pass |
| Database migration | `cd server && php artisan migrate:fresh` | All migrations applied without error |
| Client typecheck | `cd client && npx tsc --noEmit` | No TypeScript errors |
| Client build | `cd client && npm run build` | Production build succeeds |
| Dependency audit | `cd server && composer audit` | No critical vulnerabilities |
| Dependency audit | `cd client && npm audit` | No critical vulnerabilities |

## 2. M00 — Project Foundation

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| 0.1 | `GET /api/health` with database running | `{"status":"healthy","database":"connected"}` | |
| 0.2 | `GET /api/health` with database stopped | `503` with `"database":"disconnected"` | |
| 0.3 | `php artisan migrate:fresh` from empty database | All migrations apply successfully | |
| 0.4 | Verify `.env.example` has no secrets | No real passwords or keys present | |
| 0.5 | Verify `APP_DEBUG=false` in staging `.env` | Debug mode off in non-local environments | |
| 0.6 | Check `storage/logs/laravel.log` after an error | Error is logged with timestamp and context | |

## 3. M01 — Identity, Roles and Setup

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| 1.1 | `POST /api/register` with valid data | 201, user created with `resident` role, token returned | |
| 1.2 | `POST /api/register` with duplicate email | 422 validation error | |
| 1.3 | `POST /api/register` with weak password (<8 chars) | 422 validation error | |
| 1.4 | `POST /api/login` with valid credentials | 200, token returned | |
| 1.5 | `POST /api/login` with wrong password | 401, "Invalid email or password" | |
| 1.6 | `GET /api/user` with valid token | 200, user object with community | |
| 1.7 | `GET /api/user` without token | 401 Unauthenticated | |
| 1.8 | `POST /api/logout` | Token deleted, subsequent requests return 401 | |
| 1.9 | Access `/api/moderation/stats` as resident | 403 Forbidden | |
| 1.10 | Access `/api/institutional/stats` as resident | 403 Forbidden | |
| 1.11 | Access `/api/admin/readiness` as moderator | 403 Forbidden | |
| 1.12 | Access `/api/analytics/audit` as institutional_staff | 403 from controller | |

## 4. M02 — Report Submission and Tracking

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| 2.1 | Submit report with description + landmark (no GPS, no photo) | 201, CVA-YYYY-NNNNN reference | |
| 2.2 | Submit report missing required `description` | 422 validation error | |
| 2.3 | Submit report missing required `landmark` | 422 validation error | |
| 2.4 | Submit same `idempotency_key` twice | Second request returns 201 with same report (not duplicate) | |
| 2.5 | `GET /api/reports` as report owner | Returns only own reports, paginated | |
| 2.6 | `GET /api/reports/{id}` for another user's report | 404 (ownership enforced) | |
| 2.7 | `GET /api/reports/track/{reference}` (public) | Returns reference, category, community, status | |
| 2.8 | Verify reference numbers increment correctly | Sequential CVA-YYYY-00001, 00002, etc. | |

## 5. M03 — Location and Photo Evidence

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| 3.1 | Submit report without location | Report created (location is optional) | |
| 3.2 | Add GPS location to report | 201, location saved with lat/lng/accuracy | |
| 3.3 | Upload JPEG photo to report | 201, attachment created | |
| 3.4 | Upload non-image file (.pdf) | 422, rejected by MIME check | |
| 3.5 | Upload file >5 MB | 422, rejected by size check | |
| 3.6 | Upload 6th photo to report | 422, max 5 attachments | |
| 3.7 | Upload same `idempotency_key` twice | Returns existing attachment, not duplicate | |
| 3.8 | Download attachment as report owner | 200, file streamed | |
| 3.9 | Download attachment as different user | 404 (ownership enforced) | |
| 3.10 | Delete attachment | Removed from storage and database | |

## 6. M04 — Moderation and Related Reports

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| 4.1 | `GET /api/moderation/queue` as moderator | Returns pending reports | |
| 4.2 | Decide "accept" on a report | Status changes, decision recorded | |
| 4.3 | Create incident from report | Incident created with INC-YYYY-NNNNN reference | |
| 4.4 | Link second report to same incident | Both reports linked, incident_reports records created | |
| 4.5 | Request clarification | Clarification record created, report status changes | |
| 4.6 | Resident responds to clarification | Response saved, status updated | |
| 4.7 | Access moderation as resident | 403 Forbidden | |
| 4.8 | Verify audit log records moderation decisions | AuditLog entry created for each action | |

## 7. M05 — Institutional Response

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| 5.1 | Acknowledge incident | Status → acknowledged, acknowledgement record created | |
| 5.2 | Assign incident | Status → assigned, assignment record created | |
| 5.3 | Add investigation | Investigation record saved | |
| 5.4 | Add planned work | PlannedWork record saved with approval_status | |
| 5.5 | Add progress update | ProgressUpdate record saved | |
| 5.6 | Resolve incident | Status → resolved, resolution record created | |
| 5.7 | Invalid status transition (e.g., acknowledged → resolved) | 422, transition not allowed | |
| 5.8 | Institutional staff sees only their community's incidents | Community scoping enforced | |
| 5.9 | Public visibility vs internal notes | Internal records not in public endpoints | |
| 5.10 | Verify optimistic locking | Concurrent update with wrong version → 409 | |

## 8. M06 — Resident Updates and Notifications

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| 6.1 | Acknowledge incident → linked residents notified | Notification records created | |
| 6.2 | Same event does not create duplicate notification | event_key uniqueness enforced | |
| 6.3 | `GET /api/notifications` returns user's notifications | Correct notifications, paginated | |
| 6.4 | `GET /api/notifications/unread-count` | Returns correct count | |
| 6.5 | Mark notification as read | is_read → true, read_at set | |
| 6.6 | Mark all as read | All user's notifications marked read | |
| 6.7 | `GET /api/reports/{id}/updates` | Returns incident summary and public updates | |
| 6.8 | Private internal notes not in updates | Only public-visibility records returned | |
| 6.9 | MAIL_MAILER=log | No real email sent | |

## 9. M07 — Resolution Feedback

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| 7.1 | Check eligibility for unresolved incident | `eligible: false` | |
| 7.2 | Check eligibility for resolved incident | `eligible: true`, resolution summary returned | |
| 7.3 | Submit "resolved" feedback | Created with review_status "pending" | |
| 7.4 | Submit "unresolved" feedback | Created with review_status "awaiting_review" | |
| 7.5 | Submit "partly_improved" feedback | Created with review_status "awaiting_review" | |
| 7.6 | Submit "recurring" feedback | Created with review_status "awaiting_review" | |
| 7.7 | Duplicate feedback for same resolution | Rejected (already has current feedback) | |
| 7.8 | Revise existing feedback | Old → is_current=false, new created, revision chain saved | |
| 7.9 | Moderator reviews feedback | FeedbackReview recorded, review_status updated | |
| 7.10 | Create referral from feedback | FeedbackReferral created, review_status → referred | |
| 7.11 | Multiple residents give different feedback on same incident | All feedback records preserved independently | |

## 10. M08 — Dashboard and Audit Review

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| 8.1 | `GET /api/analytics/summary` | Metrics reconcile with actual DB counts | |
| 8.2 | Filter by community_id | Only that community's data returned | |
| 8.3 | Filter by date range | Only records in range counted | |
| 8.4 | Reports count ≠ incidents count | Separate totals (reports can be unlinked) | |
| 8.5 | Feedback confirmation rate calculation | resolved / total * 100 | |
| 8.6 | `GET /api/analytics/audit` as admin | Paginated audit log | |
| 8.7 | `GET /api/analytics/audit` as moderator | 403 from controller | |
| 8.8 | Institutional staff auto-scoped to community | Cannot see other communities' data | |
| 8.9 | Dashboard renders on mobile viewport | Responsive layout, no horizontal overflow | |

## 11. End-to-End User Journeys

Use only fictional residents and institutions.

### Scenario A — Successful Resident Report

1. Register as resident → login → submit report (description + landmark, no GPS, no photo) → receive reference → view in My Reports → track by reference.

### Scenario B — Related Reports Linked

1. Resident A submits report about broken water point.
2. Resident B submits report about same issue.
3. Moderator reviews both → links to one incident.
4. Dashboard shows 2 reports, 1 incident.

### Scenario C — Full Institutional Response

1. Institutional user acknowledges incident → assigns → adds investigation → adds planned work → updates progress → resolves.
2. Each status transition creates an audit record.

### Scenario D — Resident Notifications

1. Institution records a public progress update.
2. Both linked residents receive notifications.
3. Each resident sees only public information in their report updates.

### Scenario E — Different Feedback Outcomes

1. Institution resolves incident.
2. Resident A: "resolved". Resident B: "unresolved". Resident C: "partly_improved".
3. All three feedback records exist independently.
4. Non-resolved feedback appears in moderator review queue.
5. Moderator reviews and creates referral for Resident B's feedback.

### Scenario F — Dashboard Verification

1. Admin opens analytics dashboard.
2. Verifies report count, incident count, status distribution.
3. Filters by community, checks community-specific figures.
4. Opens audit log, searches by action type.

### Test Record Template

| Journey | Date | Tester Role | Expected | Actual | Pass/Fail | Defect | Severity | Retest |
|---|---|---|---|---|---|---|---|---|
| A | | | | | | | | |
| B | | | | | | | | |
| C | | | | | | | | |
| D | | | | | | | | |
| E | | | | | | | | |
| F | | | | | | | | |

## 12. Poor-Network and Connectivity Testing

| # | Scenario | Expected behaviour | Pass/Fail |
|---|---|---|---|
| N.1 | Submit report on slow connection | Loading state shown; success only after backend confirms | |
| N.2 | Network drops during report submit | Error shown; no silent data loss; retry is safe via idempotency_key | |
| N.3 | Retry photo upload after failure | Idempotency key prevents duplicate; upload completes | |
| N.4 | Network drops during feedback submit | Error shown; can retry safely | |
| N.5 | Session expires during operation | 401 returned; user redirected to login | |
| N.6 | Dashboard loads with partial API failure | Error state shown for failed section; other sections still render | |
| N.7 | Duplicate status change attempt | Backend rejects via optimistic locking (version mismatch) | |

## 13. Security and Access Testing

| # | Test | Expected result | Pass/Fail |
|---|---|---|---|
| S.1 | Access `/api/reports/1` with another user's token | 404 (not found, not forbidden — no info leak) | |
| S.2 | Access `/api/moderation/queue` without auth | 401 | |
| S.3 | Access `/api/moderation/queue` as resident | 403 | |
| S.4 | Access `/api/institutional/stats` as moderator | 403 | |
| S.5 | Access `/api/admin/readiness` as institutional_staff | 403 | |
| S.6 | Access `/api/analytics/audit` as non-admin | 403 | |
| S.7 | Submit report with HTML in description | HTML escaped in output (XSS prevention) | |
| S.8 | Submit report with SQL injection in landmark | No SQL injection; Eloquent parameterised queries | |
| S.9 | Upload `.php` file renamed to `.jpg` | Rejected by server-side MIME type check | |
| S.10 | Directly access `/storage/report-evidence/` URL | Not publicly accessible (private disk) | |
