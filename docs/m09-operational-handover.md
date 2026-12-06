# M09 Operational Handover

## 1. System Architecture Overview

**Community Voice to Action (CVA)** is a water-service reporting platform for Blantyre communities.

| Layer | Technology | Location |
|---|---|---|
| Frontend | React 19, TypeScript, Vite | `client/` |
| Backend API | Laravel 13, PHP 8.5 | `server/` |
| Database | MariaDB 10.11 (MySQL compatible) | XAMPP / dedicated server |
| Authentication | Laravel Sanctum (token-based) | `server/` |
| File storage | Local disk (`storage/app/report-evidence/`) | `server/storage/` |
| Mail | `log` adapter (no real email) | `.env MAIL_MAILER=log` |

**Roles:** resident, moderator, institutional_staff, admin.

**Modules:** M00 Foundation, M01 Identity, M02 Reporting, M03 Location/Evidence, M04 Moderation, M05 Institutional Response, M06 Notifications, M07 Feedback, M08 Analytics, M09 Readiness.

## 2. Environment Configuration

### Development (local)

```
APP_ENV=local
APP_DEBUG=true
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=cva_dev
DB_USERNAME=root
DB_PASSWORD=
MAIL_MAILER=log
```

### Staging

```
APP_ENV=staging
APP_DEBUG=false
APP_KEY=<generate a unique key>
DB_DATABASE=cva_staging
MAIL_MAILER=log
```

### Production (when authorised)

```
APP_ENV=production
APP_DEBUG=false
APP_KEY=<unique production key>
DB_DATABASE=cva_production
DB_USERNAME=<restricted user>
DB_PASSWORD=<strong password>
MAIL_MAILER=<approved adapter or log>
```

**Never** commit `.env` files to the repository. Use `.env.example` as the template.

## 3. Deployment Guide

### Prerequisites

- PHP 8.5+ with extensions: pdo_mysql, mbstring, openssl, tokenizer, xml, ctype, json, bcmath, fileinfo.
- Composer 2.x.
- Node.js 18+ and npm.
- MariaDB 10.11+ or MySQL 8.0+.

### Steps

1. Clone the repository.
2. Copy `.env.example` to `.env` and configure database credentials.
3. Generate the application key:
   ```
   cd server
   php artisan key:generate
   ```
4. Run database migrations:
   ```
   php artisan migrate --force
   ```
5. Install PHP dependencies:
   ```
   composer install --no-dev --optimize-autoloader
   ```
6. Build the frontend:
   ```
   cd client
   npm ci
   npm run build
   ```
7. Set file permissions on `storage/` and `bootstrap/cache/`.
8. Configure the web server (Apache/Nginx) to serve `server/public/`.
9. Verify the health endpoint: `GET /api/health`.
10. Smoke-test: login, submit a report, view tracking, check readiness page.

### Staging-specific

- Use a **separate database** (`cva_staging`).
- Use fictional test data only.
- Set `MAIL_MAILER=log` — no real notifications.
- Display a staging banner (see `APP_ENV` check).

## 4. Database Migration Guide

All migrations are in `server/database/migrations/`.

| Order | Migration | Purpose |
|---|---|---|
| M00 | users, cache, jobs | Laravel foundation |
| M01 | communities, categories, role fields, personal_access_tokens | Identity and setup |
| M02 | reports, review_status | Report submission |
| M03 | report_locations, report_attachments | Evidence |
| M04 | incidents, incident_reports, moderation_decisions, clarification_requests, audit_logs | Moderation |
| M05 | response fields, acknowledgements, assignments, investigations, planned_work, progress, resolutions | Institutional response |
| M06 | notifications | Resident updates |
| M07 | resolution_feedback, feedback_revisions, feedback_reviews, feedback_referrals | Feedback |
| M09 | readiness_items | Pilot readiness tracker |

**To apply:** `php artisan migrate --force`

**To verify:** `php artisan migrate:status`

**Rolling back** is not always safe — some migrations alter existing tables. Prefer a database backup before applying new migrations, and use forward-fixes if issues arise.

## 5. Required Ownership (Pending Assignment)

| Responsibility | Assigned To | Status |
|---|---|---|
| Technical application support | — | Pending |
| Database and migration operations | — | Pending |
| Backup and restoration | — | Pending |
| Privacy concern handling | — | Pending |
| Institutional workflow support | — | Pending |
| Security incident escalation | — | Pending |
| Community engagement coordination | — | Pending |
| Hosting costs and domain maintenance | — | Pending |

Do not invent a responsible person or institutional commitment.

## 6. Support and Escalation

### Issue handling

| Issue type | First responder | Escalation |
|---|---|---|
| Application error or downtime | Technical support owner | — |
| Login or access problem | Technical support owner | — |
| Workflow question (moderation, response) | Institutional workflow owner | — |
| Privacy concern or data request | Privacy owner | Legal/governance as needed |
| Suspected security incident | Technical support owner | Security escalation contact |
| Community feedback about the platform | Community engagement owner | — |

