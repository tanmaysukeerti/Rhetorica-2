# Personalized learning pilot

## What is implemented

The experimental replacement interface is disabled in `App.tsx`, including in
local development. `LearningWorkspace` integrates the new learning engine into the
original purple navigation, rounded raised cards, Felix mascot, and lesson-map style.
The experimental replacement shell must not be re-enabled without explicit approval.
Backend access remains closed until its separate pilot requirements are met.
The old application and its accounts, scores, and historical activity are retained.
No legacy XP is converted into skill evidence.

The active catalog contains Find the words, Handle the pushback, Make your point
land, and Take the floor, all in everyday contexts. There are 16 practice units,
each with three prompts, a worked example, and criteria; eight opening tasks;
and 16 diagnostic tasks. Academic tracks remain archived/future contexts, not a
new-user selection. All teaching materials remain drafts awaiting educator review.

The flow is public goal selection → sign-in → eligibility/notice → opening scenario
and guided rewrite → time/experience/event preferences → fresh diagnostic → results
and personal plan. Selection persists in session storage through sign-in and refresh;
no anonymous written responses are collected. The UI includes goal-specific screening
(three keyed scenarios plus one original response), goal-specific text
assessments, 2/5/10-minute sessions, retries, transfer prompts for ten-minute
practice, pause/resume, weekly/monthly checks, forecast history, evidence profiles,
actual first/latest response comparisons, and learning-history deletion.

The server verifies identity, pilot invitations, adult eligibility, subscription
entitlements, task selection, response limits, and access on resumed submissions.
Free users get one complete sample practice session after screening. Entitlements
are assigned administratively; there is no checkout or billing integration.

Scenario responses receive deterministic, low-confidence recognition signals
from their authored answer keys. These can identify practice priorities, but never
establish independent performance or vocal delivery. All AI scoring remains
provisional. It cannot award mastery. Durable mastery
logic requires successful calibrated evidence on different prompts on separate
learner-local dates, including one uncoached attempt. No public API can submit
its own ratings, tier, provider feedback, or calibrated status.

## Local walkthrough

1. Run `npm run dev` and open the Vite address.
2. Pick a goal on the public page, then use the existing sign-in or Enter testing
   sandbox option. The selected goal carries over; no second track menu appears.
3. Complete the adult-pilot eligibility and processing notice. No microphone
   permission is requested. Try the untimed scenario and guided rewrite.
4. Choose daily time, experience, and optional event date. Complete the fresh
   diagnostic tasks, or save/pause and resume later.
5. The last answer opens Test Results. Choose Open my personal plan to see the next
   priority, four-week check-ins, syllabus, conditional target, and forecast history.
6. My Plan and Progress remain available in the original sidebar and mobile navigation.

Local unauthenticated previews are restricted to localhost/127.0.0.1. Their data
is stored under `rhetorica_learning_preview_v1` in that browser. Written preview
feedback is a self-review guide, never a simulated AI assessment or mastery score.
Authenticated accounts normally use the server. If the invited backend is unavailable
on localhost, an explicit Try the local test & plan button opens a separate browser-only
preview, without changing account entitlements or writing cloud records.

## Invited adult pilot configuration

Before enabling the server:

- Confirm launch markets, processing agreement, provider retention, deletion limits,
  and the adult pilot privacy notice. Set the exact user-visible disclosure in
  `LEARNING_PROVIDER_NOTICE`, then approve with `LEARNING_PRIVACY_APPROVED=true`.
- Configure a server-only `FIREBASE_SERVICE_ACCOUNT_JSON` with datastore access to
  the existing Firebase project/database. It is used for trusted learning writes,
  not for exposing database access to the browser. Never commit this credential.
- Configure `AI_GATEWAY_API_KEY` and a supported `LEARNING_AI_MODEL` identifier.
  Provider generation uses a validated structured schema, exact response quotations,
  a 30-second timeout, and no automatic generation retries.
- Add verified adult invitee emails to `LEARNING_PILOT_EMAILS`; set
  `LEARNING_PILOT_ENABLED=true`. The service remains closed without privacy approval.
- Review and separately deploy `firestore.rules`. The learning and entitlement
  namespaces deny browser reads/writes; existing profile rules remain intact.
