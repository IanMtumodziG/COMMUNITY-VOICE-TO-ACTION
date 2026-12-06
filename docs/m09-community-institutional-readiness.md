# M09 Community and Institutional Readiness Checklist

Technical readiness does not imply operational readiness. The proposed Manase and Nancholi water-service pilot must remain controlled until the arrangements below are confirmed.

## 1. Community Engagement

| # | Requirement | Status | Evidence | Owner | Next Action |
|---|---|---|---|---|---|
| C.1 | Community consultation has been planned | Not started | — | Pending | Identify consultation approach |
| C.2 | Appropriate local engagement arrangements identified | Not started | — | Pending | Identify community leaders or liaisons |
| C.3 | Residents understand the purpose of the platform | Not started | — | Pending | Prepare plain-language information materials |
| C.4 | Reporting expectations explained | Not started | — | Pending | Included in consultation materials |
| C.5 | Privacy implications explained | Not started | — | Pending | Included in consultation materials |
| C.6 | Participation is voluntary and communicated | Not started | — | Pending | Confirm in consultation process |
| C.7 | Accessibility and language needs considered | Not started | — | Pending | Assess Chichewa language support needs |
| C.8 | Process exists for receiving community feedback | Not started | — | Pending | Define feedback channel |

**Do not state that residents have endorsed or tested the system unless evidence exists.**

## 2. Institutional Participation

| # | Requirement | Status | Evidence | Owner | Next Action |
|---|---|---|---|---|---|
| I.1 | Relevant institutions identified | Not started | — | Pending | List water service institutions for Manase/Nancholi |
| I.2 | Institutional representatives consulted | Not started | — | Pending | Schedule consultation |
| I.3 | Responsibilities documented | Not started | — | Pending | Draft responsibility matrix |
| I.4 | Acknowledgement arrangements agreed | Not started | — | Pending | Define expected acknowledgement timeline |
| I.5 | Response and escalation expectations agreed | Not started | — | Pending | Define SLA or expectations |
| I.6 | Institutional users and access permissions approved | Not started | — | Pending | Create accounts after approval |
| I.7 | Public communication arrangements understood | Not started | — | Pending | Agree what updates are shared publicly |

**Do not represent an institution as a project partner merely because its name appears in a demonstration.**

## 3. Privacy and Data Governance

| # | Requirement | Status | Evidence | Owner | Next Action |
|---|---|---|---|---|---|
| P.1 | Data collection inventory documented | Not started | — | Pending | List all collected fields and their purpose |
| P.2 | Purpose for each data item justified | Not started | — | Pending | Map fields to purpose |
| P.3 | Access permissions per data category defined | Not started | — | Pending | Document role-based access matrix |
| P.4 | Data retention policy agreed | Not started | — | Pending | Define retention periods |
| P.5 | Privacy concern handling process defined | Not started | — | Pending | Assign privacy contact |
| P.6 | Correction/deletion request process defined | Not started | — | Pending | Document subject access process |
| P.7 | Data breach handling process defined | Not started | — | Pending | Draft incident response plan |
| P.8 | Required legal/institutional/ethical approvals obtained | Not started | — | Pending | Identify required approvals |

**Do not begin collecting real resident information before privacy and operational arrangements have been reviewed and approved.**

## 4. Hosting and Operational Ownership

| # | Requirement | Status | Evidence | Owner | Next Action |
|---|---|---|---|---|---|
| H.1 | Hosting arrangements documented | Not started | — | Pending | Select hosting provider |
| H.2 | Hosting responsibilities assigned | Not started | — | Pending | Assign server management |
| H.3 | Domain and SSL configuration ready | Not started | — | Pending | Register domain, obtain certificate |
| H.4 | Backups are operational | Not started | — | Pending | Configure automated backup schedule |
| H.5 | Monitoring is available | Not started | — | Pending | Set up uptime and error monitoring |
| H.6 | Deployment access is restricted | Not started | — | Pending | Limit SSH/deployment credentials |
| H.7 | Application maintenance ownership clear | Not started | — | Pending | Assign maintenance responsibility |
| H.8 | Costs and sustainability arrangements considered | Not started | — | Pending | Budget for hosting, domain, maintenance |

## 5. Overall Readiness Classification

### Technical Readiness (from test evidence)

- [ ] Not ready
- [ ] In progress
- [ ] Ready for controlled demonstration

### Operational Readiness

- [ ] Not ready
- [ ] Pending institutional arrangements
- [ ] Pending community engagement
- [ ] Pending privacy or governance approval
- [ ] Ready for review

### Live Pilot Authorisation

- [ ] Not authorised
- [ ] Awaiting approval
- [ ] Authorised following documented approval

**The system must never automatically mark the live pilot as authorised because technical tests passed. The final authorisation must be a documented decision by the appropriate project and institutional stakeholders.**

## 6. Data Collection Inventory

| Field | Collected from | Purpose | Access |
|---|---|---|---|
| Name | Registration | Account identification | User, moderator, admin |
| Email | Registration | Authentication | User, admin |
| Password (hashed) | Registration | Authentication | Never exposed |
| Phone (optional) | Registration | Contact if needed | User, admin |
| Community | Registration | Report routing and scoping | All roles |
| Report description | Report form | Describe the water-service issue | Owner, moderator, institutional, admin |
| Landmark | Report form | Locate the issue without GPS | Owner, moderator, institutional, admin |
| GPS coordinates (optional) | Device GPS | Spatial reference | Owner, moderator, institutional, admin |
| Photographs (optional) | Camera/upload | Visual evidence | Owner only (authenticated download) |
| Feedback outcome | Feedback form | Resident assessment of resolution | Owner, moderator, admin |
| Audit log entries | System | Traceability and accountability | Admin only |
