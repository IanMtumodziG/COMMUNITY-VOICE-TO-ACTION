COMMUNITY VOICE TO ACTION / PHASE 1 IMPLEMENTATION
CVA / DOCUMENT 01 | 1
Confidential
DOCUMENT 01 / PLANNING DRAFT / v1.0
Technology & Tools
Recommended technology for the proposed water-service pilot in Manase and Nancholi, Blantyre. The 
charter defines what CVA should do; this document proposes how to build it. No vendor or hosting choice 
is an institutional commitment.
1. Recommended stack
Build one modular web app. Use one codebase for the resident portal and authorised staff workspace. 
Keep business logic in feature modules and enforce permissions in the backend. A mobile browser app 
avoids requiring an app-store install.
Layer Recommended tool Use in CVA
Web frontend React + TypeScript + Vite Lightweight resident form and tracking pages; 
separate staff views for review and response.
Database & GIS Supabase SQL + PostGIS Store reports and incidents separately. Use indexed 
distance queries to suggest related reports.
Identity & access Supabase Auth + database grants 
and row-level security (RLS)
Resident sign-in and invite-only staff accounts; 
restrict by ownership, role and institutional 
assignment.
Workflow logic
PostgreSQL functions; Supabase 
Edge Functions only where 
needed
Apply state changes, report linking and audit writes 
in one transaction. Keep external delivery 
credentials server-side.
Photo evidence Supabase Storage, private bucket
Use optional, validated and compressed uploads; 
store metadata on the report. Use authenticated 
access or short-lived signed links.
Maps Leaflet + approved tile provider
Offer a selectable map pin, but allow GPS or 
landmark entry without loading a map. Confirm 
coverage, attribution and costs.
Notifications In-app timeline and notifications
Show published updates after sign-in. Test email 
only if approved and useful; defer SMS and 
WhatsApp.
Developer tools
VS Code, PowerShell, Node.js 
LTS, npm, Git, GitHub 
Issues/Projects, Supabase CLI + 
Docker
Use a dedicated CVA repository; keep lockfiles, 
migrations, seed fixtures and module issues in 
version control or linked to it.
Testing & release ESLint, Vitest, pgTAP, Playwright, 
GitHub Actions
Check types/build, rules and database permissions; 
run browser journeys. Deploy a static build to 
approved HTTPS hosting.
Why not start with Power Apps? CVA is resident-facing and needs location matching. Keep your familiar 
React/TypeScript workflow, but use a standalone web app with a spatial database rather than assuming 
residents have organisational accounts. Revisit only if an adopting institution requires a different stack.
COMMUNITY VOICE TO ACTION / PHASE 1 IMPLEMENTATION
CVA / DOCUMENT 01 | 2
Confidential
2. Data and workflow boundaries
Keep reports and incidents separate. A report has its own resident, unique non-sequential reference, 
category, community, location method and review history. A verified report may link to one incident at a 
time; an incident can have many reports. Record who linked or relinked them and why. A reference is not 
an access credential.
Model the response separately. Use incident assignments, progress updates, resolution records and 
resident feedback. Track report moderation and incident response with separate statuses. Store the 
resident-facing summary separately from internal notes. Capture timestamps for submission,
acknowledgement, verification, assignment and resolution.
Suggest matches; do not merge automatically. Filter candidate incidents by category, area, time window 
and distance when a usable point is available. Start with configurable rules, not AI or fixed business 
thresholds. Offer manual search for landmark-only reports. A reviewer confirms the link or creates a new 
incident.
3. Security, connectivity & operations
Access. Residents see only their own reports and approved updates. Staff see records allowed by their role 
and institutional scope. Do not rely on hidden buttons. Restrict exact locations, contacts, images and 
internal notes; use de-identified dashboard outputs. Confirm staff MFA requirements.
Mobile connectivity. Make photos and precise coordinates optional. Lazy-load maps; allow community + 
landmark entry if GPS is denied or tiles fail. Use an idempotency key and retry messaging so a dropped 
connection does not create duplicate submissions. Do not promise offline submission.
Environment and release. Use local development and separate staging and pilot projects. Use fictional 
fixtures locally and in staging. Before any release, check the Git remote, branch, environment and target 
project. Apply reviewed migrations in staging, run tests, and document backup, restore and release 
rollback.
Pilot approval. Before collecting live data, confirm the adopting institution, its response and escalation 
process, access and data handling rules, retention and deletion, hosting region, backup coverage, cost 
owner and local data-protection review. Blantyre Water Board is proposed, not confirmed.
4. Decisions to validate before pilot
Decision Confirm with stakeholders
Resident access Can residents use email sign-in? If not, validate an assisted reporting approach 
and privacy controls before launch.
Pilot operating costs Budget for database, storage, hosting, map usage, backups and any approved 
delivery channels. Verify plan limits before provisioning.
Excluded from first build Native apps, public incident maps, AI, automatic dispatch, asset integration, 
SMS/WhatsApp and multi-institution rollout.
Requirements source: CVA Product Charter and Theory of Change, v1.0, November 2026, §§8–10, 13–18.
Technical references: Supabase Docs (React quickstart, PostGIS, Row Level Security and Storage buckets); OpenStreetMap 
Foundation (Tile Usage Policy).