- Create administrator-owned `learningAccess/{uid}` documents for invited plans:
  `{ tier: "standard" | "higher", expiresAt: "ISO timestamp", liveUsed: 0 }`.
  Missing, invalid, or expired entitlements resolve to free access. No browser endpoint
  creates entitlements. Configure a finite `LEARNING_LIVE_ALLOWANCE` if desired;
  this does not enable live sessions.

Records live outside existing profile documents:

- `learning/{uid}`: schema-versioned goal, consent, evidence summary, forecasts,
  completed-check flags and dates.
- `learning/{uid}/drafts/current`: resumable task order, answers, stage, and elapsed time.
- `learning/{uid}/attempts/{session-index-stage}`: immutable submitted text, rubric
  version, feedback, evidence, and source.
- `learning/{uid}/introductions/{session-index-stage}`: versioned coached introductory
  attempts, stored separately and never applied to assessment evidence.
- `learning/{uid}/requests/{session-index-stage}`: bounded processing reservation.
- `learningAccess/{uid}`: trusted subscription record.
- `learningUsage/{uid}`: current-day feedback request counter; no response text.

Multi-document commits use summary update-time preconditions and create-only
attempt IDs. Concurrent stale updates receive a reload/retry message. Per-attempt
reservations prevent simultaneous retries from triggering duplicate provider calls;
expired reservations can be retried after 90 seconds. No user is charged by this app.
The pilot caps feedback requests at 40 per learner-local day, including failed
provider requests. The abuse-prevention counter is separate from deletable response
history, so deletion does not reset this limit. No transcript or response is kept
in that counter. Consent stores the exact processing notice accepted; a changed
notice requires review and consent again before new submissions.

## Not enabled / remaining release work

- Audio capture, transcription, editable transcript review, and private opt-in
  recording retention/deletion. Until that pipeline and provider policies are
  reviewed, there is no recording endpoint, upload, or vocal delivery scoring.
- Real-time spoken assessment/coaching. The higher-tier endpoint checks entitlement
  but returns an explicit unavailable response without using allowance. Build the
  service and an atomic allowance ledger before enabling it.
- Payments, approved pricing, commercial terms, and purchase flows.
- Educator review, benchmark datasets, calibrated scoring promotion, and a trusted
  educator review workflow. All tasks remain draft, and AI evidence stays provisional.
- Teenage enrollment, parental/guardian requirements where applicable, and minors
  privacy/legal review. The server rejects under-18 pilot enrollment.
- Validated learning-rate estimates and complete competition simulations. Forecasts
  are explicitly provisional curriculum-workload estimates, not mastery guarantees.
- Dependency security remediation: the installation audit reported 13 vulnerabilities
  (2 moderate, 8 high, 3 critical). No potentially breaking automatic upgrades were
  applied. Review the dependency tree and remediate before a public release.

The four-week view is a provisional scaffold around the current next task, not
an empirically validated promise that every learner will follow the same sequence.
Curriculum tasks are selected at session time from demonstrated prerequisites.
Further task banks and educator calibration are required for a full launch.

## Verification and rollout

Run `npm run lint`, `npm test`, and `npm run build`. The learning tests cover four
track assessment variants, prerequisite safety, evidence/quote validation, no
vocal scoring from text, mastery conditions, idempotence, time zones, forecast
history, consent validation, free samples, expired plans, and adult-only access.

Before any live pilot, test the actual invited-account → API → Firestore → AI → UI
path with configured credentials, including concurrent requests and provider
outages. Verify history deletion and restricted Firestore access with the emulator
or a test project. No production deployment or external data migration is part of
this implementation.

Practice readiness is not mastery: the completed opening introduces its foundation
skill; completed attempt/retry sequences provide further prerequisite exposure.
These can open practice units but never award independent demonstration. Goal-tagged
evidence and durable mastery are isolated from legacy and other-goal records.
Unconfigured AI returns an explicit unscored self-review guide; provider failures
retain the retry/pause error path rather than fabricate feedback.

Local verification completed during implementation: typecheck, 58 unit tests,
production build, and HTTP 200 responses for the local HTML and learning screen
module. The browser automation connection failed, so interactive visual/mobile
verification is still required. No configured cloud storage/provider calls were
made, and no cloud end-to-end result is claimed.
