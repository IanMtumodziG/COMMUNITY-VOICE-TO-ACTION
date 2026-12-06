# M09 Controlled Pilot Readiness

**Status:** In progress — no live-pilot authorisation is recorded.

## Evidence and Decision Rules

- Staging uses fictional records and the controlled `log` mail adapter.
- A requirement is `Verified` only when its evidence field contains a repository link, test report, screenshot, log, or approved record.
- Technical readiness does not imply community, institutional, privacy, hosting or live-pilot approval.
- Real Manase and Nancholi community or institutional data must not be used before approvals exist.

## Baseline Captured

- Backend: Laravel 13, PHP 8.5, all M00-M08 controllers and models present.
- Database: 28 migrations covering all modules (M00-M09).
- Frontend: React 19 + TypeScript + Vite, all 20 page components present.
- Authentication: Laravel Sanctum token-based auth with 4 roles.
- Readiness tracker: available to administrators at `/admin/readiness`.
- Staging demo seeder: `StagingDemoSeeder` with 7 fictional test accounts.
- Staging banner: activated via `VITE_APP_ENV=staging`.
- Mail: `MAIL_MAILER=log` — no real email delivery.

## Documentation Delivered

| Document | Purpose |
|---|---|
| [m09-regression-plan.md](m09-regression-plan.md) | Full regression test plan covering M00-M08, end-to-end journeys, security, connectivity |
| [m09-operational-handover.md](m09-operational-handover.md) | Architecture, deployment, configuration, security, troubleshooting, known limitations |
| [m09-backup-restoration.md](m09-backup-restoration.md) | Backup procedures and restoration exercise checklist |
| [m09-uat-and-readiness.md](m09-uat-and-readiness.md) | UAT scope, participant roles, evidence requirements |
| [m09-community-institutional-readiness.md](m09-community-institutional-readiness.md) | Community engagement, institutional participation, privacy, hosting checklists |

## Blocking Readiness Areas

1. **Community engagement** — consultation not yet planned; evidence pending.
2. **Institutional participation** — no institutional representatives consulted; evidence pending.
3. **Privacy and data governance** — no formal review conducted; evidence pending.
4. **Hosting and operational ownership** — no hosting arrangements documented; evidence pending.
5. **Support and escalation** — owners not assigned; evidence pending.
6. **Backup restoration exercise** — not yet performed; evidence pending.
7. **Poor-network and performance testing** — not yet executed; evidence pending.

## Readiness Classification

### Technical Readiness

**In progress** — application code is functionally complete across M00-M09; automated tests, manual regression, connectivity testing, and backup restoration need to be executed and their evidence recorded in the readiness tracker.

### Operational Readiness

**Not ready** — pending community engagement, institutional participation, privacy approval, hosting and support assignment.

### Live Pilot Authorisation

**Not authorised**

The live pilot must remain unauthorised until documented stakeholder approvals are attached to the readiness tracker. The system must never automatically transition from staging to live operation.