### How issues are recorded

- Use the project's issue tracker (GitHub Issues or agreed alternative).
- Include: date, reporter, description, severity, resolution, retest.
- Urgent problems: direct communication to the assigned owner (pending).

## 7. Rollback Plan

### When to rollback

- Critical data loss or corruption after a deployment.
- Security vulnerability discovered in production.
- Application fails to start after migration.

### Steps

1. Stop the application or redirect traffic.
2. Record the current release version and timestamp.
3. Restore the previous application package from the last known-good release.
4. Restore the database from the most recent backup if migrations were applied.
5. Restore evidence storage (`storage/app/report-evidence/`) in sync with the database.
6. Do **not** assume `php artisan migrate:rollback` is safe — verify first.
7. Verify: health endpoint, login, report tracking, incident relationships, feedback history.
8. Communicate the rollback to stakeholders.
9. Investigate root cause before redeploying.

### Data reconciliation

After restoring from backup, check:
- Report reference numbers are contiguous.
- Incident-report relationships are intact.
- Feedback and audit records match.
- No orphaned notification or attachment records.

## 8. Known Limitations

| # | Limitation | Impact | Mitigation |
|---|---|---|---|
| 1 | No offline support | Reports cannot be submitted without connectivity | Planned for future; users must retry |
| 2 | No real-time notifications | Updates are polled every 60 seconds | Acceptable for pilot scale |
| 3 | No email or SMS delivery | Residents must check the app for updates | MAIL_MAILER=log; enable when approved |
| 4 | No password reset flow | Users must contact an admin | Admin can reset via database or admin panel |
| 5 | Single-server architecture | No horizontal scaling | Acceptable for pilot; plan for growth |
| 6 | No automated backups | Backups must be configured manually | Document and assign backup schedule |
| 7 | Photo evidence stored locally | Not replicated or CDN-backed | Copy storage directory in backups |
| 8 | No rate limiting on API | Sensitive endpoints lack throttling | Add Laravel throttle middleware before production |
| 9 | Location stored as plain lat/lng | No spatial indexing | Acceptable at pilot scale |
| 10 | Audit log has no retention policy | Table will grow indefinitely | Archive or prune after agreed retention period |

## 9. Security and Privacy Controls Summary

### Authentication

- Passwords hashed with bcrypt (12 rounds).
- Token-based auth via Laravel Sanctum.
- Logout deletes the current access token.
- No password reset endpoint (known limitation).

### Authorisation

- `CheckRole` middleware enforces role-based route access.
- Report ownership enforced: residents see only their own reports.
- Institutional staff scoped to their community.
- Audit log restricted to admin role.
- Readiness tracker restricted to admin role.

### Data protection

- Internal notes (visibility: `internal`) not exposed in public API responses.
- Photographs served only to the report owner via authenticated endpoint.
- Notification event_key deduplication prevents duplicate notifications.
- Mail set to `log` — no outbound communication without approval.
- `.env` excluded from version control.

### Application security

- Laravel's built-in CSRF protection (Sanctum handles token auth).
- Eloquent ORM prevents SQL injection.
- React auto-escapes output (XSS protection).
- File uploads validated by MIME type (JPEG, PNG, WebP only) and size (5 MB max).
- Idempotency keys prevent duplicate report and attachment creation.
- Optimistic locking (`version` column) prevents concurrent overwrites.

### Outstanding security items

- [ ] Add rate limiting to login, registration, and report submission endpoints.
- [ ] Add password reset with secure token flow.
- [ ] Review and harden CORS configuration for production.
- [ ] Conduct dependency vulnerability scan (`composer audit`, `npm audit`).
- [ ] Review session lifetime configuration for production.

## 10. Troubleshooting Guide

| Symptom | Likely cause | Resolution |
|---|---|---|
| `/api/health` returns 503 | Database not running or misconfigured | Check MariaDB/MySQL service; verify `.env` DB credentials |
| Login returns 401 | Wrong credentials or token expired | Verify email/password; re-login to get new token |
| 403 on moderation routes | User lacks moderator/admin role | Check user role in `users` table |
| Photos not uploading | File exceeds 5 MB or wrong MIME | Verify file size and type (JPEG/PNG/WebP only) |
| Notifications not appearing | Polling interval (60s) or no eligible events | Wait for poll; verify incident has linked reports |
| Dashboard shows zero counts | No data or wrong community filter | Clear filters; verify data exists in database |
| Migration fails | Database conflict or missing dependency | Check `php artisan migrate:status`; resolve manually |
| Frontend build fails | Missing dependencies or TypeScript errors | Run `npm ci`; check for type errors |
