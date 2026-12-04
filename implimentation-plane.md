DOCUMENT 02  /  PLANNING DRAFT  /  v1.0 

Module Implementation Plan 

Build Community Voice to Action in testable stages. Use fictional reports for the proposed Manase and Nancholi water-service pilot until institutional participation, privacy and operating arrangements are agreed. 

First milestone. Submit a landmark-only water report on a phone, receive a unique reference, and reopen it from the resident account. Build that before adding maps, assignment or dashboards. 

1. Foundation and resident reporting 

M00  Project foundation  |  Start here 

Build: Create the dedicated Git repository, app shell, dev and staging configuration, migration workflow and CI checks. Prepare fictional pilot areas and test accounts. In parallel, validate pilot scope and adoption with stakeholders. 

Pass when: A fresh clone builds, lint passes, migrations replay, and local/test configurations cannot write to the pilot environment. 

M01  Identity, roles and setup  |  After M00 

Build: Create resident sign-in, staff invites and role/area or institution membership. Seed communities and draft categories. Create the permission baseline for resident, moderator, institutional staff and administrator. 

Pass when: Resident accounts cannot elevate their role; signed-out access is denied and staff cannot read records outside their scope. Test using direct API calls as well as screens. 

M02  Report submission and tracking  |  After M01 

Build: Collect category, description, area and landmark; contact is optional. Validate on the backend, assign a unique reference and show the resident a private status page. Add idempotent retry handling. 

Pass when: A resident can submit on a phone and see their own reference. A second account cannot read it, even with the reference. An interrupted submission can retry without a second report. 

M03  Location and photo evidence  |  After M02 

Build: Add optional GPS, map pin, precision metadata and a private photo upload. Keep landmark entry available. Retry attachment upload separately rather than duplicating the report. 

Pass when: Permission denial, tile failure and no photo never block submission. Oversized or invalid files are rejected and a second resident cannot open private evidence. 

Checkpoint A | Reporting demo. Show the landmark-only scenario and a second report with GPS or a pin and photo evidence. Record the first milestone as complete only after the access tests pass. 

 

2. Review, response and feedback 

M04  Moderation and related reports  |  After M02; GIS uses M03 

Build: Build review and clarification queues. Suggest candidates by category, area, time and distance. An authorised reviewer verifies the report, links it to an incident or creates one, and records the decision. 

Pass when: Two genuine matches share one incident but retain separate references; a nearby unrelated report stays separate. A landmark-only report can be linked manually. Concurrent review cannot silently overwrite a link. 

M05  Institutional response  |  After M04 

Build: Add acknowledgement, assignment, investigation, planned work, progress and recorded resolution. Treat labels and permissions as provisional pending consultation. Store public summaries separately from internal notes and audit status changes. 

Pass when: An authorised, scoped user completes the workflow. Wrong-role and invalid transitions fail, assignments and timestamps are retained, and internal notes remain private. 

M06  Resident updates and notifications  |  After M05 

Build: Publish safe status summaries to linked residents and queue in-app notifications. Add an email adapter only if approved, with a stub for local tests. 

Pass when: Each linked resident sees their update without seeing fellow reporters; repeated events do not duplicate notices. Delivery failure does not roll back the incident update. 

M07  Resolution feedback  |  After M05; notify via M06 

Build: Let a linked resident report resolved, unresolved, partly improved or recurring. Store feedback separately from the institution's resolution; route disagreement or recurrence to human review. 

Pass when: Unresolved feedback creates a review item but does not silently change the institution's resolution. An unrelated account cannot submit feedback. 

M08  Dashboard and audit review  |  After M05; feedback metrics after M07 

Build: Show separate report and incident counts, unresolved incidents, acknowledgement timing and resident confirmations. Build a restricted audit viewer; record sensitive actions in earlier modules when they occur. 

Pass when: Fixture totals reconcile, elapsed time includes only valid timestamp pairs, and reports/screens expose no contacts or exact residential coordinates unnecessarily. 

Checkpoint B | End-to-end demo. Two residents report the same fault; a moderator links both reports to one incident; staff resolve it; one resident disputes the outcome. Both references and the audit history remain intact. 

 

3. Pilot readiness and progress tracker 

M09  Controlled pilot readiness  |  After M00–M08 

Build: Run staging regression, mobile and poor-network checks, role-based user acceptance testing, backup restore, and a support handover. Agree baseline measures and escalation, ownership, retention and hosting arrangements before launch. 

Pass when: Acceptance evidence is recorded, restoring a backup is demonstrated, critical defects are closed, and institutional participation and privacy/operating approvals are documented. Without those approvals, keep the demo non-live. 

How to track progress. Create one GitHub issue per module and link its branch, pull request and tests. Update the status as Not started, In progress, Blocked, Ready for test or Done. Note the blocking decision or failing case and next action in the issue. 

ID 

Module 

Status 

Issue / evidence 

M00 

Project foundation 

Not started 

Add link 

M01 

Identity and roles 

Not started 

Add link 

M02 

Submission and tracking 

Not started 

Add link 

M03 

Location and photos 

Not started 

Add link 

M04 

Moderation and incident linking 

Not started 

Add link 

M05 

Institutional response 

Not started 

Add link 

M06 

Notifications 

Not started 

Add link 

M07 

Resolution feedback 

Not started 

Add link 

M08 

Dashboard and audit 

Not started 

Add link 

M09 

Controlled pilot readiness 

Not started 

Add link 

Definition of done for every module 

Close the issue when the acceptance checks and relevant permission tests pass, automated checks are green, evidence is linked, staging demo is complete, and any migration or operational changes are documented. If a dependency is not ready, test against fixtures or a stub, then run the integration test before marking Done. 

Requirements source: CVA Product Charter and Theory of Change, v1.0, November 2026, §§8–10, 13–20. Module IDs, dependencies and tests are implementation recommendations. 