# Build It Real — audit & hardening notes (2026-12-27)

Baseline at audit: history untouched (single pre-existing commit `9e6a0fb`,
2026-12-24). TypeScript, unit tests (19) and production build all passed.
Lint failed on ~912 pre-existing Prettier formatting errors in untouched
files plus 7 warnings (`exhaustive-deps` in Studios fixed here).

## What was broken

1. `.env` committed; `.gitignore` did not exclude it. Values were only
   `sb_publishable_` keys (public by design) — no service-role key or
   AI-gateway key was ever in the repo.
2. Signup anti-abuse recorded nothing useful: silent no-op without
   `SIGNUP_CHECK_HASH_SECRET`, result never read, no review state, 120
   trial credits granted regardless of email confirmation or duplicates.
3. Idea Giver / Researcher were free with no server-side rate limit.
4. Video AI: a job stuck in `saving` (failed upload/crash) or never polled
   blocked all future video attempts forever; failed charged attempts
   (AI tools, CAD, science, video) kept the user's credits.
5. Referral verification trigger fired only on UPDATE — invitees whose
   first milestone was inserted already-done never counted.
6. Hibernated builders still appeared in `builder_directory()`; Build
   Shorts clips were only viewable by their author; post author names
   were client-supplied.
7. Dead ends: Problems "Start a project" created nothing; pricing annual
   toggle showed 12x monthly with a monthly default; Roadmap claimed
   heavy compute was not live while CAD/Video/Science studios were;
   Studios spun forever on wallet-load error; auth told instantly
   signed-in users to check their email.

## What migration 0010 changes (apply before deploying the matching code)

`drizzle/migrations/0010_hardening.sql` — apply via Lovable/Supabase SQL
**before** pushing this branch's code to production, and first confirm
Auth email confirmations are ON (spend functions now require a confirmed
email; OAuth/confirmed accounts unaffected):

- `signup_checks`: `signals_hash`, `status`, `review_reason` + indexes.
- `free_ai_calls` + `begin_free_ai_call` (15 free AI calls/account/day).
- `credit_events.refunded_at`, `drop_jobs.refunded_at`;
  service-role-only idempotent `refund_credit_event` / `refund_drop_job`.
- `spend_builder_credit` now returns the event id and enforces
  confirmed-email + not-under-review gates.
- `begin_drop_job` gains the same gates and expires stale video jobs.
- Referral trigger also fires on INSERT; skips unconfirmed/reviewed invitees.
- Milestone completion auto-posts a Build Short to the feed.
- `builder_directory()` excludes hibernated builders; post author names
  are forced from profiles by trigger; Build Shorts media follows post
  visibility in storage policy.
- `post_votes` + `post_kudos()` for Sparks / Project of the Month.
- `ecosystem_requests.amount_usd` + `scouting` kind (10% sponsor fee and
  70/30 blueprint splits are computed in `src/lib/plans.ts`).

## Environment checklist (hosting secrets, never git)

- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (+ `VITE_*` mirrors).
- `SUPABASE_SERVICE_ROLE_KEY` — required by owner metrics, signup checks,
  video persistence and refunds. Server-only.
- `SIGNUP_CHECK_HASH_SECRET` — long random string; without it signup
  checks record nothing.
- `LOVABLE_API_KEY` — injected by Lovable hosting for the AI gateway.
- Supabase Auth: email confirmations ON; redirect URLs must allow the
  production origin and its `/auth` path (email confirmation links land
  there). Storage buckets `build-evidence` and `drop-media` must exist
  and stay **private**.

## Still not live (honest states in UI)

- Checkout/payments (plans are draft display prices; annual = 2 months free).
- Regional PPP is display-only until checkout pricing is final.
- Embedded/Code/Manufacturing/Patent/Anomaly-Monitor drops: Coming Soon,
  trial reservations only. 24/7 Anomaly Monitor does not run autonomously.
- Sponsor/defense/blueprint/scouting requests are stored for owner review;
  no money moves until checkout opens.

## Follow-up (final pass, same day)

- Migration `0011_waitlist_and_video_provider_grant.sql`: `plan_waitlist`
  table (launch waitlist for paid plans + Lab Packs), `provider_job_id`
  update grant on own drop jobs (video save fallback when the service-role
  key is absent), self-spark prevention trigger. Lab Packs shown on
  /pricing at $2,400–$25,000+/yr with waitlist capture; Founder Spotlight
  slot and physical-plaque rules added to Build Shorts.
- Step-by-step launch/smoke procedure: `docs/launch-runbook.md`.

## Verification performed in-repo

- `tsc --noEmit`, `vitest run` (incl. new plans/routing/signup tests),
  `vite build`, ESLint on touched files, dev-server route smoke checks.
- Not verifiable from this sandbox: live Video AI generation, real
  signup/email confirmation, and applied-migration behavior against the
  hosted Supabase project — run the founder checklist above, then smoke
  test: sign up (confirm email) → 120 credits; run each AI tool (1 credit,
  refund on forced failure); Idea Giver 16th call in a day blocked;
  CAD/Video/Science preview charged 5/5/3; referral milestone grants the
  inviter 10 credits at 4 verified invitees; Spark a Short and confirm
  Project of the Month ranking; owner dashboard shows flagged trials.
